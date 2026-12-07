// Fetches a Question's Specification file from Arweave gateways.
import {
	bytesToBase64,
	consensusIdenticalAggregation,
	HTTPClient,
	type HTTPSendRequester,
	ok,
	type Runtime,
} from '@chainlink/cre-sdk'

// An Arweave transaction ID is its 32 bytes in unpadded base64url.
const getArweaveTransactionId = (bytes: ReadonlyArray<number>): string =>
	bytesToBase64(Uint8Array.from(bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')

// ar.io gateways serve a transaction's bytes at `/raw/<ID>`. At `/<ID>` they
// redirect to a subdomain, and CRE's HTTP capability refuses redirects.
const getFileUrl = (arweaveGateway: string, transactionId: string) => `${arweaveGateway}/raw/${transactionId}`

const fetchFile = (sendRequester: HTTPSendRequester, url: string): Uint8Array => {
	const response = sendRequester.sendRequest({ url, method: 'GET' }).result()
	if (!ok(response)) {
		throw new Error(`${url} answered with status ${response.statusCode}`)
	}
	return response.body
}

// In JS it's possible to throw *anything*. A sensible programmer
// will only throw Errors but we must still check to satisfy
// TypeScript (and flag any craziness)
const ensureError = (thrownObject: unknown): Error =>
	thrownObject instanceof Error ? thrownObject : new Error(`Non-Error thrown: ${String(thrownObject)}`)

/**
 * Fetches the file stored at an Arweave transaction ID, trying each gateway in
 * turn until one serves it. Every node fetches it, and the nodes must agree on
 * its exact bytes. Throws if no gateway serves it.
 */
export const fetchSpecificationFile = (
	runtime: Runtime<unknown>,
	arweaveGateways: ReadonlyArray<string>,
	arweaveTransactionId: ReadonlyArray<number>,
): Uint8Array => {
	const transactionId = getArweaveTransactionId(arweaveTransactionId)
	const httpClient = new HTTPClient()
	for (const arweaveGateway of arweaveGateways) {
		const url = getFileUrl(arweaveGateway, transactionId)
		try {
			return httpClient
				.sendRequest(runtime, fetchFile, consensusIdenticalAggregation<Uint8Array>())(url)
				.result()
		} catch (thrownObject) {
			runtime.log(`Fetching ${url} failed: ${ensureError(thrownObject).message}`)
		}
	}
	throw new Error(`No Arweave gateway served the Specification ${transactionId}`)
}
