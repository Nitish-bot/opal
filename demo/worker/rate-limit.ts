import { Clock, Effect } from 'effect'
import { type InternalWorkerError, RateLimitedError, type TurnstileFailedError } from './errors'
import { RateLimitStore, TurnstileService, WorkerEnv } from './services'

const MINUTE_MS = 60_000
const HOUR_MS = 3_600_000
const DAY_MS = 86_400_000

export const getClientIp = (request: Request): string => {
	const cfIp = request.headers.get('CF-Connecting-IP')?.trim()
	if (cfIp) return cfIp
	const forwarded = request.headers.get('X-Forwarded-For')?.split(',')[0]?.trim()
	if (forwarded) return forwarded
	return '127.0.0.1'
}

const parsePositiveInt = (raw: string | undefined, fallback: number): number => {
	const parsed = Number.parseInt(raw ?? '', 10)
	return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback
}

const checkSlidingWindowEffect = (
	key: string,
	limit: number,
	windowMs: number,
	scope: 'ip' | 'global',
	cost = 1,
): Effect.Effect<void, RateLimitedError | InternalWorkerError, RateLimitStore> =>
	Effect.gen(function* () {
		const now = yield* Clock.currentTimeMillis
		const store = yield* RateLimitStore
		const result = yield* store.consumeSlot(key, limit, windowMs, now, cost)
		if (!result.allowed) {
			return yield* Effect.fail(
				new RateLimitedError({
					message: `Demo rate limit reached; try again in ${result.retryAfterSeconds} seconds`,
					retryAfterSeconds: result.retryAfterSeconds,
					scope,
				}),
			)
		}
	})

export const enforceCreateQuestionRateLimit = (
	request: Request,
): Effect.Effect<void, RateLimitedError | InternalWorkerError, WorkerEnv | RateLimitStore> =>
	Effect.gen(function* () {
		const env = yield* WorkerEnv
		const ip = getClientIp(request)
		const maxPerHour = parsePositiveInt(env.MAX_QUESTIONS_PER_HOUR, 10)
		const maxPerDay = parsePositiveInt(env.MAX_QUESTIONS_PER_DAY, 120)

		yield* checkSlidingWindowEffect(`rl:create:ip:${ip}`, maxPerHour, HOUR_MS, 'ip')
		yield* checkSlidingWindowEffect('rl:create:global', maxPerDay, DAY_MS, 'global')
	})

export const enforceRequestAttemptRateLimit = (
	request: Request,
): Effect.Effect<void, RateLimitedError | InternalWorkerError, WorkerEnv | RateLimitStore> =>
	Effect.gen(function* () {
		const env = yield* WorkerEnv
		const ip = getClientIp(request)
		const maxPerHour = parsePositiveInt(env.MAX_ATTEMPTS_PER_HOUR, 15)
		const maxPerDay = parsePositiveInt(env.MAX_ATTEMPTS_PER_DAY, 250)

		yield* checkSlidingWindowEffect(`rl:attempt:ip:${ip}`, maxPerHour, HOUR_MS, 'ip')
		yield* checkSlidingWindowEffect('rl:attempt:global', maxPerDay, DAY_MS, 'global')
	})

export const enforceUploadRateLimit = (
	request: Request,
): Effect.Effect<void, RateLimitedError | InternalWorkerError, WorkerEnv | RateLimitStore> =>
	Effect.gen(function* () {
		const env = yield* WorkerEnv
		const ip = getClientIp(request)
		const maxPerHour = Math.max(20, parsePositiveInt(env.MAX_QUESTIONS_PER_HOUR, 10) * 2)
		const maxPerDay = parsePositiveInt(env.MAX_UPLOADS_PER_DAY, 240)

		yield* checkSlidingWindowEffect(`rl:upload:ip:${ip}`, maxPerHour, HOUR_MS, 'ip')
		yield* checkSlidingWindowEffect('rl:upload:global', maxPerDay, DAY_MS, 'global')
	})

export const enforceRpcRateLimit = (
	request: Request,
	cost = 1,
): Effect.Effect<void, RateLimitedError | InternalWorkerError, WorkerEnv | RateLimitStore> =>
	Effect.gen(function* () {
		const env = yield* WorkerEnv
		const ip = getClientIp(request)
		const maxPerMinute = parsePositiveInt(env.MAX_RPC_PER_MINUTE, 180)
		const maxPerDay = parsePositiveInt(env.MAX_RPC_PER_DAY, 50_000)

		yield* checkSlidingWindowEffect(`rl:rpc:ip:${ip}`, maxPerMinute, MINUTE_MS, 'ip', cost)
		yield* checkSlidingWindowEffect('rl:rpc:global', maxPerDay, DAY_MS, 'global', cost)
	})

export const enforceSponsorActionRateLimit = (
	request: Request,
): Effect.Effect<void, RateLimitedError | InternalWorkerError, WorkerEnv | RateLimitStore> =>
	Effect.gen(function* () {
		const env = yield* WorkerEnv
		const ip = getClientIp(request)
		const maxPerHour = parsePositiveInt(env.MAX_ACTIONS_PER_HOUR, 30)
		const maxPerDay = parsePositiveInt(env.MAX_ACTIONS_PER_DAY, 300)

		yield* checkSlidingWindowEffect(`rl:action:ip:${ip}`, maxPerHour, HOUR_MS, 'ip')
		yield* checkSlidingWindowEffect('rl:action:global', maxPerDay, DAY_MS, 'global')
	})

export const enforceTurnstile = (
	token: string | undefined,
	request: Request,
): Effect.Effect<void, TurnstileFailedError, TurnstileService> =>
	Effect.gen(function* () {
		const turnstile = yield* TurnstileService
		yield* turnstile.verify(token, getClientIp(request))
	})
