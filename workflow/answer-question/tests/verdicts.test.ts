// What a run reports for each kind of reply from Parallel, and the runs that
// stop before calling Parallel.
import { after, before, test } from 'node:test'
import assert from 'node:assert'
import {
	type Address,
	generateKeyPairSigner,
	type KeyPairSigner,
	none,
	type Signature,
	some,
} from '@solana/kit'
import { fetchSysvarClock } from '@solana/sysvars'
import devnetConfig from '../config.devnet.json'
import { describeWithSimulator, startEnvironment, storeSpecification } from './environment'
import {
	DEFAULT_ATTEMPT_INTERVAL,
	fetchQuestion,
	getVetoInstruction,
	QuestionState,
	REQUEST_LIFETIME,
	Route,
	type SpecificationArgs,
} from '../opal-client'
import { createQuestion, requestAttempts, type RouteInput, type Solana } from '../devnet/opal'
import { simulate } from './simulate'
import {
	ERROR_RESPONSE,
	getChoiceResponse,
	type ParallelStubOptions,
	REFUSAL_RESPONSE,
	startArweaveStub,
	startParallelStub,
} from './stubs'
import { setClock, type Surfpool } from './surfpool'

const SPECIFICATION_FILE = new TextEncoder().encode(
	JSON.stringify({
		version: 1,
		title: 'Will it rain in London on 1 January 2027?',
		outcomes: [{ name: 'Yes' }, { name: 'No' }],
		rules: 'Yes if the Met Office records any rainfall at Heathrow that day.',
	}),
)

// Not Opal's default, so the run must read it from the Question's Panel configuration.
const MINIMUM_CONFIDENCE = 57

const REVIEW_WINDOW_SECONDS = 3600n

// Either side of the workflow's timeout for the Decisions call.
const SLOW_REPLY_MILLISECONDS = 20_000
const LATE_REPLY_MILLISECONDS = 27_000

// Long enough to create a Question and request an Attempt before its Deadline.
const DEADLINE_AFTER_NOW_SECONDS = 10n

const MILLISECONDS_PER_SECOND = 1000

