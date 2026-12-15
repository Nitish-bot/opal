type ConsumeRequest = {
	key: string
	limit: number
	windowMs: number
	now: number
}

export type ConsumeResult =
	| { readonly allowed: true }
	| { readonly allowed: false; readonly retryAfterSeconds: number }

export interface RateLimiterTransaction {
	get<T = unknown>(key: string): Promise<T | undefined>
	put<T>(key: string, value: T): Promise<void>
}

export interface RateLimiterState {
	blockConcurrencyWhile<T>(callback: () => Promise<T>): Promise<T>
	readonly storage: {
		transaction<T>(closure: (txn: RateLimiterTransaction) => Promise<T>): Promise<T>
	}
}

/**
 * Single-writer Durable Object enforcing atomic sliding-window rate limits per key.
 */
export class RateLimiterDurableObject {
	constructor(private readonly state: RateLimiterState) {}

	async fetch(request: Request): Promise<Response> {
		const url = new URL(request.url)
		if (request.method !== 'POST' || url.pathname !== '/consume') {
			return new Response('Not Found', { status: 404 })
		}

		const { key, limit, windowMs, now } = (await request.json()) as ConsumeRequest
		const result = await this.state.blockConcurrencyWhile(() =>
			this.state.storage.transaction(async (txn) => {
				const cutoff = now - windowMs
				const stored = await txn.get<ReadonlyArray<number>>(key)
				const recent = Array.isArray(stored)
					? stored.filter((ts): ts is number => typeof ts === 'number' && ts > cutoff)
					: []

				if (recent.length >= limit) {
					const oldest = recent[0] ?? now
					const retryAfterSeconds = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000))
					await txn.put(key, recent)
					return { allowed: false, retryAfterSeconds } satisfies ConsumeResult
				}

				await txn.put(key, [...recent, now])
				return { allowed: true } satisfies ConsumeResult
			}),
		)

		return new Response(JSON.stringify(result), {
			status: 200,
			headers: { 'content-type': 'application/json; charset=utf-8' },
		})
	}
}
