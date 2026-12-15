import { fetchMaybeToken } from '@solana-program/token'
import {
	type Address,
	appendTransactionMessageInstructions,
	assertIsTransactionWithBlockhashLifetime,
	createKeyPairSignerFromBytes,
	createSolanaRpc,
	createTransactionMessage,
	getBase58Encoder,
	getSignatureFromTransaction,
	type Instruction,
	isSolanaError,
	type KeyPairSigner,
	pipe,
	sendTransactionWithoutConfirmingFactory,
	setTransactionMessageFeePayerSigner,
	setTransactionMessageLifetimeUsingBlockhash,
	type Signature,
	signTransactionMessageWithSigners,
	SOLANA_ERROR__INSTRUCTION_ERROR__CUSTOM,
} from '@solana/kit'
import { fetchSysvarClock } from '@solana/sysvars'
import { Context, Effect, Layer, Option } from 'effect'
import {
	type Config,
	fetchConfig,
	fetchQuestion,
	fetchRouteSettings,
	findConfigPda,
	MAX_SPECIFICATION_LENGTH,
	OPAL_ERROR__ASK_TIME_IN_PAST,
	OPAL_ERROR__NOT_ATTESTER,
	OPAL_ERROR__NOT_REVIEWER,
	type Question,
	Route,
} from '../../workflow/answer-question/opal-client'
import { isOpalInstructionError } from '../src/shared/create-question'
import { findRouteSettingsPda, findUsdcAta, type RouteInput } from '../src/shared/opal'
import {
	ArweaveUploadFailedError,
	AskTimeInPastError,
	InternalWorkerError,
	NotAttesterError,
	NotReviewerError,
	OpalProgramError,
	SponsorUnavailableError,
	TurnstileFailedError,
	type WorkerError,
} from './errors'
import type { ConsumeResult } from './rate-limiter-do'
import type { DurableObjectNamespaceBinding, Env } from './types'

const TURBO_UPLOAD_SOLANA_URL = 'https://upload.ardrive.io/v1/tx/solana'
const GATEWAY_TIMEOUT_MS = 8000

export type RouteKind = RouteInput['kind']

export class WorkerEnv extends Context.Service<WorkerEnv, Env>()('WorkerEnv') {}

export interface RateLimitStoreShape {
	readonly consumeSlot: (
		key: string,
		limit: number,
		windowMs: number,
		now: number,
	) => Effect.Effect<ConsumeResult, InternalWorkerError>
}

export class RateLimitStore extends Context.Service<RateLimitStore, RateLimitStoreShape>()('RateLimitStore') {}

export interface TurnstileServiceShape {
	readonly verify: (token: string | undefined, remoteIp: string) => Effect.Effect<void, TurnstileFailedError>
}

export class TurnstileService extends Context.Service<TurnstileService, TurnstileServiceShape>()(
	'TurnstileService',
) {}

export interface ArweaveServiceShape {
	readonly uploadDataItem: (raw: Uint8Array, fallbackId: string) => Effect.Effect<string, ArweaveUploadFailedError>
	readonly fetchRaw: (gateway: string, txId: string) => Effect.Effect<Uint8Array | null>
}

export class ArweaveService extends Context.Service<ArweaveService, ArweaveServiceShape>()('ArweaveService') {}

export type SignatureStatus =
	| 'pending'
	| 'confirmed'
	| 'finalized'
	| { readonly failed: string; readonly customErrorCode?: number; readonly instructionIndex?: number }

export interface SolanaSponsorServiceShape {
	readonly getSponsorSigner: () => Effect.Effect<
		{ readonly signer: KeyPairSigner; readonly keypairBytes: Uint8Array },
		SponsorUnavailableError
	>
	readonly getClusterTime: () => Effect.Effect<bigint, WorkerError>
	readonly getSponsorBalances: (owner: Address) => Effect.Effect<
		{ readonly solLamports: bigint; readonly usdcMinorUnits: bigint; readonly usdcAtaExists: boolean },
		WorkerError
	>
	readonly fetchHealthAccounts: () => Effect.Effect<
		{ readonly config: Config; readonly routeFees: Record<RouteKind, bigint>; readonly clusterTime: bigint },
		WorkerError
	>
	readonly fetchQuestion: (questionAddress: Address) => Effect.Effect<Question, WorkerError>
	readonly sendTransaction: (
		payer: KeyPairSigner,
		instructions: ReadonlyArray<Instruction>,
	) => Effect.Effect<Signature, WorkerError | AskTimeInPastError>
	readonly getSignatureStatus: (signature: Signature) => Effect.Effect<SignatureStatus, WorkerError>
	readonly getTransactionLogs: (signature: Signature) => Effect.Effect<readonly string[], WorkerError>
	readonly proxyRpc: (payload: unknown) => Effect.Effect<{ readonly status: number; readonly body: string }, WorkerError>
}

