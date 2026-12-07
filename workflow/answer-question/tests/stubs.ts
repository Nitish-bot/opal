// Local servers that stand in for an Arweave gateway and for Parallel's
// Decisions API, so the workflow runs without paying for Parallel jobs.

/** Serves each file at `/raw/<Arweave transaction ID>`, as ar.io gateways do. */
export const startArweaveStub = (files: Map<string, Uint8Array>) =>
	Bun.serve({
		port: 0,
		routes: {
			'/raw/:transactionId': (request) => {
				const file = files.get(request.params.transactionId)
				return file ? new Response(file) : new Response('Not found', { status: 404 })
			},
		},
		fetch: () => new Response('Not found', { status: 404 }),
	})

export type ReceivedRequest = {
	url: string
	headers: Headers
	body: string
}

export type ParallelStubOptions = {
	status?: number
	delayMilliseconds?: number
}

/**
 * Records every Decisions request and answers each with `response`, with the
 * given status, after the given delay.
 */
export const startParallelStub = (
	response: unknown,
	{ status = 200, delayMilliseconds = 0 }: ParallelStubOptions = {},
) => {
	const requests: Array<ReceivedRequest> = []
	const server = Bun.serve({
		port: 0,
		// Bun closes a connection after 10 idle seconds by default, which would
		// end a delayed reply before the simulator's timeout does.
		idleTimeout: 0,
		fetch: async (request) => {
			requests.push({ url: request.url, headers: request.headers, body: await request.text() })
			await Bun.sleep(delayMilliseconds)
			return Response.json(response, { status })
		},
	})
	return { server, requests }
}

/** A Decisions answer picking `choice` with the given probability. */
export const getChoiceResponse = (choice: string, probability: number) => ({
	mode: 'fast',
	answers: {
		outcome: { type: 'choice', choice, probabilities: { [choice]: probability }, confidence: null },
	},
	usage: { input_tokens: 0, output_tokens: 0 },
	citations: [{ url: 'https://example.com/result', title: null, excerpts: [] }],
	decision_id: 'decisions_00000000000000000000000000000000',
})

/** A Decisions answer refusing to pick. */
export const REFUSAL_RESPONSE = {
	...getChoiceResponse('0', 1),
	answers: { outcome: { type: 'refusal' } },
}

/** The body Parallel sends with an error status. */
export const ERROR_RESPONSE = {
	type: 'error',
	error: { ref_id: '00000000-0000-0000-0000-000000000000', message: 'Internal server error' },
}
