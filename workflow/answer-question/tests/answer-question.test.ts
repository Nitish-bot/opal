import { after, before, describe, test } from 'node:test'
import assert from 'node:assert'
import {
	createKeyPairSignerFromBytes,
	getBase58Encoder,
	type KeyPairSigner,
	isSome,
	type Signature,
	some,
} from '@solana/kit'
import { fetchSysvarClock } from '@solana/sysvars'
import devnetConfig from '../config.devnet.json'
import {
	Decider,
	fetchQuestion,
	getOnReportInstructionDataDecoder,
	OPAL_PROGRAM_ADDRESS,
	QuestionState,
	REQUEST_LIFETIME,
} from './opal-client'
import {
	connectToSolana,
	createQuestion,
	encodeWorkflowName,
	initializeConfig,
	requestAttempt,
	SIMULATOR_WORKFLOW_OWNER,
	type Solana,
} from './opal'
import { getMissingPrerequisites, getWorkflowName, simulate } from './simulate'
import { getChoiceResponse, startArweaveStub, startParallelStub } from './stubs'
import { deployOpal, setClock, startSurfpool, type Surfpool } from './surfpool'

const missingPrerequisites = getMissingPrerequisites()
if (missingPrerequisites.length > 0) {
	console.warn(`Skipping the workflow tests: ${missingPrerequisites.join('; ')}`)
}
// Bun's node:test ignores a describe's skip option, so skip with describe.skip.
const describeWithSimulator = missingPrerequisites.length > 0 ? describe.skip : describe

const SPECIFICATION = {
	version: 1,
	title: 'Who wins the 2028 US presidential election?',
	outcomes: [
		{ name: 'Alice' },
		{ name: 'Bob' },
		{ name: 'Carol' },
		{ name: 'Other', description: 'Any candidate not listed above' },
	],
	rules: 'The winner is the candidate certified by Congress.',
}

const ARWEAVE_TRANSACTION_ID_LENGTH = 32

// Report metadata: workflow CID (32 bytes), workflow name (10), owner (20), report ID (2).
const METADATA_NAME = { start: 32, end: 42 }
const METADATA_OWNER = { start: 42, end: 62 }

type DecisionsRequestBody = {
	state: { specification: unknown }
	questions: { outcome: { type: string; criteria: Record<string, string> } }
	advanced_settings: { include_excerpts: boolean }
}

/** The `on_report` instruction the forwarder sent Opal in a transaction. */
const getOnReport = async (solana: Solana, signature: Signature) => {
	const transaction = await solana.rpc
		.getTransaction(signature, { encoding: 'json', maxSupportedTransactionVersion: 0 })
		.send()
	assert.ok(transaction?.meta?.innerInstructions, `${signature} has no inner instructions`)
	const opalIndex = transaction.transaction.message.accountKeys.indexOf(OPAL_PROGRAM_ADDRESS)
	const onReport = transaction.meta.innerInstructions
		.flatMap(({ instructions }) => instructions)
		.find(({ programIdIndex }) => programIdIndex === opalIndex)
	assert.ok(onReport, `${signature} didn't call Opal`)
	return getOnReportInstructionDataDecoder().decode(getBase58Encoder().encode(onReport.data))
}