export class SolanaSponsorService extends Context.Service<SolanaSponsorService, SolanaSponsorServiceShape>()(
	'SolanaSponsorService',
) {}

export type WorkerServices = WorkerEnv | RateLimitStore | TurnstileService | ArweaveService | SolanaSponsorService

// Shared fallback store when RATE_LIMITER is unbound across requests in local dev and tests.
const sharedFallbackMemoryStore = new Map<string, ReadonlyArray<number>>()

export const makeInMemoryRateLimitStoreLayer = (
	store: Map<string, ReadonlyArray<number>> = new Map(),
): Layer.Layer<RateLimitStore> =>
	Layer.succeed(RateLimitStore, {
		consumeSlot: (key, limit, windowMs, now) =>
			Effect.sync(() => {
				const cutoff = now - windowMs
				const recent = (store.get(key) ?? []).filter((ts) => ts > cutoff)
				if (recent.length >= limit) {
					const oldest = recent[0] ?? now
					const retryAfterSeconds = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000))
					store.set(key, recent)
					return { allowed: false, retryAfterSeconds } as const
				}
				store.set(key, [...recent, now])
				return { allowed: true } as const
			}),
	})

const toInternalError = (thrown: unknown): InternalWorkerError =>
	new InternalWorkerError({ message: thrown instanceof Error ? thrown.message : String(thrown) })

export const makeDurableObjectRateLimitStoreLayer = (
	namespace: DurableObjectNamespaceBinding,
): Layer.Layer<RateLimitStore> =>
	Layer.succeed(RateLimitStore, {
		consumeSlot: (key, limit, windowMs, now) =>
			Effect.tryPromise({
				try: async () => {
					const stub = namespace.get(namespace.idFromName(key))
					const response = await stub.fetch('https://rate-limiter/consume', {
						method: 'POST',
						headers: { 'content-type': 'application/json' },
						body: JSON.stringify({ key, limit, windowMs, now }),
					})
					if (!response.ok) {
						throw new Error(`Rate limiter Durable Object returned ${response.status}`)
					}
					return (await response.json()) as ConsumeResult
				},
				catch: toInternalError,
			}),
	})

export const makeLiveRateLimitStoreLayer = (
	rateLimiter?: DurableObjectNamespaceBinding,
): Layer.Layer<RateLimitStore> =>
	rateLimiter
		? makeDurableObjectRateLimitStoreLayer(rateLimiter)
		: makeInMemoryRateLimitStoreLayer(sharedFallbackMemoryStore)

export const makeLiveTurnstileLayer = (env: Env): Layer.Layer<TurnstileService> =>
	Layer.succeed(TurnstileService, {
		verify: (token, remoteIp) =>
			Effect.gen(function* () {
				const secret = env.TURNSTILE_SECRET_KEY?.trim()
				if (!secret) {
					return
				}
				if (!token || !token.trim()) {
					const siteKey = env.TURNSTILE_SITE_KEY?.trim()
					const message = siteKey
						? 'Verification challenge token is missing'
						: 'Verification challenge token is missing (TURNSTILE_SITE_KEY must also be set when TURNSTILE_SECRET_KEY is configured)'
					return yield* Effect.fail(new TurnstileFailedError({ message }))
				}
				const body = new URLSearchParams({
					secret,
					response: token.trim(),
					remoteip: remoteIp,
				})
				const response = yield* Effect.tryPromise({
					try: () =>
						fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
							method: 'POST',
							headers: { 'content-type': 'application/x-www-form-urlencoded' },
							body,
						}),
					catch: (thrown) =>
						new TurnstileFailedError({
							message: thrown instanceof Error ? thrown.message : String(thrown),
						}),
				})
				if (!response.ok) {
					return yield* Effect.fail(
						new TurnstileFailedError({ message: `Verification service returned ${response.status}` }),
					)
				}
				const result = yield* Effect.tryPromise({
					try: () => response.json() as Promise<{ success?: boolean }>,
					catch: (thrown) =>
						new TurnstileFailedError({
							message: thrown instanceof Error ? thrown.message : String(thrown),
						}),
				})
				if (!result.success) {
					return yield* Effect.fail(new TurnstileFailedError({ message: 'Verification challenge failed' }))
				}
			}),
	})

