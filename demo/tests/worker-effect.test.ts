import { sha256 } from '@noble/hashes/sha2.js'
import {
	type Address,
	address,
	createKeyPairSignerFromBytes,
	generateKeyPair,
	type KeyPairSigner,
	none,
	type Signature,
} from '@solana/kit'
import { Clock, Duration, Effect, Fiber, Layer, Result } from 'effect'
import { TestClock } from 'effect/testing'
import { beforeAll, describe, expect, it } from 'vitest'
import {
	type Config,
	MAX_DEADLINE_AFTER_ASK_TIME,
	type Question,
	QuestionState,
} from '../../workflow/answer-question/opal-client'
import { type ApiErrorResponse, bytesToHex, DEVNET_USDC_MINT } from '../src/shared/opal'
import { hashSpecificationBytes, PRESETS, serializeSpecification } from '../src/shared/presets'
import manifest from '../src/shared/presets-manifest.json'
import { checkArweaveGatewayEffect, fetchArweaveSpecEffect, uploadSpecEffect } from '../worker/arweave'
import {
	ArweaveUploadFailedError,
	AskTimeInPastError,
	BadRequestError,
	GatewayUnavailableError,
	InsufficientSponsorBalanceError,
	InternalWorkerError,
	OpalProgramError,
	RateLimitedError,
	SpecificationInvalidError,
	TurnstileFailedError,
} from '../worker/errors'
import { handleRequestWithLayer } from '../worker/index'
import {
	enforceCreateQuestionRateLimit,
	enforceRequestAttemptRateLimit,
	enforceUploadRateLimit,
} from '../worker/rate-limit'
import {
	ArweaveService,
	type ArweaveServiceShape,
	makeInMemoryRateLimitStoreLayer,
	SolanaSponsorService,
	type SolanaSponsorServiceShape,
	TurnstileService,
	type TurnstileServiceShape,
	WorkerEnv,
	type WorkerServices,
} from '../worker/services'
import { confirmSignatureEffect, createQuestionEffect, waitForClusterTimeEffect } from '../worker/solana'
import type { Env } from '../worker/types'

const TEST_QUESTION_ADDRESS = address('11111111111111111111111111111112')
const OTHER_AUTHORITY_ADDRESS = address('So11111111111111111111111111111111111111112')
const TEST_TREASURY_ADDRESS = address('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA')
const TEST_SIGNATURE = '5VERv8NMvzbJMEkV8xnrLkEaWRtSz9CosKDYjCJjBRnbJLgp8uirBgmQpjKhoR4tjF3ZpRzrFmBV6UjKdiSZkQUW' as Signature
const TEST_ARWEAVE_TX_ID = 'a'.repeat(43)
const GATEWAY_1 = 'https://gw1.example.test'
const GATEWAY_2 = 'https://gw2.example.test'

let sponsorSigner: KeyPairSigner
let sponsorKeypairBytes: Uint8Array

beforeAll(async () => {
	const keypair = await generateKeyPair(true)
	const pkcs8 = new Uint8Array(await crypto.subtle.exportKey('pkcs8', keypair.privateKey))
	const spki = new Uint8Array(await crypto.subtle.exportKey('spki', keypair.publicKey))
	const bytes = new Uint8Array(64)
	bytes.set(pkcs8.slice(-32), 0)
	bytes.set(spki.slice(-32), 32)
	sponsorKeypairBytes = bytes
	sponsorSigner = await createKeyPairSignerFromBytes(bytes)
})

const createTestEnv = (overrides: Partial<Env> = {}): Env => ({
	DEVNET_RPC_URL: 'https://api.devnet.solana.com',
	DEMO_PAYER_PRIVATE_KEY: '',
	ARWEAVE_GATEWAYS: `${GATEWAY_1},${GATEWAY_2}`,
	MAX_QUESTIONS_PER_HOUR: '10',
	MAX_ATTEMPTS_PER_HOUR: '15',
	MAX_QUESTIONS_PER_DAY: '120',
	...overrides,
})

