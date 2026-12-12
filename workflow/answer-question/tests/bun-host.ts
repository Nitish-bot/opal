// Hosts the Attempt run in Bun, for local tests only: plain `fetch` for the
// Arweave gateways and Parallel, Solana Kit to read the Question and to send
// the report through Chainlink's mock forwarder, and the machine's clock.
// Devnet and production always run the workflow through CRE.
import { CryptoHasher } from 'bun'
import {
	AccountRole,
	type Address,
	address,
	containsBytes,
	getAddressEncoder,
	isSome,
	type KeyPairSigner,
	type Signature,
	unwrapOption,
} from '@solana/kit'
import type { Fetched } from '../arweave'
import { type AttemptRunMeans, type PanelReply, runAttempt } from '../attempt-run'
import { DECISIONS_TIMEOUT_SECONDS, type DecisionsRequest } from '../decisions'
import { MOCK_FORWARDER_PROGRAM } from '../devnet/addresses'
import { encodeWorkflowName, SIMULATOR_WORKFLOW_OWNER, type Solana } from '../devnet/opal'
import { getWorkflowName } from '../devnet/simulator'
import { ensureError } from '../errors'
import { getMinimumConfidence, getReceiverAccounts, type QuestionView, type ReportAccounts } from '../opal'
import {
	ATTEMPT_REQUESTED_EVENT_DISCRIMINATOR,
	fetchQuestion,
	getAttemptRequestedEventDecoder,
	getReportEncoder,
	OPAL_PROGRAM_ADDRESS,
	type Question,
	QuestionState,
	type Report,
} from '../opal-client'
import { TARGET } from './environment'

const SYSTEM_PROGRAM = address('11111111111111111111111111111111')

/** What the Bun host reads from a workflow config. */
export type BunHostConfig = ReportAccounts & {
	arweaveGateways: Array<string>
	parallelDecisionsUrl: string
}

export type BunRun = {
	// Where the run's own log lines go.
	logs: Array<string>
	solana: Solana
	// Pays for and signs the forwarder's transaction, as the simulator's wallet does.
	transmitter: KeyPairSigner
	config: BunHostConfig
	parallelApiKey: string
}

const PROGRAM_DATA_PREFIX = 'Program data: '

const sha256 = (bytes: Uint8Array | string) => new CryptoHasher('sha256').update(bytes).digest()

/** Fills the Attempt run's view of a Question from the Kit client's. */
const getQuestionView = (question: Question): QuestionView => {
	const attempts = unwrapOption(question.attempts)
	const { route } = question
	return {
		pending: question.state === QuestionState.Pending,
		openRequestNumber: attempts !== null && isSome(attempts.requestedAt) ? attempts.requestNumber : null,
		askTime: question.askTime,
		deadline: question.deadline,
		outcomeCount: question.outcomeCount,
		specification: question.specification,
		minimumConfidence: getMinimumConfidence('panel' in route ? unwrapOption(route.panel) : null),
	}
}

/** The first AttemptRequested event in a transaction's logs. */
const readAttemptRequest = async (solana: Solana, signature: Signature) => {
	const transaction = await solana.rpc
		.getTransaction(signature, { commitment: 'confirmed', encoding: 'json', maxSupportedTransactionVersion: 0 })
		.send()
	for (const log of transaction?.meta?.logMessages ?? []) {
		if (log.startsWith(PROGRAM_DATA_PREFIX)) {
			const data = Buffer.from(log.slice(PROGRAM_DATA_PREFIX.length), 'base64')
			if (containsBytes(data, ATTEMPT_REQUESTED_EVENT_DISCRIMINATOR, 0)) {
				return getAttemptRequestedEventDecoder().decode(data)
			}
		}
	}
	throw new Error(`${signature} emitted no AttemptRequested event`)
}

const fetchBytes = async (url: string): Promise<Fetched> => {
	try {
		// CRE's HTTP capability refuses redirects, so a redirect is a status here.
		const response = await fetch(url, { redirect: 'manual' })
		if (!response.ok) {
			return { kind: 'status', status: response.status }
		}
		return { kind: 'bytes', bytes: new Uint8Array(await response.arrayBuffer()) }
	} catch (thrownObject) {
		return { kind: 'unreachable', reason: ensureError(thrownObject).message }
	}
}