export const makeLiveArweaveLayer = (): Layer.Layer<ArweaveService> =>
	Layer.succeed(ArweaveService, {
		uploadDataItem: (raw, fallbackId) =>
			Effect.gen(function* () {
				const response = yield* Effect.tryPromise({
					try: () =>
						fetch(TURBO_UPLOAD_SOLANA_URL, {
							method: 'POST',
							headers: {
								'content-type': 'application/octet-stream',
							},
							body: raw as BodyInit,
						}),
					catch: (thrown) =>
						new ArweaveUploadFailedError({
							message: thrown instanceof Error ? thrown.message : String(thrown),
						}),
				})
				if (!response.ok) {
					const errorText = yield* Effect.tryPromise({
						try: () => response.text(),
						catch: () => '',
					}).pipe(Effect.catch(() => Effect.succeed('')))
					return yield* Effect.fail(
						new ArweaveUploadFailedError({
							message: `Turbo upload failed (${response.status}): ${errorText.slice(0, 200)}`,
						}),
					)
				}
				const result = yield* Effect.tryPromise({
					try: () => response.json() as Promise<{ id?: string }>,
					catch: (thrown) =>
						new ArweaveUploadFailedError({
							message: thrown instanceof Error ? thrown.message : String(thrown),
						}),
				})
				return result.id ?? fallbackId
			}),
		fetchRaw: (gateway, txId) =>
			Effect.tryPromise({
				try: async (signal) => {
					const response = await fetch(`${gateway}/raw/${txId}`, {
						redirect: 'error',
						signal,
					})
					if (!response.ok) return null
					const contentLength = response.headers.get('content-length')
					if (contentLength !== null && Number(contentLength) > MAX_SPECIFICATION_LENGTH) {
						return null
					}
					const bytes = new Uint8Array(await response.arrayBuffer())
					if (bytes.length > MAX_SPECIFICATION_LENGTH) {
						return null
					}
					return bytes
				},
				catch: () => null,
			}).pipe(
				Effect.timeoutOption(GATEWAY_TIMEOUT_MS),
				Effect.map((option) => (Option.isSome(option) ? option.value : null)),
				Effect.catch(() => Effect.succeed(null)),
			),
	})

const parsePrivateKeyBytesEffect = (raw: string | undefined): Effect.Effect<Uint8Array, SponsorUnavailableError> => {
	const trimmed = raw?.trim()
	if (!trimmed) {
		return Effect.fail(new SponsorUnavailableError({ message: 'Sponsor wallet is not configured' }))
	}
	if (trimmed.startsWith('[')) {
		let parsed: unknown
		try {
			parsed = JSON.parse(trimmed)
		} catch {
			return Effect.fail(new SponsorUnavailableError({ message: 'Sponsor private key JSON is malformed' }))
		}
		if (
			!Array.isArray(parsed) ||
			parsed.length !== 64 ||
			parsed.some((n) => typeof n !== 'number' || !Number.isInteger(n) || n < 0 || n > 255)
		) {
			return Effect.fail(
				new SponsorUnavailableError({ message: 'Sponsor private key JSON must be a 64-byte array' }),
			)
		}
		return Effect.succeed(new Uint8Array(parsed))
	}
	try {
		const decoded = getBase58Encoder().encode(trimmed)
		if (decoded.length !== 64) {
			return Effect.fail(
				new SponsorUnavailableError({
					message: 'Sponsor private key must be a 64-byte JSON array or base58 keypair',
				}),
			)
		}
		return Effect.succeed(Uint8Array.from(decoded))
	} catch {
		return Effect.fail(
			new SponsorUnavailableError({
				message: 'Sponsor private key must be a 64-byte JSON array or base58 keypair',
			}),
		)
	}
}

const getRpcEffect = (env: Env) => {
	const rpcUrl = env.DEVNET_RPC_URL?.trim()
	if (!rpcUrl) {
		return Effect.fail(new SponsorUnavailableError({ message: 'Devnet RPC URL is not configured' }))
	}
	return Effect.succeed(createSolanaRpc(rpcUrl))
}

const extractErrorMessage = (thrown: unknown): string => {
	const candidates = [thrown, thrown instanceof Error ? thrown.cause : undefined]
	for (const candidate of candidates) {
		if (
			isSolanaError(candidate, SOLANA_ERROR__INSTRUCTION_ERROR__CUSTOM) ||
			(candidate instanceof Error && candidate.message)
		) {
			if (candidate instanceof Error && candidate.message.includes('Error Message:')) {
				const match = /Error Message:\s*([^\n.]+(?:\.[^\n]*)?)/.exec(candidate.message)
				if (match) return match[1].trim()
			}
			if (candidate instanceof Error) {
				return candidate.message
			}
		}
	}
	return thrown instanceof Error ? thrown.message : String(thrown)
}

