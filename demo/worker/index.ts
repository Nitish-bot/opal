import { Cause, Effect, type Layer } from 'effect'
import {
	ARWEAVE_TX_ID_REGEX,
	attestRequestSchema,
	createQuestionRequestSchema,
	overruleRequestSchema,
	questionActionRequestSchema,
	requestAttemptRequestSchema,
	uploadSpecRequestSchema,
	vetoRequestSchema,
} from '../src/shared/opal'
import { validateAndSerializeSpecification } from '../src/shared/presets'
import { checkArweaveGatewayEffect, fetchArweaveSpecEffect, parseArweaveGateways, uploadSpecEffect } from './arweave'
import { verifyCreatorToken } from './creator-token'
import {
	BadRequestError,
	CreatorTokenInvalidError,
	ForbiddenRpcMethodError,
	InternalWorkerError,
	jsonResponse,
	SpecificationInvalidError,
	type SponsorUnavailableError,
	type WorkerError,
	workerErrorToResponse,
} from './errors'
import {
	enforceCreateQuestionRateLimit,
	enforceRequestAttemptRateLimit,
	enforceSponsorActionRateLimit,
	enforceTurnstile,
	enforceUploadRateLimit,
} from './rate-limit'
import { RateLimiterDurableObject } from './rate-limiter-do'
import { makeLiveWorkerLayer, SolanaSponsorService, WorkerEnv, type WorkerServices } from './services'
import {
	attestEffect,
	createQuestionEffect,
	finalizeEffect,
	overruleEffect,
	readHealthEffect,
	requestAttemptEffect,
	vetoEffect,
	voidAfterDeadlineEffect,
} from './solana'
import type { Env } from './types'

const ALLOWED_RPC_METHODS = new Set([
	'getAccountInfo',
	'getMultipleAccounts',
	'getBalance',
	'getTokenAccountBalance',
	'getLatestBlockhash',
	'getSignatureStatuses',
	'getTransaction',
	'getSignaturesForAddress',
	'getSlot',
	'getBlockTime',
	'simulateTransaction',
	'sendTransaction',
	'isBlockhashValid',
	'getFeeForMessage',
	'getMinimumBalanceForRentExemption',
])

const parseJsonBodyEffect = <T>(
	request: Request,
	schema: {
		safeParse: (
			v: unknown,
		) =>
			| { success: true; data: T }
			| { success: false; error: { issues: Array<{ path: (string | number)[]; message: string }> } }
	},
): Effect.Effect<T, BadRequestError> =>
	Effect.gen(function* () {
		const raw = yield* Effect.tryPromise({
			try: () => request.json(),
			catch: () => new BadRequestError({ message: 'Request body must be valid JSON' }),
		})
		const result = schema.safeParse(raw)
		if (!result.success) {
			const message = result.error.issues
				.map((issue) => `${issue.path.join('.') || 'body'}: ${issue.message}`)
				.join('; ')
			return yield* Effect.fail(new BadRequestError({ message }))
		}
		return result.data
	})

const handleRpcProxyEffect = (
	request: Request,
): Effect.Effect<Response, WorkerError, SolanaSponsorService> =>
	Effect.gen(function* () {
		const payload = yield* Effect.tryPromise({
			try: () => request.json(),
			catch: () => new BadRequestError({ message: 'RPC body must be valid JSON' }),
		})
		const items = Array.isArray(payload) ? payload : [payload]
		if (items.length === 0) {
			return yield* Effect.fail(new BadRequestError({ message: 'Empty JSON-RPC batch' }))
		}
		for (const item of items) {
			if (
				typeof item !== 'object' ||
				item === null ||
				typeof (item as { method?: unknown }).method !== 'string'
			) {
				return yield* Effect.fail(
					new BadRequestError({ message: 'JSON-RPC request must include a method string' }),
				)
			}
			const method = (item as { method: string }).method
			if (!ALLOWED_RPC_METHODS.has(method)) {
				return yield* Effect.fail(
					new ForbiddenRpcMethodError({ message: `RPC method "${method}" is not allowlisted` }),
				)
			}
		}

		const sponsor = yield* SolanaSponsorService
		const { status, body } = yield* sponsor.proxyRpc(payload)
		return new Response(body, {
			status,
			headers: {
				'content-type': 'application/json; charset=utf-8',
				'cache-control': 'no-store',
			},
		})
	})

