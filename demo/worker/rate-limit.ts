import { Clock, Effect, Layer } from 'effect'
import { type InternalWorkerError, RateLimitedError, TurnstileFailedError } from './errors'
import {
	makeLiveRateLimitStoreLayer,
	RateLimitStore,
	TurnstileService,
	WorkerEnv,
} from './services'
import type { Env } from './types'

const HOUR_MS = 3_600_000
const DAY_MS = 86_400_000

export type RateLimitResult =
	| { allowed: true }
	| { allowed: false; retryAfterSeconds: number; scope: 'ip' | 'global' }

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
): Effect.Effect<void, RateLimitedError | InternalWorkerError, RateLimitStore> =>
	Effect.gen(function* () {
		const now = yield* Clock.currentTimeMillis
		const store = yield* RateLimitStore
		const cutoff = now - windowMs
		const recent = (yield* store.getTimestamps(key)).filter((ts) => ts > cutoff)

		if (recent.length >= limit) {
			const oldest = recent[0] ?? now
			const retryAfterSeconds = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000))
			return yield* Effect.fail(
				new RateLimitedError({
					message: `Demo rate limit reached; try again in ${retryAfterSeconds} seconds`,
					retryAfterSeconds,
					scope,
				}),
			)
		}

		yield* store.putTimestamps(key, [...recent, now], windowMs)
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

		yield* checkSlidingWindowEffect(`rl:attempt:ip:${ip}`, maxPerHour, HOUR_MS, 'ip')
	})

export const enforceUploadRateLimit = (
	request: Request,
): Effect.Effect<void, RateLimitedError | InternalWorkerError, WorkerEnv | RateLimitStore> =>
	Effect.gen(function* () {
		const env = yield* WorkerEnv
		const ip = getClientIp(request)
		const maxPerHour = Math.max(20, parsePositiveInt(env.MAX_QUESTIONS_PER_HOUR, 10) * 2)

		yield* checkSlidingWindowEffect(`rl:upload:ip:${ip}`, maxPerHour, HOUR_MS, 'ip')
	})

export const enforceTurnstile = (
	token: string | undefined,
	request: Request,
): Effect.Effect<void, TurnstileFailedError, TurnstileService> =>
	Effect.gen(function* () {
		const turnstile = yield* TurnstileService
		yield* turnstile.verify(token, getClientIp(request))
	})

const runRateLimitCheck = (
	effect: Effect.Effect<void, RateLimitedError | InternalWorkerError, WorkerEnv | RateLimitStore>,
	env: Env,
): Promise<RateLimitResult> => {
	const layer = Layer.mergeAll(Layer.succeed(WorkerEnv, env), makeLiveRateLimitStoreLayer(env.RATE_LIMIT_KV))
	return Effect.runPromise(
		effect.pipe(
			Effect.as<RateLimitResult>({ allowed: true }),
			Effect.catchTag('RateLimitedError', (error) =>
				Effect.succeed<RateLimitResult>({
					allowed: false,
					retryAfterSeconds: error.retryAfterSeconds,
					scope: error.scope,
				}),
			),
			Effect.provide(layer),
		),
	)
}

export const checkCreateQuestionRateLimit = (request: Request, env: Env): Promise<RateLimitResult> =>
	runRateLimitCheck(enforceCreateQuestionRateLimit(request), env)

export const checkRequestAttemptRateLimit = (request: Request, env: Env): Promise<RateLimitResult> =>
	runRateLimitCheck(enforceRequestAttemptRateLimit(request), env)
