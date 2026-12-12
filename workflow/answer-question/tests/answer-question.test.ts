// What CRE does for the workflow, in its simulator: the nodes agreeing on
// the bytes they fetch, the secret header template, the timeout of the
// Decisions call, and the report through the forwarder, of either kind. The
// Attempt run's own decisions are tested hosted in Bun.
import { after, before, test } from 'node:test'
import assert from 'node:assert'
import { getBase58Encoder, type Signature, some } from '@solana/kit'
import { answer, getOnReportInstructionDataDecoder, getReportDecoder, OPAL_PROGRAM_ADDRESS } from '../opal-client'
import { encodeWorkflowName, SIMULATOR_WORKFLOW_OWNER, type Solana } from '../devnet/opal'
import { getWorkflowName } from '../devnet/simulator'
import { TARGET } from './environment'
import {
	assertUncountedRun,
	describeWithSimulator,
	encodeSpecification,
	getChoiceResponse,
	SPECIFICATION,
	startWorkflow,
	type Workflow,
} from './workflow'

// Report metadata: workflow CID (32 bytes), workflow name (10), owner (20), report ID (2).
const METADATA_NAME = { start: 32, end: 42 }
const METADATA_OWNER = { start: 42, end: 62 }

// Either side of the workflow's timeout for the Decisions call.
const SLOW_REPLY_MILLISECONDS = 20_000
const LATE_REPLY_MILLISECONDS = 27_000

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
	let workflow: Workflow

	before(async () => {
		workflow = await startWorkflow('simulator')
	})

	after(() => workflow?.stop())

	test('answers with the Outcome Parallel picked, sending the API key only in its header and reporting through the forwarder', async () => {
		const { solana, parallelApiKey } = workflow
		const question = await workflow.ask()
		const { question: data, parallelRequests } = await workflow.run(await workflow.requestAttempt(question))
		assert.deepEqual(data.answer, some(answer('Outcome', [1])))

		// The API key goes only in the x-api-key header.
		// Compared without printing either value, so a failure can't show a real key.
		assert.equal(parallelRequests.length, 1)
		const [decisionsRequest] = parallelRequests
		assert.ok(decisionsRequest.headers.get('x-api-key') === parallelApiKey, "the x-api-key header isn't the tests' key")
		assert.ok(!decisionsRequest.url.includes(parallelApiKey))
		assert.ok(!decisionsRequest.body.includes(parallelApiKey))
		for (const [name, value] of decisionsRequest.headers) {
			assert.ok(name === 'x-api-key' || !value.includes(parallelApiKey), `the ${name} header holds the API key`)
		}

		// The newest transaction touching the Question is the simulator's report.
		const [reportTransaction] = await solana.rpc.getSignaturesForAddress(question, { limit: 1 }).send()
		const { metadata, report } = await getOnReport(solana, reportTransaction.signature)
		assert.deepEqual(metadata.slice(METADATA_NAME.start, METADATA_NAME.end), encodeWorkflowName(await getWorkflowName(TARGET)))
		assert.deepEqual(metadata.slice(METADATA_OWNER.start, METADATA_OWNER.end), SIMULATOR_WORKFLOW_OWNER)
		assert.deepEqual(getReportDecoder().decode(report), { __kind: 'AttemptResult', requestNumber: 1, answer: 1 })
	})

	test('fetches the Specification from the next gateway when one is unreachable or serves other bytes', async () => {
		const request = await workflow.requestAttempt(await workflow.ask())
		const { question } = await workflow.run(request, {
			gateways: ['unreachable', { file: encodeSpecification({ ...SPECIFICATION, title: 'Other' }) }, 'stored'],
		})
		assert.deepEqual(question.answer, some(answer('Outcome', [1])))
	})

	test('answers when Parallel replies slowly but within the timeout', async () => {
		const { question } = await workflow.run(await workflow.requestAttempt(await workflow.ask()), {
			parallel: { body: getChoiceResponse('1', 0.9), delayMilliseconds: SLOW_REPLY_MILLISECONDS },
		})
		assert.deepEqual(question.answer, some(answer('Outcome', [1])))
	})

	test('reports an Uncounted run when Parallel replies after the timeout', async () => {
		const run = await workflow.run(await workflow.requestAttempt(await workflow.ask()), {
			parallel: { body: getChoiceResponse('1', 0.9), delayMilliseconds: LATE_REPLY_MILLISECONDS },
		})
		assertUncountedRun(run)
	})

	test("reports an Uncounted run when Parallel can't be reached", async () => {
		assertUncountedRun(await workflow.run(await workflow.requestAttempt(await workflow.ask()), { parallel: 'unreachable' }))
	})
})