export const mapTransactionError = (thrown: unknown, instructions: ReadonlyArray<Instruction>): WorkerError => {
	if (isOpalInstructionError(thrown, instructions, OPAL_ERROR__ASK_TIME_IN_PAST)) {
		return new AskTimeInPastError({ message: extractErrorMessage(thrown) })
	}
	if (isOpalInstructionError(thrown, instructions, OPAL_ERROR__NOT_REVIEWER)) {
		return new NotReviewerError({ message: 'Only the Question Reviewer can Veto or Overrule it' })
	}
	if (isOpalInstructionError(thrown, instructions, OPAL_ERROR__NOT_ATTESTER)) {
		return new NotAttesterError({ message: 'Only the Question Attester can post its Answer' })
	}
	if (isOpalInstructionError(thrown, instructions)) {
		return new OpalProgramError({ message: extractErrorMessage(thrown) })
	}
	return new InternalWorkerError({ message: extractErrorMessage(thrown) })
}

const extractCustomInstructionError = (
	err: unknown,
): { readonly instructionIndex: number; readonly customErrorCode: number } | undefined => {
	if (typeof err !== 'object' || err === null || !('InstructionError' in err)) {
		return undefined
	}
	const ixErr = (err as { InstructionError?: unknown }).InstructionError
	if (!Array.isArray(ixErr) || ixErr.length < 2) {
		return undefined
	}
	const [index, detail] = ixErr
	if (typeof index !== 'number' && typeof index !== 'bigint') {
		return undefined
	}
	if (typeof detail === 'object' && detail !== null && 'Custom' in detail) {
		const code = (detail as { Custom?: unknown }).Custom
		if (typeof code === 'number' || typeof code === 'bigint') {
			return {
				instructionIndex: Number(index),
				customErrorCode: Number(code),
			}
		}
	}
	return undefined
}

