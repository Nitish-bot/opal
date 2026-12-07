import {
	bytesToBase64,
	consensusIdenticalAggregation,
	HTTPClient,
	type HTTPSendRequester,
	ok,
	type Runtime,
	text,
} from '@chainlink/cre-sdk'
import type { ReadonlyUint8Array } from '@solana/codecs'
import { z } from 'zod'

// The shape of a Specification file, as the README's "Integrating with Opal"
// section describes it.
const specificationSchema = z.object({
	version: z.literal(1),
	title: z.string(),
	outcomes: z.array(z.object({ name: z.string(), description: z.string().optional() })),
	rules: z.string(),
})

export type Specification = z.infer<typeof specificationSchema>

// An Arweave transaction ID is its 32 bytes in unpadded base64url.
const getArweaveTransactionId = (bytes: ReadonlyUint8Array): string =>
	bytesToBase64(Uint8Array.from(bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')

const fetchText = (sendRequester: HTTPSendRequester, url: string): string => {
	const response = sendRequester.sendRequest({ url, method: 'GET' }).result()
	if (!ok(response)) {
		throw new Error(`Fetching ${url} failed with status ${response.statusCode}`)
	}
	return text(response)
}

/**
 * Fetches a Question's Specification from an Arweave gateway and parses it.
 * Every node fetches it, and the nodes must agree on the exact text.
 */
export const fetchSpecification = (
	runtime: Runtime<unknown>,
	arweaveGateway: string,
	arweaveTransactionId: ReadonlyUint8Array,
): Specification => {
	const url = `${arweaveGateway}/${getArweaveTransactionId(arweaveTransactionId)}`
	const specificationText = new HTTPClient()
		.sendRequest(runtime, fetchText, consensusIdenticalAggregation<string>())(url)
		.result()
	return specificationSchema.parse(JSON.parse(specificationText))
}