const makeTestConfig = (): Config => ({
	discriminator: new Uint8Array(8),
	params: {
		admin: OTHER_AUTHORITY_ADDRESS,
		feeMint: DEVNET_USDC_MINT,
		treasury: TEST_TREASURY_ADDRESS,
		forwarderProgram: OTHER_AUTHORITY_ADDRESS,
		forwarderState: OTHER_AUTHORITY_ADDRESS,
		workflowOwner: new Uint8Array(20),
		workflowName: new Uint8Array(10),
	},
	panelMembers: Array.from({ length: 32 }, () => ({
		name: new Uint8Array(32),
		open: false,
	})),
	defaultPanelMembers: 1,
	bump: 255,
	reserved: new Uint8Array(64),
})

const makeTestQuestion = (route: Question['route']): Question => ({
	discriminator: new Uint8Array(8),
	creator: sponsorSigner.address,
	state: QuestionState.Pending,
	route,
	id: 1n,
	specification: {
		arweaveTransactionId: new Uint8Array(32),
		length: manifest['world-cup-2026'].length,
		sha256: new Uint8Array(32),
	},
	outcomeCount: 2,
	askTime: 1_700_000_000n,
	deadline: 1_700_086_400n,
	attempts: none(),
	answer: none(),
	decidedBy: none(),
	postedAt: none(),
	finalAt: none(),
	bump: 255,
})

const makeTestSponsorService = (overrides: Partial<SolanaSponsorServiceShape> = {}): SolanaSponsorServiceShape => ({
	getSponsorSigner: () => Effect.succeed({ signer: sponsorSigner, keypairBytes: sponsorKeypairBytes }),
	getClusterTime: () => Effect.succeed(1_700_000_000n),
	getSponsorBalances: () =>
		Effect.succeed({
			solLamports: 1_000_000_000n,
			usdcMinorUnits: 10_000_000n,
			usdcAtaExists: true,
		}),
	fetchHealthAccounts: () =>
		Effect.succeed({
			config: makeTestConfig(),
			routeFees: {
				IndependentPanel: 100_000n,
				ReviewedPanel: 150_000n,
				TrustedAttester: 50_000n,
			},
			clusterTime: 1_700_000_000n,
		}),
	fetchQuestion: (_questionAddress: Address) =>
		Effect.succeed(makeTestQuestion({ __kind: 'IndependentPanel', panel: none() })),
	sendTransaction: () => Effect.succeed(TEST_SIGNATURE),
	getSignatureStatus: () => Effect.succeed('confirmed' as const),
	getTransactionLogs: () => Effect.succeed([]),
	proxyRpc: () => Effect.succeed({ status: 200, body: '{}' }),
	...overrides,
})

const makeTestWorkerLayer = (options?: {
	env?: Partial<Env>
	rateLimitStore?: Map<string, ReadonlyArray<number>>
	turnstile?: Partial<TurnstileServiceShape>
	arweave?: Partial<ArweaveServiceShape>
	sponsor?: Partial<SolanaSponsorServiceShape>
}): Layer.Layer<WorkerServices> =>
	Layer.mergeAll(
		Layer.succeed(WorkerEnv, createTestEnv(options?.env)),
		makeInMemoryRateLimitStoreLayer(options?.rateLimitStore ?? new Map()),
		Layer.succeed(TurnstileService, {
			verify: () => Effect.void,
			...options?.turnstile,
		}),
		Layer.succeed(ArweaveService, {
			uploadDataItem: (_raw, fallbackId) => Effect.succeed(fallbackId),
			fetchRaw: () => Effect.succeed(null),
			...options?.arweave,
		}),
		Layer.succeed(SolanaSponsorService, makeTestSponsorService(options?.sponsor)),
	)

const validCreateQuestionBody = {
	specification: {
		arweaveTxId: TEST_ARWEAVE_TX_ID,
		length: manifest['world-cup-2026'].length,
		sha256Hex: manifest['world-cup-2026'].sha256Hex,
	},
	outcomeCount: 5,
	askTime: '1700000000',
	route: {
		kind: 'IndependentPanel' as const,
		panel: null,
	},
}

const makeCreateQuestionRequest = (ip: string, body: Record<string, unknown> = validCreateQuestionBody) =>
	new Request('https://demo.opalhq.xyz/api/sponsor/create-question', {
		method: 'POST',
		headers: {
			'content-type': 'application/json',
			'CF-Connecting-IP': ip,
		},
		body: JSON.stringify(body),
	})

const runWithTestClock = <A, E>(
	effect: Effect.Effect<A, E, WorkerServices>,
	layer: Layer.Layer<WorkerServices>,
): Promise<A> => Effect.runPromise(effect.pipe(Effect.provide(Layer.mergeAll(layer, TestClock.layer()))))