const requireValidCreatorToken = (
	questionAddress: string,
	creatorToken: string | undefined,
): Effect.Effect<void, CreatorTokenInvalidError | SponsorUnavailableError, SolanaSponsorService> =>
	Effect.gen(function* () {
		const sponsor = yield* SolanaSponsorService
		const { keypairBytes } = yield* sponsor.getSponsorSigner()
		if (!creatorToken || !verifyCreatorToken(questionAddress, creatorToken, keypairBytes)) {
			return yield* Effect.fail(
				new CreatorTokenInvalidError({
					message: 'Missing or invalid creator token for this Demo Question',
				}),
			)
		}
	})

export const handleApiRequestEffect = (
	request: Request,
	url: URL,
): Effect.Effect<Response, WorkerError, WorkerServices> =>
	Effect.gen(function* () {
		const { pathname } = url

		if (request.method === 'GET' && pathname === '/api/health') {
			return jsonResponse(yield* readHealthEffect())
		}

		if (request.method === 'POST' && pathname === '/api/rpc') {
			return yield* handleRpcProxyEffect(request)
		}

		if (request.method === 'POST' && pathname === '/api/upload-spec') {
			const body = yield* parseJsonBodyEffect(request, uploadSpecRequestSchema)
			yield* enforceTurnstile(body.turnstileToken, request)
			yield* enforceUploadRateLimit(request)

			const result = validateAndSerializeSpecification(body.specification)
			if (!result.success) {
				return yield* Effect.fail(new SpecificationInvalidError({ message: result.error }))
			}
			const sponsor = yield* SolanaSponsorService
			const { keypairBytes } = yield* sponsor.getSponsorSigner()
			return jsonResponse(yield* uploadSpecEffect(result.bytes, keypairBytes))
		}

		if (request.method === 'GET' && pathname.startsWith('/api/gateway-check/')) {
			const txId = pathname.slice('/api/gateway-check/'.length)
			if (!ARWEAVE_TX_ID_REGEX.test(txId)) {
				return yield* Effect.fail(new BadRequestError({ message: 'Invalid Arweave transaction ID' }))
			}
			const lengthParam = url.searchParams.get('length')
			const sha256Param = url.searchParams.get('sha256')
			const expected =
				lengthParam !== null && sha256Param !== null
					? { length: Number.parseInt(lengthParam, 10), sha256Hex: sha256Param }
					: undefined
			if (
				expected &&
				(!Number.isInteger(expected.length) ||
					expected.length < 1 ||
					!/^[0-9a-f]{64}$/i.test(expected.sha256Hex))
			) {
				return yield* Effect.fail(
					new BadRequestError({ message: 'Invalid length or sha256 query parameter' }),
				)
			}
			const env = yield* WorkerEnv
			const gateways = parseArweaveGateways(env.ARWEAVE_GATEWAYS)
			return jsonResponse(yield* checkArweaveGatewayEffect(txId, gateways, expected))
		}

		if (request.method === 'GET' && pathname.startsWith('/api/spec/')) {
			const txId = pathname.slice('/api/spec/'.length)
			const env = yield* WorkerEnv
			const gateways = parseArweaveGateways(env.ARWEAVE_GATEWAYS)
			return jsonResponse(yield* fetchArweaveSpecEffect(txId, gateways))
		}

		if (request.method === 'POST' && pathname === '/api/sponsor/create-question') {
			const body = yield* parseJsonBodyEffect(request, createQuestionRequestSchema)
			yield* enforceTurnstile(body.turnstileToken, request)
			yield* enforceCreateQuestionRateLimit(request)
			return jsonResponse(yield* createQuestionEffect(body))
		}

		if (request.method === 'POST' && pathname === '/api/sponsor/request-attempt') {
			const body = yield* parseJsonBodyEffect(request, requestAttemptRequestSchema)
			yield* enforceTurnstile(body.turnstileToken, request)
			yield* enforceRequestAttemptRateLimit(request)
			return jsonResponse(yield* requestAttemptEffect(body.question))
		}

		if (request.method === 'POST' && pathname === '/api/sponsor/veto') {
			const body = yield* parseJsonBodyEffect(request, vetoRequestSchema)
			yield* enforceTurnstile(body.turnstileToken, request)
			yield* enforceSponsorActionRateLimit(request)
			yield* requireValidCreatorToken(body.question, body.creatorToken)
			return jsonResponse(yield* vetoEffect(body.question))
		}

		if (request.method === 'POST' && pathname === '/api/sponsor/overrule') {
			const body = yield* parseJsonBodyEffect(request, overruleRequestSchema)
			yield* enforceTurnstile(body.turnstileToken, request)
			yield* enforceSponsorActionRateLimit(request)
			yield* requireValidCreatorToken(body.question, body.creatorToken)
			return jsonResponse(yield* overruleEffect(body.question, body.outcome))
		}

		if (request.method === 'POST' && pathname === '/api/sponsor/attest') {
			const body = yield* parseJsonBodyEffect(request, attestRequestSchema)
			yield* enforceTurnstile(body.turnstileToken, request)
			yield* enforceSponsorActionRateLimit(request)
			yield* requireValidCreatorToken(body.question, body.creatorToken)
			return jsonResponse(yield* attestEffect(body.question, body.answer))
		}

		if (request.method === 'POST' && pathname === '/api/sponsor/finalize') {
			const body = yield* parseJsonBodyEffect(request, questionActionRequestSchema)
			yield* enforceTurnstile(body.turnstileToken, request)
			yield* enforceSponsorActionRateLimit(request)
			return jsonResponse(yield* finalizeEffect(body.question))
		}

		if (request.method === 'POST' && pathname === '/api/sponsor/void-after-deadline') {
			const body = yield* parseJsonBodyEffect(request, questionActionRequestSchema)
			yield* enforceTurnstile(body.turnstileToken, request)
			yield* enforceSponsorActionRateLimit(request)
			return jsonResponse(yield* voidAfterDeadlineEffect(body.question))
		}

		return yield* Effect.fail(
			new BadRequestError({
				status: 404,
				message: `Unknown API route: ${request.method} ${pathname}`,
			}),
		)
	})

