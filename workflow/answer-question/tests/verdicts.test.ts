// What a run reports for each kind of reply from Parallel, or for none, and
// the runs that stop before calling Parallel.
import { after, before, test } from 'node:test'
import assert from 'node:assert'
import { type Address, generateKeyPairSigner, none, some } from '@solana/kit'
import { fetchSysvarClock } from '@solana/sysvars'
import {
	answer,
	DEFAULT_ATTEMPT_INTERVAL,
	fetchQuestion,
	getVetoInstruction,
	type Question,
	QuestionState,
	RENEWAL_DELAY,
	type SpecificationArgs,
} from '../opal-client'
import { setClock } from './surfpool'
import {
	type AttemptRequest,
	assertUncountedRun,
	describeWithSimulator,
	encodeSpecification,
	ERROR_RESPONSE,
	getAttempts,
	getChoiceResponse,
	getReviewedPanel,
	REFUSAL_RESPONSE,
	startWorkflow,
	type Workflow,
} from './workflow'

const SPECIFICATION = {
	version: 1,
	title: 'Will it rain in London on 1 January 2027?',
	outcomes: [{ name: 'Yes' }, { name: 'No' }],
	rules: 'Yes if the Met Office records any rainfall at Heathrow that day.',
}

// Not Opal's default, so the run must read it from the Question's Panel configuration.
const MINIMUM_CONFIDENCE = 57

// Either side of the workflow's timeout for the Decisions call.
const SLOW_REPLY_MILLISECONDS = 20_000
const LATE_REPLY_MILLISECONDS = 27_000

// Long enough to create a Question and request an Attempt before its Deadline.
const DEADLINE_AFTER_NOW_SECONDS = 10n

const MILLISECONDS_PER_SECOND = 1000