describe('Sliding-window rate limits with TestClock', () => {
	it('enforces per-IP hourly Question creation limit and resets after TestClock.adjust("1 hour")', async () => {
		const baseLayer = makeTestWorkerLayer({ env: { MAX_QUESTIONS_PER_HOUR: '2' } })

		await runWithTestClock(
			Effect.gen(function* () {
				const testClock = yield* TestClock.testClockWith(Effect.succeed)
				const layerWithClock = Layer.mergeAll(baseLayer, Layer.succeed(Clock.Clock, testClock))
				const ip = '198.51.100.1'

				yield* TestClock.setTime(1_700_000_000_000)

				const res1 = yield* Effect.promise(() =>
					handleRequestWithLayer(makeCreateQuestionRequest(ip), layerWithClock),
				)
				expect(res1.status).toBe(200)

				const res2 = yield* Effect.promise(() =>
					handleRequestWithLayer(makeCreateQuestionRequest(ip), layerWithClock),
				)
				expect(res2.status).toBe(200)

				const blocked = yield* Effect.promise(() =>
					handleRequestWithLayer(makeCreateQuestionRequest(ip), layerWithClock),
				)
				expect(blocked.status).toBe(429)
				const body = yield* Effect.promise(() => blocked.json() as Promise<ApiErrorResponse>)
				expect(body.error.code).toBe('RATE_LIMITED')
				expect(body.error.retryAfterSeconds).toBeGreaterThan(0)
				expect(blocked.headers.get('Retry-After')).toBe(String(body.error.retryAfterSeconds))

				const directBlocked = yield* Effect.result(
					enforceCreateQuestionRateLimit(makeCreateQuestionRequest(ip)),
				)
				expect(Result.isFailure(directBlocked)).toBe(true)
				if (Result.isFailure(directBlocked)) {
					expect(directBlocked.failure).toBeInstanceOf(RateLimitedError)
					if (directBlocked.failure instanceof RateLimitedError) {
						expect(directBlocked.failure.scope).toBe('ip')
						expect(directBlocked.failure.retryAfterSeconds).toBeGreaterThan(0)
					}
				}

				yield* TestClock.adjust('1 hour')

				const resAfterReset = yield* Effect.promise(() =>
					handleRequestWithLayer(makeCreateQuestionRequest(ip), layerWithClock),
				)
				expect(resAfterReset.status).toBe(200)
			}),
			baseLayer,
		)
	})

	it('enforces global daily Question creation limit across IPs and resets after TestClock.adjust("24 hours")', async () => {
		const baseLayer = makeTestWorkerLayer({
			env: { MAX_QUESTIONS_PER_DAY: '2', MAX_QUESTIONS_PER_HOUR: '10' },
		})

		await runWithTestClock(
			Effect.gen(function* () {
				const testClock = yield* TestClock.testClockWith(Effect.succeed)
				const layerWithClock = Layer.mergeAll(baseLayer, Layer.succeed(Clock.Clock, testClock))

				const res1 = yield* Effect.promise(() =>
					handleRequestWithLayer(makeCreateQuestionRequest('198.51.100.10'), layerWithClock),
				)
				expect(res1.status).toBe(200)

				const res2 = yield* Effect.promise(() =>
					handleRequestWithLayer(makeCreateQuestionRequest('198.51.100.11'), layerWithClock),
				)
				expect(res2.status).toBe(200)

				const directGlobalBlock = yield* Effect.result(
					enforceCreateQuestionRateLimit(makeCreateQuestionRequest('198.51.100.12')),
				)
				expect(Result.isFailure(directGlobalBlock)).toBe(true)
				if (Result.isFailure(directGlobalBlock)) {
					expect(directGlobalBlock.failure).toBeInstanceOf(RateLimitedError)
					if (directGlobalBlock.failure instanceof RateLimitedError) {
						expect(directGlobalBlock.failure.scope).toBe('global')
					}
				}

				const httpBlocked = yield* Effect.promise(() =>
					handleRequestWithLayer(makeCreateQuestionRequest('198.51.100.13'), layerWithClock),
				)
				expect(httpBlocked.status).toBe(429)
				const body = yield* Effect.promise(() => httpBlocked.json() as Promise<ApiErrorResponse>)
				expect(body.error.code).toBe('RATE_LIMITED')

				yield* TestClock.adjust('24 hours')

				const resAfterReset = yield* Effect.promise(() =>
					handleRequestWithLayer(makeCreateQuestionRequest('198.51.100.14'), layerWithClock),
				)
				expect(resAfterReset.status).toBe(200)
			}),
			baseLayer,
		)
	})

	it('resets per-IP hourly Attempt request limit and upload limit after 1 hour', async () => {
		const baseLayer = makeTestWorkerLayer({
			env: { MAX_ATTEMPTS_PER_HOUR: '2', MAX_QUESTIONS_PER_HOUR: '1' },
		})

		await runWithTestClock(
			Effect.gen(function* () {
				const attemptReq = new Request('https://demo.opalhq.xyz/api/sponsor/request-attempt', {
					method: 'POST',
					headers: { 'CF-Connecting-IP': '198.51.100.20' },
				})

				yield* enforceRequestAttemptRateLimit(attemptReq)
				yield* enforceRequestAttemptRateLimit(attemptReq)
				const attemptBlocked = yield* Effect.result(enforceRequestAttemptRateLimit(attemptReq))
				expect(Result.isFailure(attemptBlocked)).toBe(true)
				if (Result.isFailure(attemptBlocked) && attemptBlocked.failure instanceof RateLimitedError) {
					expect(attemptBlocked.failure.scope).toBe('ip')
				}

				const uploadReq = new Request('https://demo.opalhq.xyz/api/upload-spec', {
					method: 'POST',
					headers: { 'CF-Connecting-IP': '198.51.100.21' },
				})

				for (let i = 0; i < 20; i++) {
					yield* enforceUploadRateLimit(uploadReq)
				}
				const uploadBlocked = yield* Effect.result(enforceUploadRateLimit(uploadReq))
				expect(Result.isFailure(uploadBlocked)).toBe(true)
				if (Result.isFailure(uploadBlocked) && uploadBlocked.failure instanceof RateLimitedError) {
					expect(uploadBlocked.failure.scope).toBe('ip')
				}

				yield* TestClock.adjust(Duration.hours(1))

				yield* enforceRequestAttemptRateLimit(attemptReq)
				yield* enforceUploadRateLimit(uploadReq)
			}),
			baseLayer,
		)
	})
})

