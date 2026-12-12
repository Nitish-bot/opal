// Fetches a Question's Specification file from Arweave gateways.
import {
	bytesToBase64,
	consensusIdenticalAggregation,
	HTTPClient,
	type HTTPSendRequester,
	ok,
	type Runtime,
} from '@chainlink/cre-sdk'
import { ensureError } from './errors'
import type { Question } from './generated/Opal'
import { findFileMismatch } from './specification'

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

/**
 * The Question's Specification file, why the files the gateways served aren't
 * it, or that no gateway served a file.
 */
export type FetchedSpecification =
	| { status: 'found'; file: Uint8Array }
	| { status: 'mismatched'; error: string }
	| { status: 'unserved' }

/**
 * Fetches a Question's Specification file, trying each gateway in turn until
 * one serves the bytes the Question records. Every node fetches the file, and
 * the nodes must agree on its exact bytes.
 */
export const fetchSpecificationFile = (
	runtime: Runtime<unknown>,
	arweaveGateways: ReadonlyArray<string>,
	specification: Question['specification'],
): FetchedSpecification => {
	const transactionId = getArweaveTransactionId(specification.arweaveTransactionId)
	const httpClient = new HTTPClient()
	let mismatch: string | undefined
	for (const arweaveGateway of arweaveGateways) {
		const url = getFileUrl(arweaveGateway, transactionId)
		let file: Uint8Array
		try {
			file = httpClient.sendRequest(runtime, fetchFile, consensusIdenticalAggregation<Uint8Array>())(url).result()
		} catch (thrownObject) {
			runtime.log(`Fetching ${url} failed: ${ensureError(thrownObject).message}`)
			continue
		}
		mismatch = findFileMismatch(file, specification)
		if (mismatch === undefined) {
			return { status: 'found', file }
		}
		runtime.log(`${url} served a file that fails its ${mismatch}`)
	}
	if (mismatch !== undefined) {
		return { status: 'mismatched', error: mismatch }
	}
	runtime.log(`No Arweave gateway served the Specification ${transactionId}`)
	return { status: 'unserved' }
}