export const makeLiveSolanaSponsorLayer = (env: Env): Layer.Layer<SolanaSponsorService> =>
	Layer.succeed(SolanaSponsorService, {
		getSponsorSigner: () =>
			Effect.gen(function* () {
				const keypairBytes = yield* parsePrivateKeyBytesEffect(env.DEMO_PAYER_PRIVATE_KEY)
				const signer = yield* Effect.tryPromise({
					try: () => createKeyPairSignerFromBytes(keypairBytes),
					catch: (thrown) =>
						new SponsorUnavailableError({
							message: thrown instanceof Error ? thrown.message : String(thrown),
						}),
				})
				return { signer, keypairBytes }
			}),
		getClusterTime: () =>
			Effect.gen(function* () {
				const rpc = yield* getRpcEffect(env)
				const clock = yield* Effect.tryPromise({
					try: () => fetchSysvarClock(rpc, { commitment: 'processed' }),
					catch: toInternalError,
				})
				return clock.unixTimestamp
			}),
		getSponsorBalances: (owner) =>
			Effect.gen(function* () {
				const rpc = yield* getRpcEffect(env)
				return yield* Effect.tryPromise({
					try: async () => {
						const ata = await findUsdcAta(owner)
						const [{ value: solLamports }, maybeToken] = await Promise.all([
							rpc.getBalance(owner, { commitment: 'confirmed' }).send(),
							fetchMaybeToken(rpc, ata, { commitment: 'confirmed' }),
						])
						return {
							solLamports,
							usdcMinorUnits: maybeToken.exists ? maybeToken.data.amount : 0n,
							usdcAtaExists: maybeToken.exists,
						}
					},
					catch: toInternalError,
				})
			}),
		fetchHealthAccounts: () =>
			Effect.gen(function* () {
				const rpc = yield* getRpcEffect(env)
				return yield* Effect.tryPromise({
					try: async () => {
						const [configAddress] = await findConfigPda()
						const [independentAddr, reviewedAddr, trustedAddr] = await Promise.all([
							findRouteSettingsPda(Route.IndependentPanel),
							findRouteSettingsPda(Route.ReviewedPanel),
							findRouteSettingsPda(Route.TrustedAttester),
						])
						const [configAccount, independentSettings, reviewedSettings, trustedSettings, clock] =
							await Promise.all([
								fetchConfig(rpc, configAddress, { commitment: 'confirmed' }),
								fetchRouteSettings(rpc, independentAddr, { commitment: 'confirmed' }),
								fetchRouteSettings(rpc, reviewedAddr, { commitment: 'confirmed' }),
								fetchRouteSettings(rpc, trustedAddr, { commitment: 'confirmed' }),
								fetchSysvarClock(rpc, { commitment: 'confirmed' }),
							])
						return {
							config: configAccount.data,
							routeFees: {
								IndependentPanel: independentSettings.data.params.fee,
								ReviewedPanel: reviewedSettings.data.params.fee,
								TrustedAttester: trustedSettings.data.params.fee,
							},
							clusterTime: clock.unixTimestamp,
						}
					},
					catch: toInternalError,
				})
			}),
		fetchQuestion: (questionAddress) =>
			Effect.gen(function* () {
				const rpc = yield* getRpcEffect(env)
				const account = yield* Effect.tryPromise({
					try: () => fetchQuestion(rpc, questionAddress, { commitment: 'confirmed' }),
					catch: toInternalError,
				})
				return account.data
			}),
		sendTransaction: (payer, instructions) =>
			Effect.gen(function* () {
				const rpc = yield* getRpcEffect(env)
				const sendWithoutConfirming = sendTransactionWithoutConfirmingFactory({ rpc })
				const { value: latestBlockhash } = yield* Effect.tryPromise({
					try: () => rpc.getLatestBlockhash({ commitment: 'confirmed' }).send(),
					catch: toInternalError,
				})
				const signedTx = yield* Effect.tryPromise({
					try: () =>
						signTransactionMessageWithSigners(
							pipe(
								createTransactionMessage({ version: 'legacy' }),
								(message) => setTransactionMessageFeePayerSigner(payer, message),
								(message) => setTransactionMessageLifetimeUsingBlockhash(latestBlockhash, message),
								(message) => appendTransactionMessageInstructions([...instructions], message),
							),
						),
					catch: toInternalError,
				})
				assertIsTransactionWithBlockhashLifetime(signedTx)
				const signature = getSignatureFromTransaction(signedTx)
				yield* Effect.tryPromise({
					try: () => sendWithoutConfirming(signedTx, { commitment: 'confirmed' }),
					catch: (thrown) => mapTransactionError(thrown, instructions),
				})
				return signature
			}),
		getSignatureStatus: (signature) =>
			Effect.gen(function* () {
				const rpc = yield* getRpcEffect(env)
				const {
					value: [status],
				} = yield* Effect.tryPromise({
					try: () => rpc.getSignatureStatuses([signature], { searchTransactionHistory: true }).send(),
					catch: toInternalError,
				})
				if (!status) {
					return 'pending' as const
				}
				if (status.err !== null) {
					const failed = JSON.stringify(status.err, (_, value) =>
						typeof value === 'bigint' ? value.toString() : value,
					)
					const customErr = extractCustomInstructionError(status.err)
					return customErr ? { failed, ...customErr } : { failed }
				}
				if (status.confirmationStatus === 'finalized') {
					return 'finalized' as const
				}
				if (status.confirmationStatus === 'confirmed') {
					return 'confirmed' as const
				}
				return 'pending' as const
			}),
		getTransactionLogs: (signature) =>
			Effect.gen(function* () {
				const rpc = yield* getRpcEffect(env)
				const tx = yield* Effect.tryPromise({
					try: () =>
						rpc
							.getTransaction(signature, {
								commitment: 'confirmed',
								encoding: 'json',
								maxSupportedTransactionVersion: 0,
							})
							.send(),
					catch: toInternalError,
				})
				return tx?.meta?.logMessages ?? []
			}),
		proxyRpc: (payload) =>
			Effect.gen(function* () {
				const rpcUrl = env.DEVNET_RPC_URL?.trim()
				if (!rpcUrl) {
					return yield* Effect.fail(new SponsorUnavailableError({ message: 'Devnet RPC URL is not configured' }))
				}
				return yield* Effect.tryPromise({
					try: async () => {
						const upstream = await fetch(rpcUrl, {
							method: 'POST',
							headers: { 'content-type': 'application/json' },
							body: JSON.stringify(payload),
						})
						const body = await upstream.text()
						return { status: upstream.status, body }
					},
					catch: toInternalError,
				})
			}),
	})

export const makeLiveWorkerLayer = (env: Env): Layer.Layer<WorkerServices> =>
	Layer.mergeAll(
		Layer.succeed(WorkerEnv, env),
		makeLiveRateLimitStoreLayer(env.RATE_LIMITER),
		makeLiveTurnstileLayer(env),
		makeLiveArweaveLayer(),
		makeLiveSolanaSponsorLayer(env),
	)
