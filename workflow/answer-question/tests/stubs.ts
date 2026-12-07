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

/** Records every Decisions request and answers each with `response`. */
export const startParallelStub = (response: unknown) => {
	const requests: Array<ReceivedRequest> = []
	const server = Bun.serve({
		port: 0,
		fetch: async (request) => {
			requests.push({ url: request.url, headers: request.headers, body: await request.text() })
			return Response.json(response)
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
