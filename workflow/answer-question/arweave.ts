// Fetches a Question's Specification file from Arweave gateways, through
// whatever means its host gives it to fetch a URL.
import type { AttemptRunMeans } from './attempt-run'
import type { QuestionView } from './opal'
import { findFileMismatch } from './specification'

/** What fetching a URL gave: the bytes served, an error status, or no reply. */
export type Fetched = { kind: 'bytes'; bytes: Uint8Array } | { kind: 'status'; status: number } | { kind: 'unreachable'; reason: string }

const BASE64URL_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'

// Unpadded base64url, written out because CRE's QuickJS runtime has no
// `Buffer` and may lack `btoa`.
const encodeBase64Url = (bytes: ArrayLike<number>) => {
	let encoded = ''
	for (let index = 0; index < bytes.length; index += 3) {
		const chunk = (bytes[index] << 16) | ((bytes[index + 1] ?? 0) << 8) | (bytes[index + 2] ?? 0)
		const characters = Math.min(bytes.length - index, 3) + 1
		for (let position = 0; position < characters; position++) {
			encoded += BASE64URL_ALPHABET[(chunk >> (18 - 6 * position)) & 63]
		}
	}
	return encoded
}

// ar.io gateways serve a transaction's bytes at `/raw/<ID>`. At `/<ID>` they
// redirect to a subdomain, and CRE's HTTP capability refuses redirects.
const getFileUrl = (arweaveGateway: string, transactionId: string) => `${arweaveGateway}/raw/${transactionId}`

// The statuses with which a gateway answers that it has no file at the URL.
// Any other error status, such as a 5xx or 429 for being rate limited, means
// the gateway didn't answer.
export const NO_FILE_STATUSES = new Set([404, 410])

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
 * or answers with an error status other than 404 or 410 hasn't answered.
 */
export const fetchSpecificationFile = async (
	{ fetchBytes, log }: Pick<AttemptRunMeans, 'fetchBytes' | 'log'>,
	arweaveGateways: ReadonlyArray<string>,
	specification: QuestionView['specification'],
): Promise<FetchedSpecification> => {
	// An Arweave transaction ID is its 32 bytes in unpadded base64url.
	const transactionId = encodeBase64Url(specification.arweaveTransactionId)
	let mismatch: string | undefined
	let answered = false
	for (const arweaveGateway of arweaveGateways) {
		const url = getFileUrl(arweaveGateway, transactionId)
		const fetched = await fetchBytes(url)
		if (fetched.kind === 'unreachable') {
			log(`Fetching ${url} failed: ${fetched.reason}`)
			continue
		}
		if (fetched.kind === 'status' && !NO_FILE_STATUSES.has(fetched.status)) {
			log(`${url} answered with status ${fetched.status}`)
			continue
		}
		answered = true
		if (fetched.kind === 'status') {
			log(`${url} has no file`)
			continue
		}
		const fileMismatch = findFileMismatch(fetched.bytes, specification)
		if (fileMismatch === undefined) {
			return { status: 'found', file: fetched.bytes }
		}
		mismatch = fileMismatch
		log(`${url} served a file that fails its ${fileMismatch}`)
	}
	if (mismatch !== undefined) {
		return { status: 'notServed', reason: `The Specification fails its ${mismatch}` }
	}
	if (answered) {
		return { status: 'notServed', reason: `No Arweave gateway that answered has the Specification ${transactionId}` }
	}
	log(`No Arweave gateway answered for the Specification ${transactionId}`)
	return { status: 'unanswered' }
}