describe('Turnstile verification via TurnstileService test layer', () => {
	const turnstileLayer = makeTestWorkerLayer({
		turnstile: {
			verify: (token) =>
				token === 'valid-token'
					? Effect.void
					: Effect.fail(new TurnstileFailedError({ message: 'Invalid verification token' })),
		},
	})

	it('rejects missing or bad Turnstile tokens with 403 TURNSTILE_FAILED and allows valid tokens', async () => {
		const missingTokenRes = await handleRequestWithLayer(
			makeCreateQuestionRequest('198.51.100.30', validCreateQuestionBody),
			turnstileLayer,
		)
		expect(missingTokenRes.status).toBe(403)
		const missingBody = (await missingTokenRes.json()) as ApiErrorResponse
		expect(missingBody.error.code).toBe('TURNSTILE_FAILED')

		const badTokenRes = await handleRequestWithLayer(
			makeCreateQuestionRequest('198.51.100.30', { ...validCreateQuestionBody, turnstileToken: 'wrong-token' }),
			turnstileLayer,
		)
		expect(badTokenRes.status).toBe(403)
		const badBody = (await badTokenRes.json()) as ApiErrorResponse
		expect(badBody.error.code).toBe('TURNSTILE_FAILED')

		const validTokenRes = await handleRequestWithLayer(
			makeCreateQuestionRequest('198.51.100.30', { ...validCreateQuestionBody, turnstileToken: 'valid-token' }),
			turnstileLayer,
		)
		expect(validTokenRes.status).toBe(200)
	})
})