const askParallel = async ({ config, parallelApiKey }: BunRun, request: DecisionsRequest): Promise<PanelReply> => {
	try {
		const response = await fetch(config.parallelDecisionsUrl, {
			method: 'POST',
			headers: { 'content-type': 'application/json', 'x-api-key': parallelApiKey },
			body: JSON.stringify(request),
			signal: AbortSignal.timeout(DECISIONS_TIMEOUT_SECONDS * 1000),
		})
		if (!response.ok) {
			return { kind: 'status', status: response.status }
		}
		return { kind: 'reply', body: await response.text() }
	} catch (thrownObject) {
		// As in the CRE host, any other failure throws, so the run writes no report.
		const error = ensureError(thrownObject)
		if (error.name === 'TimeoutError') {
			return { kind: 'timedOut' }
		}
		// Bun names a refused connection `ConnectionRefused`, and newer versions `ECONNREFUSED`.
		if ('code' in error && (error.code === 'ConnectionRefused' || error.code === 'ECONNREFUSED')) {
			return { kind: 'unreachable' }
		}
		throw error
	}
}

// The mock forwarder's report, laid out as in
// https://github.com/smartcontractkit/chainlink-solana/tree/develop/contracts/programs/mock-forwarder:
// a version byte, the workflow execution ID and 12 more bytes that the
// forwarder keeps, then the 64 bytes of metadata it passes Opal, then the
// account hash and the payload.
const FORWARDER_METADATA_LENGTH = 45
const WORKFLOW_CID_LENGTH = 32
const REPORT_ID = [0, 1]
// The signatures, none, as the mock forwarder checks none, are counted in a
// leading byte, and a 96-byte report context follows the report.
const REPORT_CONTEXT_LENGTH = 96

const encodeU32 = (value: number) => {
	const bytes = new Uint8Array(4)
	new DataView(bytes.buffer).setUint32(0, value, true)
	return bytes
}

const encodeBytes = (bytes: Uint8Array) => Buffer.concat([encodeU32(bytes.length), bytes])

/**
 * The mock forwarder's `report` instruction, carrying `report` as from the
 * simulator's workflow, which calls Opal's `on_report` with the receiver
 * accounts that Opal's side of the report lists.
 */
const getForwarderReportInstruction = async (
	{ config, transmitter }: BunRun,
	question: Address,
	report: Report,
) => {
	const receiverAccounts = getReceiverAccounts(config, question).map((account) => ({
		...account,
		address: address(account.address),
	}))
	const accountHash = sha256(Buffer.concat(receiverAccounts.map((account) => new Uint8Array(getAddressEncoder().encode(account.address)))))
	const forwarderMetadata = new Uint8Array(FORWARDER_METADATA_LENGTH)
	forwarderMetadata.set(crypto.getRandomValues(new Uint8Array(32)), 1)
	const rawReport = Buffer.concat([
		forwarderMetadata,
		new Uint8Array(WORKFLOW_CID_LENGTH),
		encodeWorkflowName(await getWorkflowName(TARGET)),
		SIMULATOR_WORKFLOW_OWNER,
		new Uint8Array(REPORT_ID),
		accountHash,
		encodeBytes(new Uint8Array(getReportEncoder().encode(report))),
	])
	const data = Buffer.concat([new Uint8Array([0]), rawReport, new Uint8Array(REPORT_CONTEXT_LENGTH)])
	const [forwarderState, forwarderAuthority, ...otherReceiverAccounts] = receiverAccounts
	return {
		programAddress: MOCK_FORWARDER_PROGRAM,
		// The forwarder's own accounts, among them the forwarder state and its
		// authority for Opal, then the rest of the accounts Opal receives.
		accounts: [
			{ address: forwarderState.address, role: AccountRole.READONLY },
			{ address: transmitter.address, role: AccountRole.WRITABLE_SIGNER, signer: transmitter },
			{ address: forwarderAuthority.address, role: AccountRole.READONLY },
			{ address: OPAL_PROGRAM_ADDRESS, role: AccountRole.READONLY },
			{ address: SYSTEM_PROGRAM, role: AccountRole.READONLY },
			...otherReceiverAccounts.map((account) => ({
				address: account.address,
				role: account.writable ? AccountRole.WRITABLE : AccountRole.READONLY,
			})),
		],
		data: Buffer.concat([sha256('global:report').subarray(0, 8), encodeBytes(data)]),
	}
}

/**
 * Runs the Attempt run for the AttemptRequested event in the transaction
 * `signature`, and sends whatever report it decides through the mock forwarder.
 */
export const runInBun = async (run: BunRun, signature: Signature) => {
	const { solana, config, logs } = run
	const log = (message: string) => {
		logs.push(message)
	}
	const means: AttemptRunMeans = {
		readQuestion: async (question) =>
			getQuestionView((await fetchQuestion(solana.rpc, question, { commitment: 'confirmed' })).data),
		now: () => new Date(),
		fetchBytes,
		askPanel: (request) => askParallel(run, request),
		log,
	}
	const request = await readAttemptRequest(solana, signature)
	const report = await runAttempt(means, config.arweaveGateways, request)
	if (report !== undefined) {
		const instruction = await getForwarderReportInstruction(run, request.question, report)
		log(`Report written in transaction ${await solana.sendTransaction(run.transmitter, [instruction])}`)
	}
}
