// Stands between Surfpool's RPC and the runner and its simulator runs,
// recording each JSON-RPC call and failing the calls a test chooses.

type RpcCall = { method: string; params: Array<unknown> }

type FaultRule = {
	method: string
	// The HTTP status a failed call gets, such as 429 from a rate-limited RPC.
	status: number
	// How many more calls to fail.
	remaining: number
	// Failed calls get no reply until it settles.
	heldUntil?: Promise<unknown>
}

export const startRpcProxy = (targetUrl: string) => {
	const calls: Array<RpcCall> = []
	const failedCalls: Array<RpcCall> = []
	const rules: Array<FaultRule> = []

	const server = Bun.serve({
		port: 0,
		fetch: async (request) => {
			const body = await request.text()
			const call = JSON.parse(body) as RpcCall
			calls.push({ method: call.method, params: call.params })
			const rule = rules.find(({ method, remaining }) => method === call.method && remaining > 0)
			if (rule) {
				rule.remaining -= 1
				failedCalls.push({ method: call.method, params: call.params })
				await rule.heldUntil
				return new Response(null, { status: rule.status })
			}
			return fetch(targetUrl, { method: 'POST', headers: { 'content-type': 'application/json' }, body })
		},
	})

	/**
	 * Fails the next `count` calls of `method` with HTTP status `status`,
	 * replying only once `heldUntil` settles, if given.
	 */
	const fail = (method: string, status: number, count = 1, heldUntil?: Promise<unknown>) => {
		rules.push({ method, status, remaining: count, heldUntil })
	}

	/** Stops failing calls. */
	const heal = () => {
		rules.length = 0
	}

	/** The calls of `method` since the call at index `since`, failed or not. */
	const getCalls = (method: string, since = 0) => calls.slice(since).filter((call) => call.method === method)

	return { url: server.url.origin, calls, failedCalls, fail, heal, getCalls, stop: () => server.stop(true) }
}

export type RpcProxy = ReturnType<typeof startRpcProxy>
