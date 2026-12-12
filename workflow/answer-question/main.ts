// The CRE host: the workflow's entry point. It registers the log trigger,
// hands the Attempt run its means of reaching the outside world from CRE,
// translates CRE's errors into plain failures, and writes whichever report
// the run decides.
import {
	bytesToBase64,
	ConfidentialHTTPClient,
	consensusIdenticalAggregation,
	DeadlineExceeded,
	HTTPClient,
	type HTTPSendRequester,
	handler,
	httpRequest,
	isCapabilityExecutionError,
	ok,
	Runner,
	type Runtime,
	SolanaClient,
	type SolanaDecodedLog,
	SolanaTxStatus,
	solanaAccountMeta,
	solanaAddressToBytes,
	text,
	Unavailable,
} from '@chainlink/cre-sdk'
import type { Address } from '@solana/addresses'
import { getBase58Decoder } from '@solana/codecs'
import { z } from 'zod'
import { type AttemptRunMeans, type PanelReply, runAttempt } from './attempt-run'
import { type Fetched, NO_FILE_STATUSES } from './arweave'
import { DECISIONS_TIMEOUT_SECONDS, type DecisionsRequest } from './decisions'
import { ensureError } from './errors'
import {
	type AttemptRequested,
	decodeQuestionAccount,
	Opal,
	type Question,
	QuestionState,
	type Report,
	reportCodec,
} from './generated/Opal'
import { getMinimumConfidence, getReceiverAccounts, type QuestionView } from './opal'

const configSchema = z.object({
	chainSelectorName: z.literal('solana-devnet'),
	// Opal's Config account, at the PDA with seed `config`.
	opalConfig: z.string(),
	forwarderState: z.string(),
	// The PDA with seeds `forwarder`, the forwarder state and Opal's program ID,
	// under the forwarder program. It is configured rather than derived because
	// @solana/addresses derives PDAs with crypto.subtle, which QuickJS lacks.
	forwarderAuthority: z.string(),
	// Tried in order until one serves the Specification.
	arweaveGateways: z.array(z.string()).nonempty(),
	parallelDecisionsUrl: z.string(),
})

type Config = z.infer<typeof configSchema>

/** The Vault DON secret holding the Parallel API key. */
const PARALLEL_API_KEY_SECRET = 'parallelApiKey'

// CRE refuses a Solana write without a compute limit. This is the most the
// simulator allows, leaving room for the real forwarder, which recovers a
// signature for each of f+1 DON nodes. A limit costs nothing unless a
// priority fee is set.
const REPORT_COMPUTE_LIMIT = 300_000

const base58Decoder = getBase58Decoder()

const getSolanaClient = (config: Config) =>
	new SolanaClient(SolanaClient.SUPPORTED_CHAIN_SELECTORS[config.chainSelectorName])

const getOpal = (config: Config) => new Opal(getSolanaClient(config))

/** Fills the Attempt run's view of a Question from the bindings'. */
const getQuestionView = (question: Question): QuestionView => {
	const { attempts, route } = question
	return {
		pending: question.state === QuestionState.Pending,
		openRequestNumber: attempts !== null && attempts.requestedAt !== null ? attempts.requestNumber : null,
		askTime: question.askTime,
		deadline: question.deadline,
		outcomeCount: question.outcomeCount,
		specification: question.specification,
		minimumConfidence: getMinimumConfidence('panel' in route ? route.panel : null),
	}
}

/** Reads a Question with CRE's Solana read. */
const readQuestion = (runtime: Runtime<Config>, address: Address) => {
	const reply = getSolanaClient(runtime.config)
		.getAccountInfoWithOpts(runtime, {
			account: bytesToBase64(solanaAddressToBytes(address)),
			opts: { encoding: 'ENCODING_TYPE_BASE64', commitment: 'COMMITMENT_TYPE_CONFIRMED' },
		})
		.result()
	if (reply.value?.data?.body.case !== 'raw') {
		throw new Error(`Question ${address} has no account data`)
	}
	return getQuestionView(decodeQuestionAccount(reply.value.data.body.value))
}

// Nodes that hear 404 from a gateway and nodes that hear 410 agree that it
// has no file, so every no-file status becomes 404 before the nodes compare.
const NO_FILE_STATUS = 404

const fetchOnNode = (sendRequester: HTTPSendRequester, url: string): Fetched => {
	const response = sendRequester.sendRequest({ url, method: 'GET' }).result()
	if (ok(response)) {
		return { kind: 'bytes', bytes: response.body }
	}
	return { kind: 'status', status: NO_FILE_STATUSES.has(response.statusCode) ? NO_FILE_STATUS : response.statusCode }
}

/**
 * Fetches a URL on every node, which must agree on what it answered. A URL
 * that can't be reached, or whose answer the nodes don't agree on, gives no
 * reply.
 */
