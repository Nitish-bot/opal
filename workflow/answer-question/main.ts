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
import {
	buildDecisionsRequest,
	callDecisions,
	encodeDecisionsRequest,
	getAnswerByte,
	MAX_DECISIONS_REQUEST_LENGTH,
} from './decisions'
import {
	type AttemptRequested,
	decodeQuestionAccount,
	Opal,
} from './generated/Opal'
import { fetchSpecificationFile } from './arweave'
import { getReasonToStop, NO_ANSWER, writeReport } from './opal'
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

/** Writes the report answering an Attempt request, and returns its transaction signature. */
const reportAnswer = (runtime: Runtime<Config>, event: AttemptRequested, answerByte: number) => {
	const config = runtime.config
	const reply = writeReport(runtime, getOpal(config), config, event, answerByte)
	if (reply.txStatus !== SolanaTxStatus.SUCCESS) {
		throw new Error(`Writing the report failed: ${reply.errorMessage ?? reply.txStatus}`)
	}
	const signature = reply.txSignature ? base58Decoder.decode(reply.txSignature) : ''
	runtime.log(`Report written in transaction ${signature}`)
	return signature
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
	if (!specificationFile.found) {
		runtime.log(`The Specification fails its ${specificationFile.error}; reporting no Answer`)
		return reportAnswer(runtime, event, NO_ANSWER)
	}
	const specificationCheck = checkSpecification(specificationFile.file, question)
	if (!specificationCheck.success) {
		runtime.log(`The Specification fails its ${specificationCheck.error}; reporting no Answer`)
		return reportAnswer(runtime, event, NO_ANSWER)
	}
	const request = buildDecisionsRequest(specificationCheck.specification, question, now)
	const requestLength = encodeDecisionsRequest(request).length
	if (requestLength > MAX_DECISIONS_REQUEST_LENGTH) {
		runtime.log(
			`The Decisions request is ${requestLength} bytes, over ${MAX_DECISIONS_REQUEST_LENGTH}; reporting no Answer`,
		)
		return reportAnswer(runtime, event, NO_ANSWER)
	}
	const answer = callDecisions(runtime, config.parallelDecisionsUrl, request)
	const answerByte = getAnswerByte(answer, question)
	runtime.log(`Reporting Answer byte ${answerByte}`)
	return reportAnswer(runtime, event, answerByte)
}

const initWorkflow = (config: Config) => [
	handler(getOpal(config).logTriggerAttemptRequestedLog('opal-attempt-requested'), onAttemptRequested),
]

export async function main() {
	const runner = await Runner.newRunner<Config>({ configSchema })
	await runner.run(initWorkflow)
}