describe('Arweave Effect programs', () => {
	const validSpec = PRESETS['world-cup-2026'].specification
	const validBytes = serializeSpecification(validSpec)
	const validHash = hashSpecificationBytes(validBytes)

	it('fails over across gateways in checkArweaveGatewayEffect and detects length/hash mismatches', async () => {
		const failoverLayer = makeTestWorkerLayer({
			arweave: {
				fetchRaw: (gateway) => Effect.succeed(gateway === GATEWAY_2 ? validBytes : null),
			},
		})

		const okResult = await Effect.runPromise(
			checkArweaveGatewayEffect(TEST_ARWEAVE_TX_ID, [GATEWAY_1, GATEWAY_2], {
				length: validBytes.length,
				sha256Hex: validHash,
			}).pipe(Effect.provide(failoverLayer)),
		)
		expect(okResult).toEqual({
			available: true,
			gateway: GATEWAY_2,
			length: validBytes.length,
			sha256Hex: validHash,
		})

		const lengthMismatch = await Effect.runPromise(
			checkArweaveGatewayEffect(TEST_ARWEAVE_TX_ID, [GATEWAY_1, GATEWAY_2], {
				length: validBytes.length + 1,
				sha256Hex: validHash,
			}).pipe(Effect.provide(failoverLayer)),
		)
		expect(lengthMismatch).toEqual({ available: false })

		const hashMismatch = await Effect.runPromise(
			checkArweaveGatewayEffect(TEST_ARWEAVE_TX_ID, [GATEWAY_1, GATEWAY_2], {
				length: validBytes.length,
				sha256Hex: '0'.repeat(64),
			}).pipe(Effect.provide(failoverLayer)),
		)
		expect(hashMismatch).toEqual({ available: false })
	})

	it('fetches valid Specifications and maps missing or invalid bytes to 502 / 422 errors', async () => {
		const validLayer = makeTestWorkerLayer({
			arweave: {
				fetchRaw: (gateway) => Effect.succeed(gateway === GATEWAY_2 ? validBytes : null),
			},
		})
		const fetched = await Effect.runPromise(
			fetchArweaveSpecEffect(TEST_ARWEAVE_TX_ID, [GATEWAY_1, GATEWAY_2]).pipe(Effect.provide(validLayer)),
		)
		expect(fetched).toEqual({
			ok: true,
			arweaveTxId: TEST_ARWEAVE_TX_ID,
			specification: validSpec,
			length: validBytes.length,
			sha256Hex: validHash,
			gateway: GATEWAY_2,
		})

		const unavailableLayer = makeTestWorkerLayer({
			arweave: { fetchRaw: () => Effect.succeed(null) },
		})
		const unavailableDirect = await Effect.runPromise(
			Effect.result(fetchArweaveSpecEffect(TEST_ARWEAVE_TX_ID, [GATEWAY_1, GATEWAY_2])).pipe(
				Effect.provide(unavailableLayer),
			),
		)
		expect(Result.isFailure(unavailableDirect)).toBe(true)
		if (Result.isFailure(unavailableDirect)) {
			expect(unavailableDirect.failure).toBeInstanceOf(GatewayUnavailableError)
		}
		const unavailableHttp = await handleRequestWithLayer(
			new Request(`https://demo.opalhq.xyz/api/spec/${TEST_ARWEAVE_TX_ID}`),
			unavailableLayer,
		)
		expect(unavailableHttp.status).toBe(502)
		expect(((await unavailableHttp.json()) as ApiErrorResponse).error.code).toBe('GATEWAY_UNAVAILABLE')

		const invalidBytesLayer = makeTestWorkerLayer({
			arweave: {
				fetchRaw: () => Effect.succeed(new TextEncoder().encode('{not valid json')),
			},
		})
		const invalidDirect = await Effect.runPromise(
			Effect.result(fetchArweaveSpecEffect(TEST_ARWEAVE_TX_ID, [GATEWAY_1])).pipe(
				Effect.provide(invalidBytesLayer),
			),
		)
		expect(Result.isFailure(invalidDirect)).toBe(true)
		if (Result.isFailure(invalidDirect)) {
			expect(invalidDirect.failure).toBeInstanceOf(SpecificationInvalidError)
			if (invalidDirect.failure instanceof SpecificationInvalidError) {
				expect(invalidDirect.failure.status).toBe(422)
			}
		}
		const invalidHttp = await handleRequestWithLayer(
			new Request(`https://demo.opalhq.xyz/api/spec/${TEST_ARWEAVE_TX_ID}`),
			invalidBytesLayer,
		)
		expect(invalidHttp.status).toBe(422)
		expect(((await invalidHttp.json()) as ApiErrorResponse).error.code).toBe('SPECIFICATION_INVALID')
	})

	it('uploads Specifications and maps uploadDataItem failures to ArweaveUploadFailedError (502)', async () => {
		const uploadedTxId = 'b'.repeat(43)
		const uploadOkLayer = makeTestWorkerLayer({
			arweave: {
				uploadDataItem: () => Effect.succeed(uploadedTxId),
			},
		})

		const uploaded = await Effect.runPromise(
			uploadSpecEffect(validBytes, sponsorKeypairBytes).pipe(Effect.provide(uploadOkLayer)),
		)
		expect(uploaded).toEqual({
			arweaveTxId: uploadedTxId,
			length: validBytes.length,
			sha256Hex: bytesToHex(sha256(validBytes)),
		})

		const uploadFailLayer = makeTestWorkerLayer({
			arweave: {
				uploadDataItem: () => Effect.fail(new ArweaveUploadFailedError({ message: 'Turbo 503' })),
			},
		})
		const failDirect = await Effect.runPromise(
			Effect.result(uploadSpecEffect(validBytes, sponsorKeypairBytes)).pipe(Effect.provide(uploadFailLayer)),
		)
		expect(Result.isFailure(failDirect)).toBe(true)
		if (Result.isFailure(failDirect)) {
			expect(failDirect.failure).toBeInstanceOf(ArweaveUploadFailedError)
		}

		const failHttp = await handleRequestWithLayer(
			new Request('https://demo.opalhq.xyz/api/upload-spec', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ specification: validSpec }),
			}),
			uploadFailLayer,
		)
		expect(failHttp.status).toBe(502)
		expect(((await failHttp.json()) as ApiErrorResponse).error.code).toBe('ARWEAVE_UPLOAD_FAILED')
	})
})