describeWithSimulator("the answer-question workflow's verdicts and run guards", () => {
	let surfpool: Surfpool
	let solana: Solana
	let integrator: KeyPairSigner
	let treasury: Address
	let arweave: ReturnType<typeof startArweaveStub>
	let specification: SpecificationArgs

	before(async () => {
		({ surfpool, solana, integrator, treasury } = await startEnvironment())
		const files = new Map<string, Uint8Array>()
		specification = storeSpecification(files, SPECIFICATION_FILE)
		arweave = startArweaveStub(files)
	})

	after(() => {
		arweave?.stop(true)
		surfpool?.stop()
	})

	/**
	 * Creates a Yes/No Question asked now, on the Independent panel unless
	 * `routeInput` names the Reviewed panel, and requests its first Attempt.
	 */
	const createAndRequest = async ({
		deadline,
		routeInput = { route: Route.IndependentPanel },
	}: { deadline?: bigint; routeInput?: RouteInput } = {}) => {
		const { unixTimestamp } = await fetchSysvarClock(solana.rpc)
		const question = await createQuestion(solana, integrator, treasury, {
			specification,
			outcomeCount: 2,
			askTime: unixTimestamp,
			deadline,
			panelConfig: { attemptInterval: DEFAULT_ATTEMPT_INTERVAL, minimumConfidence: MINIMUM_CONFIDENCE },
			...routeInput,
		})
		return { question, signature: await requestAttempts(solana, integrator, [question]) }
	}

	/** Runs the workflow on the request in `signature`, with Parallel's stand-in replying as given. */
	const runWorkflow = async (signature: Signature, response: unknown, options?: ParallelStubOptions) => {
		const parallel = startParallelStub(response, options)
		try {
			const simulation = await simulate({
				rpcUrl: surfpool.url,
				config: {
					...devnetConfig,
					arweaveGateways: [arweave.url.origin],
					parallelDecisionsUrl: parallel.server.url.href,
				},
				parallelApiKey: `test-key-${crypto.randomUUID()}`,
				transactionSignature: signature,
			})
			assert.equal(simulation.exitCode, 0, simulation.output)
			return parallel.requests
		} finally {
			parallel.server.stop(true)
		}
	}

	/** The Question's account and the transactions that touched it. */
	const getQuestionAndHistory = async (question: Address) => ({
		account: (await fetchQuestion(solana.rpc, question)).data,
		signatures: (await solana.rpc.getSignaturesForAddress(question).send()).map(({ signature }) => signature),
	})

	/** Checks that a run for the request in `signature` neither calls Parallel nor writes a report. */
	const assertRunStops = async (question: Address, signature: Signature) => {
		const beforeRun = await getQuestionAndHistory(question)
		const requests = await runWorkflow(signature, getChoiceResponse('1', 0.9))
		assert.equal(requests.length, 0)
		assert.deepEqual(await getQuestionAndHistory(question), beforeRun)
	}

	/** Checks that the run counted an Attempt with no Answer. */
	const assertNoAnswer = async (question: Address) => {
		const { data } = await fetchQuestion(solana.rpc, question)
		assert.equal(data.countedAttempts, 1)
		assert.equal(data.state, QuestionState.Pending)
		assert.deepEqual(data.answer, none())
	}

	test('reports no Answer when Parallel says it is too early', async () => {
		const { question, signature } = await createAndRequest()
		await runWorkflow(signature, getChoiceResponse('unknown', 0.9))
		await assertNoAnswer(question)
		// The report closed the request, so a second delivery of its event stops.
		await assertRunStops(question, signature)
	})

	test('reports no Answer when Parallel refuses', async () => {
		const { question, signature } = await createAndRequest()
		await runWorkflow(signature, REFUSAL_RESPONSE)
		await assertNoAnswer(question)
	})

	test('reports no Answer when Parallel replies with an error status', async () => {
		const { question, signature } = await createAndRequest()
		await runWorkflow(signature, ERROR_RESPONSE, { status: 500 })
		await assertNoAnswer(question)
	})

	test('reports no Answer when Parallel replies with an unexpected body', async () => {
		const { question, signature } = await createAndRequest()
		await runWorkflow(signature, { ...getChoiceResponse('1', 0.9), answers: {} })
		await assertNoAnswer(question)
	})

	// Number() would read "1.0" as Outcome 1, but only "0" and "1" are criteria.
	test("reports no Answer when Parallel picks a key that isn't a criterion", async () => {
		const { question, signature } = await createAndRequest()
		await runWorkflow(signature, getChoiceResponse('1.0', 0.9))
		await assertNoAnswer(question)
	})

	test('reports no Answer when Parallel replies after the timeout', async () => {
		const { question, signature } = await createAndRequest()
		await runWorkflow(signature, getChoiceResponse('1', 0.9), { delayMilliseconds: LATE_REPLY_MILLISECONDS })
		await assertNoAnswer(question)
	})

	test('answers when Parallel replies slowly but within the timeout', async () => {
		const { question, signature } = await createAndRequest()
		await runWorkflow(signature, getChoiceResponse('1', 0.9), { delayMilliseconds: SLOW_REPLY_MILLISECONDS })
		const { data } = await fetchQuestion(solana.rpc, question)
		assert.deepEqual(data.answer, some(1))
	})

	test('reports no Answer for a pick below the minimum confidence', async () => {
		const { question, signature } = await createAndRequest()
		await runWorkflow(signature, getChoiceResponse('1', 0.56))
		await assertNoAnswer(question)
	})

	// 0.57 * 100 is 56.99999999999999, so comparing percentages would refuse it.
	test('answers with a pick exactly at the minimum confidence', async () => {
		const { question, signature } = await createAndRequest()
		await runWorkflow(signature, getChoiceResponse('1', 0.57))
		const { data } = await fetchQuestion(solana.rpc, question)
		assert.equal(data.state, QuestionState.Resolved)
		assert.deepEqual(data.answer, some(1))
	})

	// Opal refuses a request at or after the Deadline, so the test requests an
	// Attempt just before it and waits for it to pass. The run checks the
	// Deadline against DON time, which in the simulator is wall time. Surfpool's
	// clock follows wall time until a test moves it forward, and can't be moved
	// back, so this test runs before the one that renews a request.
	test('stops without calling Parallel or reporting once the Deadline has passed', async () => {
		const { unixTimestamp } = await fetchSysvarClock(solana.rpc)
		const deadline = unixTimestamp + DEADLINE_AFTER_NOW_SECONDS
		const { question, signature } = await createAndRequest({ deadline })
		await Bun.sleep(new Date(Number(deadline) * MILLISECONDS_PER_SECOND))
		await assertRunStops(question, signature)
	})

	test("stops without calling Parallel or reporting once the Question isn't Pending", async () => {
		const reviewer = await generateKeyPairSigner()
		const { question, signature } = await createAndRequest({
			routeInput: {
				route: Route.ReviewedPanel,
				reviewConfig: { reviewer: reviewer.address, reviewerCanOverrule: false, reviewWindow: REVIEW_WINDOW_SECONDS },
			},
		})
		// A Veto also closes the open request, as every way out of Pending does,
		// so the request check would stop this run too.
		await solana.sendTransaction(integrator, [getVetoInstruction({ reviewer, question })])
		await assertRunStops(question, signature)
	})

	test('stops without calling Parallel or reporting for a renewed request', async () => {
		const { question, signature } = await createAndRequest()
		const { unixTimestamp } = await fetchSysvarClock(solana.rpc)
		await setClock(surfpool, unixTimestamp + REQUEST_LIFETIME)
		await requestAttempts(solana, integrator, [question])
		await assertRunStops(question, signature)
	})
})