const fetchBytes = (runtime: Runtime<Config>, url: string): Fetched => {
	try {
		return new HTTPClient()
			.sendRequest(runtime, fetchOnNode, consensusIdenticalAggregation<Fetched>())(url)
			.result()
	} catch (thrownObject) {
		return { kind: 'unreachable', reason: ensureError(thrownObject).message }
	}
}

/**
 * How a failed Confidential HTTP call to Parallel translates, if it is a
 * timeout or an unreachable Parallel. A DON is expected to raise
 * `DeadlineExceeded` and `Unavailable` for these. The simulator raises code 3,
 * InvalidArgument, for both, with Go's "context deadline exceeded" or
 * "connection refused" in the detail, so matching that text is a stopgap
 * until a run on a CRE DON shows which codes it raises (#77).
 */
const translatePanelError = (error: Error): PanelReply | undefined => {
	if (!isCapabilityExecutionError(error)) {
		return undefined
	}
	if (error.code === DeadlineExceeded || error.detail.includes('context deadline exceeded')) {
		return { kind: 'timedOut' }
	}
	if (error.code === Unavailable || error.detail.includes('connection refused')) {
		return { kind: 'unreachable' }
	}
	return undefined
}

/**
 * Makes one Parallel Decisions call through Confidential HTTP. The API key
 * reaches the request only through the header template, and the request goes
 * in the raw body, which isn't run through the template engine. Any failure
 * other than a timeout or an unreachable Parallel, such as a missing Vault
 * secret, throws, so the run writes no report and the request can be renewed.
 */
const askParallel = (runtime: Runtime<Config>, request: DecisionsRequest): PanelReply => {
	let response
	try {
		response = new ConfidentialHTTPClient()
			.sendRequest(runtime, {
				vaultDonSecrets: [{ key: PARALLEL_API_KEY_SECRET }],
				request: httpRequest({
					url: runtime.config.parallelDecisionsUrl,
					method: 'POST',
					bodyBytes: new TextEncoder().encode(JSON.stringify(request)),
					headers: {
						'content-type': 'application/json',
						'x-api-key': `{{.${PARALLEL_API_KEY_SECRET}}}`,
					},
					timeout: `${DECISIONS_TIMEOUT_SECONDS}s`,
				}),
			})
			.result()
	} catch (thrownObject) {
		const error = ensureError(thrownObject)
		const reply = translatePanelError(error)
		if (reply === undefined) {
			throw error
		}
		runtime.log(`The Confidential HTTP call failed: ${error.message}`)
		return reply
	}
	return ok(response) ? { kind: 'reply', body: text(response) } : { kind: 'status', status: response.statusCode }
}

/**
 * Writes a report through the forwarder, encoded with the bindings' codec for
 * the IDL's `Report`, and returns its transaction signature.
 */
const writeReport = (runtime: Runtime<Config>, question: Address, report: Report) => {
	const config = runtime.config
	const remainingAccounts = getReceiverAccounts(config, question).map(({ address, writable }) =>
		solanaAccountMeta(address, writable),
	)
	// The bindings generate a writer for each struct in the IDL, but none for an
	// enum such as `Report`, so the report goes through the generic writer.
	const reply = getOpal(config).writeReport(runtime, new Uint8Array(reportCodec.encode(report)), remainingAccounts, {
		computeLimit: REPORT_COMPUTE_LIMIT,
	})
	if (reply.txStatus !== SolanaTxStatus.SUCCESS) {
		throw new Error(`Writing the report failed: ${reply.errorMessage ?? reply.txStatus}`)
	}
	const signature = reply.txSignature ? base58Decoder.decode(reply.txSignature) : ''
	runtime.log(`Report written in transaction ${signature}`)
	return signature
}

/**
 * Runs the Attempt run for one Attempt request. Returns the report's
 * transaction signature, or an empty string if the run stops without
 * reporting.
 */
const onAttemptRequested = async (runtime: Runtime<Config>, { data: event }: SolanaDecodedLog<AttemptRequested>) => {
	const means: AttemptRunMeans = {
		readQuestion: async (address) => readQuestion(runtime, address),
		// DON time, which every node agrees on.
		now: () => runtime.now(),
		fetchBytes: async (url) => fetchBytes(runtime, url),
		askPanel: async (request) => askParallel(runtime, request),
		log: (message) => runtime.log(message),
	}
	const report = await runAttempt(means, runtime.config.arweaveGateways, event)
	return report === undefined ? '' : writeReport(runtime, event.question, report)
}

export const initWorkflow = (config: Config) => [
	handler(getOpal(config).logTriggerAttemptRequestedLog('opal-attempt-requested'), onAttemptRequested),
]

export async function main() {
	const runner = await Runner.newRunner<Config>({ configSchema })
	await runner.run(initWorkflow)
}
