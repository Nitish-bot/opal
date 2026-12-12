import {
	bytesToBase64,
	handler,
	Runner,
	type Runtime,
	SolanaClient,
	type SolanaDecodedLog,
	SolanaTxStatus,
	solanaAddressToBytes,
} from '@chainlink/cre-sdk'
import type { Address } from '@solana/addresses'
import { getBase58Decoder } from '@solana/codecs'
import { z } from 'zod'
import { buildDecisionsRequest, callDecisions, getAnswerByte } from './decisions'
import {
	type AttemptRequested,
	decodeQuestionAccount,
	Opal,
	type Report,
} from './generated/Opal'
import { fetchSpecificationFile } from './arweave'
import { getReasonToStop, writeReport } from './opal'
import { NO_ANSWER } from './opal-client/constants'
import { checkSpecification } from './specification'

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

const base58Decoder = getBase58Decoder()

const getSolanaClient = (config: Config) =>
	new SolanaClient(SolanaClient.SUPPORTED_CHAIN_SELECTORS[config.chainSelectorName])

const getOpal = (config: Config) => new Opal(getSolanaClient(config))

const readQuestion = (runtime: Runtime<Config>, client: SolanaClient, address: Address) => {
	const reply = client
		.getAccountInfoWithOpts(runtime, {
			account: bytesToBase64(solanaAddressToBytes(address)),
			opts: { encoding: 'ENCODING_TYPE_BASE64', commitment: 'COMMITMENT_TYPE_CONFIRMED' },
		})
		.result()
	if (reply.value?.data?.body.case !== 'raw') {
		throw new Error(`Question ${address} has no account data`)
	}
	return decodeQuestionAccount(reply.value.data.body.value)
}

/** Writes the report for an Attempt request, and returns its transaction signature. */
const sendReport = (runtime: Runtime<Config>, event: AttemptRequested, report: Report) => {
	const config = runtime.config
	const reply = writeReport(runtime, getOpal(config), config, event.question, report)
	if (reply.txStatus !== SolanaTxStatus.SUCCESS) {
		throw new Error(`Writing the report failed: ${reply.errorMessage ?? reply.txStatus}`)
	}
	const signature = reply.txSignature ? base58Decoder.decode(reply.txSignature) : ''
	runtime.log(`Report written in transaction ${signature}`)
	return signature
}

/** Reports an Attempt that counts, with an Outcome index or `NO_ANSWER`. */
const reportAttemptResult = (runtime: Runtime<Config>, event: AttemptRequested, answer: number) =>
	sendReport(runtime, event, { __kind: 'AttemptResult', requestNumber: event.requestNumber, answer })

/** Reports a run that failed through Opal's or a provider's fault, which counts no Attempt. */
const reportUncountedRun = (runtime: Runtime<Config>, event: AttemptRequested) => {
	runtime.log('Reporting an uncounted run')
	return sendReport(runtime, event, { __kind: 'UncountedRun', requestNumber: event.requestNumber })
}

/**
 * Answers one Attempt request. Returns the report's transaction signature, or
 * an empty string if the run stops without reporting.
 */
const onAttemptRequested = (
	runtime: Runtime<Config>,
	{ data: event }: SolanaDecodedLog<AttemptRequested>,
) => {
	const config = runtime.config
	const client = getSolanaClient(config)
	runtime.log(`Attempt request ${event.requestNumber} for Question ${event.question}`)

	const question = readQuestion(runtime, client, event.question)
	const now = runtime.now()
	const reasonToStop = getReasonToStop(question, event, now)
	if (reasonToStop !== undefined) {
		runtime.log(`Stopping without calling Parallel or reporting: ${reasonToStop}`)
		return ''
	}
	const specificationFile = fetchSpecificationFile(runtime, config.arweaveGateways, question.specification)
	if (specificationFile.status === 'unserved') {
		return reportUncountedRun(runtime, event)
	}
	if (specificationFile.status === 'mismatched') {
		runtime.log(`The Specification fails its ${specificationFile.error}; reporting no Answer`)
		return reportAttemptResult(runtime, event, NO_ANSWER)
	}
	const specificationCheck = checkSpecification(specificationFile.file, question)
	if (!specificationCheck.success) {
		runtime.log(`The Specification fails its ${specificationCheck.error}; reporting no Answer`)
		return reportAttemptResult(runtime, event, NO_ANSWER)
	}
	const request = buildDecisionsRequest(specificationCheck.specification, question, now)
	const answer = callDecisions(runtime, config.parallelDecisionsUrl, request)
	if (answer === undefined) {
		return reportUncountedRun(runtime, event)
	}
	const answerByte = getAnswerByte(answer, question)
	runtime.log(`Reporting Answer byte ${answerByte}`)
	return reportAttemptResult(runtime, event, answerByte)
}

const initWorkflow = (config: Config) => [
	handler(getOpal(config).logTriggerAttemptRequestedLog('opal-attempt-requested'), onAttemptRequested),
]

export async function main() {
	const runner = await Runner.newRunner<Config>({ configSchema })
	await runner.run(initWorkflow)
}
