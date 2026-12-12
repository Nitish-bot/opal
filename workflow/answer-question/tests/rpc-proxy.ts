// Stands between Surfpool's RPC and the runner and its simulator runs,
// recording each JSON-RPC call and failing the calls a test chooses.

type RpcCall = { method: string; params: Array<unknown> }

/** How a failed call fails: an HTTP status, as a rate-limited RPC sends, or a JSON-RPC error. */
type Fault = { status: number } | { error: { code: number; message: string } }

type FaultRule = {
	method: string
	fault: Fault
	// How many more calls to fail.
	remaining: number
}

export const startRpcProxy = (targetUrl: string) => {
	const calls: Array<RpcCall> = []
	const failedCalls: Array<RpcCall> = []
	const rules: Array<FaultRule> = []

	const server = Bun.serve({
		port: 0,
		fetch: async (request) => {
			const body = await request.text()
			const call = JSON.parse(body) as RpcCall & { id: unknown }
			calls.push({ method: call.method, params: call.params })
			const rule = rules.find(({ method, remaining }) => method === call.method && remaining > 0)
			if (rule) {
				rule.remaining -= 1
				failedCalls.push({ method: call.method, params: call.params })
				return 'status' in rule.fault
					? new Response(null, { status: rule.fault.status })
					: Response.json({ jsonrpc: '2.0', id: call.id, error: rule.fault.error })
			}
			return fetch(targetUrl, { method: 'POST', headers: { 'content-type': 'application/json' }, body })
		},
	})

	/** Fails the next `count` calls of `method` as `fault`. */
	const fail = (method: string, fault: Fault, count = 1) => {
		rules.push({ method, fault, remaining: count })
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