describeWithSimulator('the answer-question workflow in CRE simulator', () => {
	let surfpool: Surfpool
	let solana: Solana
	let integrator: KeyPairSigner
	let treasury: Awaited<ReturnType<typeof initializeConfig>>

	before(async () => {
		surfpool = await startSurfpool()
		solana = connectToSolana(surfpool.url, surfpool.webSocketUrl)
		const admin = await solana.createFundedSigner()
		await deployOpal(surfpool, OPAL_PROGRAM_ADDRESS, admin.address)
		treasury = await initializeConfig(solana, admin, await getWorkflowName())
		integrator = await solana.createFundedSigner()
		// The simulator sends the report from this wallet.
		const transmitter = await createKeyPairSignerFromBytes(
			getBase58Encoder().encode(process.env.CRE_SOLANA_PRIVATE_KEY ?? ''),
		)
		await solana.fund(transmitter.address)
	})

	after(() => surfpool?.stop())

	test('answers a Question with the Outcome Parallel picked, for the request that started the run', async () => {
		const specification = new TextEncoder().encode(JSON.stringify(SPECIFICATION))
		const arweaveTransactionId = crypto.getRandomValues(new Uint8Array(ARWEAVE_TRANSACTION_ID_LENGTH))
		const arweave = startArweaveStub(
			new Map([[Buffer.from(arweaveTransactionId).toString('base64url'), specification]]),
		)
		const parallel = startParallelStub(getChoiceResponse('1', 0.9))
		const parallelApiKey = `test-key-${crypto.randomUUID()}`

		const clock = await fetchSysvarClock(solana.rpc)
		const question = await createQuestion(solana, integrator, treasury, {
			specification,
			arweaveTransactionId,
			outcomeCount: SPECIFICATION.outcomes.length,
			askTime: clock.unixTimestamp,
			minimumConfidence: 67,
		})
		// The first request goes unanswered and is renewed, so the run answers request 2.
		await requestAttempt(solana, integrator, question)
		const { data: requested } = await fetchQuestion(solana.rpc, question)
		assert.ok(isSome(requested.requestedAt))
		await setClock(surfpool, requested.requestedAt.value + REQUEST_LIFETIME)
		const signature = await requestAttempt(solana, integrator, question)

		const simulation = await simulate({
			rpcUrl: surfpool.url,
			config: {
				...devnetConfig,
				arweaveGateway: arweave.url.origin,
				parallelDecisionsUrl: parallel.server.url.href,
			},
			parallelApiKey,
			transactionSignature: signature,
		})
		arweave.stop(true)
		parallel.server.stop(true)
		assert.equal(simulation.exitCode, 0, simulation.output)

		const { data } = await fetchQuestion(solana.rpc, question)
		assert.equal(data.requestNumber, 2)
		assert.equal(data.countedAttempts, 1)
		assert.equal(data.state, QuestionState.Resolved)
		assert.deepEqual(data.answer, some({ __kind: 'Outcome', fields: [1] }))
		assert.deepEqual(data.decidedBy, some(Decider.Panel))

		assert.equal(parallel.requests.length, 1)
		const [decisionsRequest] = parallel.requests
		const body = JSON.parse(decisionsRequest.body) as DecisionsRequestBody
		const { too_early: tooEarlyCriterion, ...outcomeCriteria } = body.questions.outcome.criteria
		assert.equal(body.questions.outcome.type, 'choice')
		assert.deepEqual(outcomeCriteria, { 0: 'Alice', 1: 'Bob', 2: 'Carol', 3: 'Other' })
		assert.equal(typeof tooEarlyCriterion, 'string')
		assert.deepEqual(body.state.specification, SPECIFICATION)
		assert.equal(body.advanced_settings.include_excerpts, false)

		// The API key goes only in the x-api-key header.
		assert.equal(decisionsRequest.headers.get('x-api-key'), parallelApiKey)
		assert.ok(!decisionsRequest.url.includes(parallelApiKey))
		assert.ok(!decisionsRequest.body.includes(parallelApiKey))
		for (const [name, value] of decisionsRequest.headers) {
			assert.ok(name === 'x-api-key' || !value.includes(parallelApiKey), `the ${name} header holds the API key`)
		}

		// The newest transaction touching the Question is the simulator's report.
		const [reportTransaction] = await solana.rpc.getSignaturesForAddress(question, { limit: 1 }).send()
		const { metadata, report } = await getOnReport(solana, reportTransaction.signature)
		console.log(`Report metadata: ${Buffer.from(metadata).toString('hex')}`)
		assert.deepEqual(metadata.slice(METADATA_NAME.start, METADATA_NAME.end), encodeWorkflowName(await getWorkflowName()))
		assert.deepEqual(metadata.slice(METADATA_OWNER.start, METADATA_OWNER.end), SIMULATOR_WORKFLOW_OWNER)
		assert.deepEqual(report, new Uint8Array([2, 0, 0, 0, 1]))
	})
})
