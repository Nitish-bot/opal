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

// The statuses with which a gateway answers that it has no file at the URL.
// Any other error status, such as a 5xx or 429 for being rate limited, means
// the gateway didn't answer.
const NO_FILE_STATUSES = new Set([404, 410])

/** What a gateway answered: the file it served, or that it has none. */
type GatewayAnswer = { status: 'served'; file: Uint8Array } | { status: 'noFile' }

const fetchFile = (sendRequester: HTTPSendRequester, url: string): GatewayAnswer => {
	const response = sendRequester.sendRequest({ url, method: 'GET' }).result()
	if (ok(response)) {
		return { status: 'served', file: response.body }
	}
	if (NO_FILE_STATUSES.has(response.statusCode)) {
		return { status: 'noFile' }
	}
	throw new Error(`${url} answered with status ${response.statusCode}`)
}

/**
 * The Question's Specification file; or, when every gateway that answered
 * served other bytes or no file, why none of them is it; or that no gateway
 * answered.
 */
export type FetchedSpecification =
	| { status: 'found'; file: Uint8Array }
	| { status: 'notServed'; reason: string }
	| { status: 'unanswered' }

/**
 * Fetches a Question's Specification file, trying each gateway in turn until
 * one serves the bytes the Question records. A gateway that can't be reached
 * or answers with an error status other than 404 or 410 hasn't answered. Every
 * node fetches the file, and the nodes must agree on what each gateway
 * answered.
 */
export const fetchSpecificationFile = (
	runtime: Runtime<unknown>,
	arweaveGateways: ReadonlyArray<string>,
	specification: Question['specification'],
): FetchedSpecification => {
	const transactionId = getArweaveTransactionId(specification.arweaveTransactionId)
	const httpClient = new HTTPClient()
	let mismatch: string | undefined
	let answered = false
	for (const arweaveGateway of arweaveGateways) {
		const url = getFileUrl(arweaveGateway, transactionId)
		let answer: GatewayAnswer
		try {
			answer = httpClient.sendRequest(runtime, fetchFile, consensusIdenticalAggregation<GatewayAnswer>())(url).result()
		} catch (thrownObject) {
			runtime.log(`Fetching ${url} failed: ${ensureError(thrownObject).message}`)
			continue
		}
		answered = true
		if (answer.status === 'noFile') {
			runtime.log(`${url} has no file`)
			continue
		}
		const fileMismatch = findFileMismatch(answer.file, specification)
		if (fileMismatch === undefined) {
			return { status: 'found', file: answer.file }
		}
		mismatch = fileMismatch
		runtime.log(`${url} served a file that fails its ${fileMismatch}`)
	}
	if (mismatch !== undefined) {
		return { status: 'notServed', reason: `The Specification fails its ${mismatch}` }
	}
	if (answered) {
		return { status: 'notServed', reason: `No Arweave gateway that answered has the Specification ${transactionId}` }
	}
	runtime.log(`No Arweave gateway answered for the Specification ${transactionId}`)
	return { status: 'unanswered' }
}
