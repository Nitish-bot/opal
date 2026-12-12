// Runs the workflow's CRE handler, main.ts, in CRE's test runtime on a test
// chain: CRE's Solana read and report write go to the chain, the report
// through the mock forwarder, and its HTTP calls get the replies a test
// chooses. Call it inside CRE's `test`, which gives each test its own mocks.
import { type SolanaLog, SolanaClient } from '@chainlink/cre-sdk'
import {
	ConfidentialHttpMock,
	HttpActionsMock,
	newTestRuntime,
	REPORT_METADATA_HEADER_LENGTH,
	SolanaMock,
} from '@chainlink/cre-sdk/test'
import { AccountRole, getAddressDecoder } from '@solana/kit'
import { FailedTransactionMetadata, type TransactionMetadata } from 'litesvm'
import devnetConfig from '../config.devnet.json'
import { newOpalMock } from '../generated/Opal_mock'
import { initWorkflow } from '../main'
import { identifyOpalEvent, OpalEvent } from '../opal-client'
import { type Chain, getEventData, getForwarderReportInstruction, getStoredFile, WORKFLOW } from './chain'

/**
 * What one Arweave gateway answers, at `/raw/<Arweave transaction ID>` as
 * ar.io gateways do: the files stored with `storeSpecification`, one file for
 * every ID, one status for every ID, or no answer.
 */
type GatewayReply = 'stored' | { file: Uint8Array } | { status: number } | 'unreachable'

/**
 * What Parallel's Decisions API answers: a body with a status, or the error
 * CRE's Confidential HTTP raises instead. CRE reads an error message of the
 * form `Visibility:Origin:Code:detail` as a capability error with that code,
 * and any other message as a plain error.
 */
export type ParallelReply = { body: unknown; status?: number } | { error: string }

export type Replies = {
	// The config's gateways, in order.
	gateways?: Array<GatewayReply>
	parallel?: ParallelReply
	// The workflow owner and name the DON signs the report as.
	workflow?: typeof WORKFLOW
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

type WorkflowConfig = Parameters<typeof initWorkflow>[0]

export const PARALLEL_DECISIONS_URL = 'https://parallel.test/v1/decisions'
const GATEWAY_URL = /^https:\/\/gateway-(\d+)\.test\/raw\/(.+)$/
const MILLISECONDS_PER_SECOND = 1000

const addressDecoder = getAddressDecoder()
const base64 = (bytes: Uint8Array | string) => Buffer.from(bytes).toString('base64')

/**
 * Runs the workflow on the AttemptRequested event of `request`, a request
 * transaction, at the chain's time, with the gateways and Parallel replying
 * as given. Rejects if the run throws, as CRE then fails the run.
 */
export const runWorkflow = async (
	chain: Chain,
	request: TransactionMetadata,
	{ gateways = ['stored'], parallel = { body: getChoiceResponse('1', 0.9) }, workflow = WORKFLOW }: Replies = {},
) => {
	const event = getEventData(request).find((data) => identifyOpalEvent(data) === OpalEvent.AttemptRequested)
	if (!event) {
		throw new Error('The request transaction requested no Attempt')
	}
	const config: WorkflowConfig = {
		...devnetConfig,
		chainSelectorName: 'solana-devnet',
		arweaveGateways: gateways.map((_, index) => `https://gateway-${index}.test`) as WorkflowConfig['arweaveGateways'],
		parallelDecisionsUrl: PARALLEL_DECISIONS_URL,
	}

	const solanaMock = SolanaMock.testInstance(SolanaClient.SUPPORTED_CHAIN_SELECTORS[config.chainSelectorName])
	solanaMock.getAccountInfoWithOpts = ({ account }) => {
		const read = chain.svm.getAccount(addressDecoder.decode(account))
		return read.exists ? { value: { data: { raw: base64(read.data) } } } : {}
	}

	HttpActionsMock.testInstance().sendRequest = ({ url }) => {
		const [, index, transactionId] = url.match(GATEWAY_URL) ?? []
		const reply = gateways[Number(index)]
		if (reply === undefined || reply === 'unreachable') {
			throw new Error(`${url} can't be reached`)
		}
		if (reply !== 'stored' && 'status' in reply) {
			return { statusCode: reply.status }
		}
		const file = reply === 'stored' ? getStoredFile(transactionId) : reply.file
		return file ? { statusCode: 200, body: base64(file) } : { statusCode: 404 }
	}

	const parallelRequests: Array<Parameters<NonNullable<ConfidentialHttpMock['sendRequest']>>[0]> = []
	ConfidentialHttpMock.testInstance().sendRequest = (input) => {
		parallelRequests.push(input)
		if ('error' in parallel) {
			throw new Error(parallel.error)
		}
		return { statusCode: parallel.status ?? 200, body: base64(JSON.stringify(parallel.body)) }
	}

	// Every report the run writes, as the forwarder's transaction.
	const reports: Array<TransactionMetadata> = []
	newOpalMock(solanaMock).writeReport = ({ report, remainingAccounts }) => {
		const instruction = getForwarderReportInstruction({
			transmitter: chain.anyone.address,
			receiverAccounts: remainingAccounts.map(({ publicKey, isWritable }) => ({
				address: addressDecoder.decode(publicKey),
				role: isWritable ? AccountRole.WRITABLE : AccountRole.READONLY,
			})),
			workflow,
			receiverReport: report.rawReport.subarray(REPORT_METADATA_HEADER_LENGTH),
		})
		const result = chain.trySend([instruction])
		if (result instanceof FailedTransactionMetadata) {
			return { txStatus: 'TX_STATUS_FATAL', errorMessage: result.toString() }
		}
		reports.push(result)
		return { txStatus: 'TX_STATUS_SUCCESS', txSignature: base64(result.signature()) }
	}

	// DON time, from the chain's clock.
	const timeProvider = () => Number(chain.now()) * MILLISECONDS_PER_SECOND
	const runtime = newTestRuntime(null, { timeProvider }, config)
	const [entry] = initWorkflow(runtime.config)
	const signature = await entry.fn(runtime, entry.trigger.adapt({ data: event } as unknown as SolanaLog))
	return { signature, logs: runtime.getLogs().join('\n'), parallelRequests, reports }
}

export type Run = Awaited<ReturnType<typeof runWorkflow>>