describe('Solana sponsor Effect programs with TestClock', () => {
	it('polls confirmSignatureEffect until confirmed, fails on InstructionError, and times out at 45s (504)', async () => {
		let pollCount = 0
		const pollingLayer = makeTestWorkerLayer({
			sponsor: {
				getSignatureStatus: () => {
					pollCount += 1
					if (pollCount <= 2) return Effect.succeed('pending' as const)
					return Effect.succeed('confirmed' as const)
				},
			},
		})

		await runWithTestClock(
			Effect.gen(function* () {
				const fiber = yield* confirmSignatureEffect(TEST_SIGNATURE).pipe(Effect.result, Effect.forkChild)
				yield* TestClock.adjust('500 millis')
				yield* TestClock.adjust('500 millis')
				const res = yield* Fiber.join(fiber)
				expect(Result.isSuccess(res)).toBe(true)
				expect(pollCount).toBe(3)
			}),
			pollingLayer,
		)

		const failedTxLayer = makeTestWorkerLayer({
			sponsor: {
				getSignatureStatus: () => Effect.succeed({ failed: 'InstructionError' }),
			},
		})
		const failedRes = await runWithTestClock(Effect.result(confirmSignatureEffect(TEST_SIGNATURE)), failedTxLayer)
		expect(Result.isFailure(failedRes)).toBe(true)
		if (Result.isFailure(failedRes)) {
			expect(failedRes.failure).toBeInstanceOf(OpalProgramError)
		}

		const alwaysPendingLayer = makeTestWorkerLayer({
			sponsor: {
				getSignatureStatus: () => Effect.succeed('pending' as const),
			},
		})
		await runWithTestClock(
			Effect.gen(function* () {
				const fiber = yield* confirmSignatureEffect(TEST_SIGNATURE).pipe(Effect.result, Effect.forkChild)
				yield* TestClock.adjust('45 seconds')
				const res = yield* Fiber.join(fiber)
				expect(Result.isFailure(res)).toBe(true)
				if (Result.isFailure(res)) {
					expect(res.failure).toBeInstanceOf(InternalWorkerError)
					if (res.failure instanceof InternalWorkerError) {
						expect(res.failure.status).toBe(504)
					}
				}
			}),
			alwaysPendingLayer,
		)
	})

	it('recovers waitForClusterTimeEffect after 2 consecutive failures and fails on 3 consecutive failures', async () => {
		const targetTime = 1_700_000_010n
		let readCount = 0
		const recoverLayer = makeTestWorkerLayer({
			sponsor: {
				getClusterTime: () => {
					readCount += 1
					if (readCount <= 2) {
						return Effect.fail(new InternalWorkerError({ message: `Transient clock error #${readCount}` }))
					}
					return Effect.succeed(targetTime)
				},
			},
		})

		await runWithTestClock(
			Effect.gen(function* () {
				const fiber = yield* waitForClusterTimeEffect(targetTime).pipe(Effect.result, Effect.forkChild)
				yield* TestClock.adjust('250 millis')
				yield* TestClock.adjust('250 millis')
				const res = yield* Fiber.join(fiber)
				expect(Result.isSuccess(res)).toBe(true)
				expect(readCount).toBe(3)
			}),
			recoverLayer,
		)

		let failCount = 0
		const failLayer = makeTestWorkerLayer({
			sponsor: {
				getClusterTime: () => {
					failCount += 1
					return Effect.fail(new InternalWorkerError({ message: `Clock read failure #${failCount}` }))
				},
			},
		})

		await runWithTestClock(
			Effect.gen(function* () {
				const fiber = yield* waitForClusterTimeEffect(targetTime).pipe(Effect.result, Effect.forkChild)
				yield* TestClock.adjust('250 millis')
				yield* TestClock.adjust('250 millis')
				const res = yield* Fiber.join(fiber)
				expect(Result.isFailure(res)).toBe(true)
				if (Result.isFailure(res)) {
					expect(res.failure).toBeInstanceOf(InternalWorkerError)
					expect(res.failure.message).toBe('Clock read failure #3')
				}
				expect(failCount).toBe(3)
			}),
			failLayer,
		)
	})

	it('retries createQuestionEffect on AskTimeInPastError and rejects insufficient balances or invalid deadlines', async () => {
		let sendAttempts = 0
		let clusterTime = 1_700_000_000n
		const retryLayer = makeTestWorkerLayer({
			sponsor: {
				getClusterTime: () => {
					const current = clusterTime
					clusterTime += 2n
					return Effect.succeed(current)
				},
				sendTransaction: () => {
					sendAttempts += 1
					if (sendAttempts < 3) {
						return Effect.fail(new AskTimeInPastError({ message: 'Ask time is in the past' }))
					}
					return Effect.succeed(TEST_SIGNATURE)
				},
			},
		})

		const created = await runWithTestClock(
			createQuestionEffect({
				specification: validCreateQuestionBody.specification,
				outcomeCount: validCreateQuestionBody.outcomeCount,
				route: validCreateQuestionBody.route,
			}),
			retryLayer,
		)
		expect(sendAttempts).toBe(3)
		expect(created.signature).toBe(TEST_SIGNATURE)

		const lowSolLayer = makeTestWorkerLayer({
			sponsor: {
				getSponsorBalances: () =>
					Effect.succeed({
						solLamports: 19_999_999n,
						usdcMinorUnits: 10_000_000n,
						usdcAtaExists: true,
					}),
			},
		})
		const lowSolDirect = await runWithTestClock(
			Effect.result(createQuestionEffect(validCreateQuestionBody)),
			lowSolLayer,
		)
		expect(Result.isFailure(lowSolDirect)).toBe(true)
		if (Result.isFailure(lowSolDirect)) {
			expect(lowSolDirect.failure).toBeInstanceOf(InsufficientSponsorBalanceError)
		}
		const lowSolHttp = await handleRequestWithLayer(makeCreateQuestionRequest('198.51.100.40'), lowSolLayer)
		expect(lowSolHttp.status).toBe(503)
		expect(((await lowSolHttp.json()) as ApiErrorResponse).error.code).toBe('INSUFFICIENT_SPONSOR_BALANCE')

		const lowUsdcLayer = makeTestWorkerLayer({
			sponsor: {
				getSponsorBalances: () =>
					Effect.succeed({
						solLamports: 1_000_000_000n,
						usdcMinorUnits: 99_999n,
						usdcAtaExists: true,
					}),
			},
		})
		const lowUsdcHttp = await handleRequestWithLayer(makeCreateQuestionRequest('198.51.100.41'), lowUsdcLayer)
		expect(lowUsdcHttp.status).toBe(503)
		expect(((await lowUsdcHttp.json()) as ApiErrorResponse).error.code).toBe('INSUFFICIENT_SPONSOR_BALANCE')

		const okLayer = makeTestWorkerLayer()
		const badDeadlineLow = await runWithTestClock(
			Effect.result(
				createQuestionEffect({
					...validCreateQuestionBody,
					deadlineOffsetSeconds: '0',
				}),
			),
			okLayer,
		)
		expect(Result.isFailure(badDeadlineLow)).toBe(true)
		if (Result.isFailure(badDeadlineLow)) {
			expect(badDeadlineLow.failure).toBeInstanceOf(BadRequestError)
		}

		const badDeadlineHigh = await runWithTestClock(
			Effect.result(
				createQuestionEffect({
					...validCreateQuestionBody,
					deadlineOffsetSeconds: (MAX_DEADLINE_AFTER_ASK_TIME + 1n).toString(),
				}),
			),
			okLayer,
		)
		expect(Result.isFailure(badDeadlineHigh)).toBe(true)
		if (Result.isFailure(badDeadlineHigh)) {
			expect(badDeadlineHigh.failure).toBeInstanceOf(BadRequestError)
		}
	})
})

