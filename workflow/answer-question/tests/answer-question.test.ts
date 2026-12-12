import { after, before, test } from 'node:test'
import assert from 'node:assert'
import { getBase58Encoder, isSome, type Signature, some } from '@solana/kit'
import {
	answer,
	Decider,
	fetchQuestion,
	getOnReportInstructionDataDecoder,
	getReportDecoder,
	OPAL_PROGRAM_ADDRESS,
	QuestionState,
	RENEWAL_DELAY,
	type RouteConfigArgs,
} from '../opal-client'
import { encodeWorkflowName, SIMULATOR_WORKFLOW_OWNER, type Solana } from '../devnet/opal'
import { getWorkflowName } from '../devnet/simulator'
import { TARGET } from './environment'
import { setClock } from './surfpool'
import {
	type DecisionsRequestBody,
	describeWithSimulator,
	getAttempts,
	getReviewedPanel,
	REVIEW_WINDOW_SECONDS,
	SPECIFICATION,
	startWorkflow,
	type Workflow,
} from './workflow'

// Report metadata: workflow CID (32 bytes), workflow name (10), owner (20), report ID (2).
const METADATA_NAME = { start: 32, end: 42 }
const METADATA_OWNER = { start: 42, end: 62 }

/**
 * What a Panel Answer leaves on each Route with a Panel Step: the Question's
 * state, and how long after posting the Answer becomes final.
 */
const ROUTES = [
	{
		name: 'the Independent panel',
		getRouteConfig: (): RouteConfigArgs => ({ __kind: 'IndependentPanel', panel: null }),
		state: QuestionState.Resolved,
		secondsUntilFinal: 0n,
	},
	{
		name: 'the Reviewed panel',
		getRouteConfig: getReviewedPanel,
		state: QuestionState.Answered,
		secondsUntilFinal: REVIEW_WINDOW_SECONDS,
	},
]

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
		workflow = await startWorkflow()
	})

	after(() => workflow?.stop())

	for (const { name, getRouteConfig, state, secondsUntilFinal } of ROUTES) {
		test(`answers a Question on ${name} with the Outcome Parallel picked, for the request that started the run`, async () => {
			const { surfpool, solana, integrator, parallelApiKey } = workflow
			const question = await workflow.ask({ route: getRouteConfig(integrator.address) })
			// The first request goes unanswered and is renewed, so the run answers request 2.
			await workflow.requestAttempt(question)
			const { requestedAt } = getAttempts((await fetchQuestion(solana.rpc, question)).data)
			assert.ok(isSome(requestedAt))
			await setClock(surfpool, requestedAt.value + RENEWAL_DELAY)

			const { question: data, parallelRequests } = await workflow.run(await workflow.requestAttempt(question))
			assert.equal(getAttempts(data).requestNumber, 2)
			assert.equal(getAttempts(data).counted, 1)
			assert.equal(data.state, state)
			assert.deepEqual(data.answer, some(answer('Outcome', [1])))
			assert.deepEqual(data.decidedBy, some(Decider.Panel))
			assert.ok(isSome(data.postedAt))
			assert.deepEqual(data.finalAt, some(data.postedAt.value + secondsUntilFinal))

			assert.equal(parallelRequests.length, 1)
			const [decisionsRequest] = parallelRequests
			const body = JSON.parse(decisionsRequest.body) as DecisionsRequestBody
			// Parallel searches from the start of the question, so it opens with the Title, then the rules.
			const { instructions, criteria } = body.questions.outcome
			assert.ok(instructions.startsWith(`${SPECIFICATION.title}\n\n${SPECIFICATION.rules}\n\n`), instructions)
			const { unknown: unknownCriterion, ...outcomeCriteria } = criteria
			assert.deepEqual(outcomeCriteria, { 0: 'Alice', 1: 'Bob', 2: 'Carol', 3: 'Other: Any candidate not listed above' })
			assert.equal(typeof unknownCriterion, 'string')
			assert.deepEqual(Object.keys(body.state).sort(), ['ask_time', 'today'])

			// The API key goes only in the x-api-key header.
			// Compared without printing either value, so a failure can't show a real key.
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
			assert.deepEqual(getReportDecoder().decode(report), { __kind: 'AttemptResult', requestNumber: 2, answer: 1 })
		})
	}
})