export const handleRequestWithLayer = (
	request: Request,
	layer: Layer.Layer<WorkerServices>,
): Promise<Response> => {
	const program = Effect.gen(function* () {
		const url = new URL(request.url)
		if (url.pathname.startsWith('/api/')) {
			return yield* handleApiRequestEffect(request, url)
		}

		const env = yield* WorkerEnv
		if (env.ASSETS) {
			return yield* Effect.tryPromise({
				try: () => env.ASSETS!.fetch(request),
				catch: (thrown) =>
					new InternalWorkerError({
						message: thrown instanceof Error ? thrown.message : String(thrown),
					}),
			})
		}
		return new Response('Not Found', { status: 404 })
	}).pipe(
		Effect.provide(layer),
		Effect.catch((error) => Effect.succeed(workerErrorToResponse(error))),
		Effect.catchCause((cause) => {
			const squashed = Cause.squash(cause)
			const message = squashed instanceof Error ? squashed.message : String(squashed)
			return Effect.succeed(workerErrorToResponse(new InternalWorkerError({ message })))
		}),
	)

	return Effect.runPromise(program)
}

export { RateLimiterDurableObject }

export default {
	fetch(request: Request, env: Env): Promise<Response> {
		return handleRequestWithLayer(request, makeLiveWorkerLayer(env))
	},
}