describe('Role & RPC proxy errors via handleRequestWithLayer', () => {
	it('returns 403 NOT_REVIEWER on veto and overrule when sponsor is not the Question Reviewer', async () => {
		const reviewedLayer = makeTestWorkerLayer({
			sponsor: {
				fetchQuestion: () =>
					Effect.succeed(
						makeTestQuestion({
							__kind: 'ReviewedPanel',
							panel: none(),
							review: {
								reviewer: OTHER_AUTHORITY_ADDRESS,
								reviewerCanOverrule: true,
								reviewWindow: 60n,
							},
						}),
					),
			},
		})

		const vetoRes = await handleRequestWithLayer(
			new Request('https://demo.opalhq.xyz/api/sponsor/veto', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ question: TEST_QUESTION_ADDRESS }),
			}),
			reviewedLayer,
		)
		expect(vetoRes.status).toBe(403)
		expect(((await vetoRes.json()) as ApiErrorResponse).error.code).toBe('NOT_REVIEWER')

		const overruleRes = await handleRequestWithLayer(
			new Request('https://demo.opalhq.xyz/api/sponsor/overrule', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ question: TEST_QUESTION_ADDRESS, outcome: 0 }),
			}),
			reviewedLayer,
		)
		expect(overruleRes.status).toBe(403)
		expect(((await overruleRes.json()) as ApiErrorResponse).error.code).toBe('NOT_REVIEWER')
	})

	it('returns 403 NOT_ATTESTER on attest when sponsor is not the Question Attester', async () => {
		const attesterLayer = makeTestWorkerLayer({
			sponsor: {
				fetchQuestion: () =>
					Effect.succeed(
						makeTestQuestion({
							__kind: 'TrustedAttester',
							attest: { attester: OTHER_AUTHORITY_ADDRESS },
						}),
					),
			},
		})

		const attestRes = await handleRequestWithLayer(
			new Request('https://demo.opalhq.xyz/api/sponsor/attest', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ question: TEST_QUESTION_ADDRESS, answer: { kind: 'Outcome', index: 0 } }),
			}),
			attesterLayer,
		)
		expect(attestRes.status).toBe(403)
		expect(((await attestRes.json()) as ApiErrorResponse).error.code).toBe('NOT_ATTESTER')
	})

	it('rejects non-allowlisted RPC methods with 403 FORBIDDEN_RPC_METHOD and forwards allowlisted methods', async () => {
		const upstreamBody = JSON.stringify({ jsonrpc: '2.0', id: 2, result: 345_678 })
		const rpcLayer = makeTestWorkerLayer({
			sponsor: {
				proxyRpc: () => Effect.succeed({ status: 200, body: upstreamBody }),
			},
		})

		const forbiddenRes = await handleRequestWithLayer(
			new Request('https://demo.opalhq.xyz/api/rpc', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'getProgramAccounts', params: [] }),
			}),
			rpcLayer,
		)
		expect(forbiddenRes.status).toBe(403)
		expect(((await forbiddenRes.json()) as ApiErrorResponse).error.code).toBe('FORBIDDEN_RPC_METHOD')

		const allowedRes = await handleRequestWithLayer(
			new Request('https://demo.opalhq.xyz/api/rpc', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'getSlot', params: [] }),
			}),
			rpcLayer,
		)
		expect(allowedRes.status).toBe(200)
		expect(await allowedRes.text()).toBe(upstreamBody)
	})
})