describeWithSimulator("the answer-question workflow's verdicts and run guards", () => {
	let workflow: Workflow
	let specification: SpecificationArgs

	before(async () => {
		workflow = await startWorkflow()
		specification = workflow.storeSpecification(encodeSpecification(SPECIFICATION))
	})

	after(() => workflow?.stop())

	/**
	 * Creates a Yes/No Question asked now on the Reviewed panel, whose Panel
	 * and Review Steps cover the most configuration, and requests its first
	 * Attempt. The Integrator is the Reviewer unless `reviewer` is given.
	 */
	const askAndRequest = async ({
		deadline,
		reviewer = workflow.integrator.address,
	}: { deadline?: bigint; reviewer?: Address } = {}) => {
		const question = await workflow.ask({
			specification,
			outcomeCount: SPECIFICATION.outcomes.length,
			deadline,
			route: {
				...getReviewedPanel(reviewer),
				panel: { attemptInterval: DEFAULT_ATTEMPT_INTERVAL, minimumConfidence: MINIMUM_CONFIDENCE },
			},
		})
		return workflow.requestAttempt(question)
	}

	/** The Question's account and the transactions that touched it. */
	const getQuestionAndHistory = async (question: Address) => ({
		account: (await fetchQuestion(workflow.solana.rpc, question)).data,
		signatures: (await workflow.solana.rpc.getSignaturesForAddress(question).send()).map(({ signature }) => signature),
	})

	/** Checks that a run for the request neither calls Parallel nor writes a report. */
	const assertRunStops = async (request: AttemptRequest) => {
		const beforeRun = await getQuestionAndHistory(request.question)
		const { parallelRequests } = await workflow.run(request)
		assert.equal(parallelRequests.length, 0)
		assert.deepEqual(await getQuestionAndHistory(request.question), beforeRun)
	}

	/** Checks that the run counted an Attempt with no Answer. */
	const assertNoAnswer = (question: Question) => {
		assert.equal(getAttempts(question).counted, 1)
		assert.equal(question.state, QuestionState.Pending)
		assert.deepEqual(question.answer, none())
	}

	test('reports no Answer when Parallel says it is too early', async () => {
		const request = await askAndRequest()
		const { question } = await workflow.run(request, { parallel: { body: getChoiceResponse('unknown', 0.9) } })
		assertNoAnswer(question)
		// The report closed the request, so a second delivery of its event stops.
		await assertRunStops(request)
	})

	test('reports no Answer when Parallel refuses', async () => {
		const { question } = await workflow.run(await askAndRequest(), { parallel: { body: REFUSAL_RESPONSE } })
		assertNoAnswer(question)
	})

	test('reports an uncounted run when Parallel replies with an error status', async () => {
		assertUncountedRun(await workflow.run(await askAndRequest(), { parallel: { body: ERROR_RESPONSE, status: 500 } }))
	})

	test('reports an uncounted run when Parallel replies with an unexpected body', async () => {
		const run = await workflow.run(await askAndRequest(), {
			parallel: { body: { ...getChoiceResponse('1', 0.9), answers: {} } },
		})
		assertUncountedRun(run)
	})

	test("reports an uncounted run when Parallel can't be reached", async () => {
		const request = await askAndRequest()
		assertUncountedRun(await workflow.run(request, { parallel: 'unreachable' }))
		// The report closed the request, so a new one can be made at once.
		await workflow.requestAttempt(request.question)
	})

	// Number() would read "1.0" as Outcome 1, but only "0" and "1" are criteria.
	test("reports no Answer when Parallel picks a key that isn't a criterion", async () => {
		const { question } = await workflow.run(await askAndRequest(), { parallel: { body: getChoiceResponse('1.0', 0.9) } })
		assertNoAnswer(question)
	})

	test('reports an uncounted run when Parallel replies after the timeout', async () => {
		const run = await workflow.run(await askAndRequest(), {
			parallel: { body: getChoiceResponse('1', 0.9), delayMilliseconds: LATE_REPLY_MILLISECONDS },
		})
		assertUncountedRun(run)
	})

	test('answers when Parallel replies slowly but within the timeout', async () => {
		const { question } = await workflow.run(await askAndRequest(), {
			parallel: { body: getChoiceResponse('1', 0.9), delayMilliseconds: SLOW_REPLY_MILLISECONDS },
		})
		assert.deepEqual(question.answer, some(answer('Outcome', [1])))
	})

	test('reports no Answer for a pick below the minimum confidence', async () => {
		const { question } = await workflow.run(await askAndRequest(), { parallel: { body: getChoiceResponse('1', 0.56) } })
		assertNoAnswer(question)
	})

	// 0.57 * 100 is 56.99999999999999, so comparing percentages would refuse it.
	test('answers with a pick exactly at the minimum confidence', async () => {
		const { question } = await workflow.run(await askAndRequest(), { parallel: { body: getChoiceResponse('1', 0.57) } })
		assert.equal(question.state, QuestionState.Answered)
		assert.deepEqual(question.answer, some(answer('Outcome', [1])))
	})

	// Opal refuses a request at or after the Deadline, so the test requests an
	// Attempt just before it and waits for it to pass. The run checks the
	// Deadline against DON time, which in the simulator is wall time. Surfpool's
	// clock follows wall time until a test moves it forward, and can't be moved
	// back, so this test runs before the one that renews a request.
	test('stops without calling Parallel or reporting once the Deadline has passed', async () => {
		const { unixTimestamp } = await fetchSysvarClock(workflow.solana.rpc)
		const deadline = unixTimestamp + DEADLINE_AFTER_NOW_SECONDS
		const request = await askAndRequest({ deadline })
		await Bun.sleep(new Date(Number(deadline) * MILLISECONDS_PER_SECOND))
		await assertRunStops(request)
	})

	test("stops without calling Parallel or reporting once the Question isn't Pending", async () => {
		const reviewer = await generateKeyPairSigner()
		const request = await askAndRequest({ reviewer: reviewer.address })
		// A Veto also closes the open request, as every way out of Pending does,
		// so the request check would stop this run too.
		await workflow.solana.sendTransaction(workflow.integrator, [getVetoInstruction({ reviewer, question: request.question })])
		await assertRunStops(request)
	})

	test('stops without calling Parallel or reporting for a renewed request', async () => {
		const request = await askAndRequest()
		const { unixTimestamp } = await fetchSysvarClock(workflow.solana.rpc)
		await setClock(workflow.surfpool, unixTimestamp + RENEWAL_DELAY)
		await workflow.requestAttempt(request.question)
		await assertRunStops(request)
	})
})
