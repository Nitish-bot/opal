// What a run reports for each kind of reply from Parallel, and the runs that
// stop before calling Parallel.
import { after, before, test } from 'node:test'
import assert from 'node:assert'
import {
	type Address,
	type KeyPairSigner,
	none,
	type Signature,
	some,
} from '@solana/kit'
import { fetchSysvarClock } from '@solana/sysvars'
import devnetConfig from '../config.devnet.json'
import { describeWithSimulator, startEnvironment, storeSpecification } from './environment'
import { fetchQuestion, QuestionState, type SpecificationArgs } from './opal-client'
import {
	createQuestion,
	type QuestionInput,
	requestAttempt,
	type Solana,
} from './opal'
import { simulate } from './simulate'
import {
	ERROR_RESPONSE,
	getChoiceResponse,
	type ParallelStubOptions,
	REFUSAL_RESPONSE,
	startArweaveStub,
	startParallelStub,
} from './stubs'
import type { Surfpool } from './surfpool'

const SPECIFICATION_FILE = new TextEncoder().encode(
	JSON.stringify({
		version: 1,
		title: 'Will it rain in London on 1 January 2027?',
		outcomes: [{ name: 'Yes' }, { name: 'No' }],
		rules: 'Yes if the Met Office records any rainfall at Heathrow that day.',
	}),
)

const MINIMUM_CONFIDENCE = 57

// Longer than the workflow's 10-second timeout for the Decisions call.
const LATE_REPLY_MILLISECONDS = 12_000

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

	/** Creates a Yes/No Question asked now and requests its first Attempt. */
	const createAndRequest = async (settings: Partial<QuestionInput> = {}) => {
		const { unixTimestamp } = await fetchSysvarClock(solana.rpc)
		const question = await createQuestion(solana, integrator, treasury, {
			specification,
			outcomeCount: 2,
			askTime: unixTimestamp,
			minimumConfidence: MINIMUM_CONFIDENCE,
			...settings,
		})
		return { question, signature: await requestAttempt(solana, integrator, question) }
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

	/** Checks that the run counted an Attempt with no Answer. */
	const assertNoAnswer = async (question: Address) => {
		const { data } = await fetchQuestion(solana.rpc, question)
		assert.equal(data.countedAttempts, 1)
		assert.equal(data.state, QuestionState.Pending)
		assert.deepEqual(data.answer, none())
	}

	test('reports no Answer when Parallel says it is too early', async () => {
		const { question, signature } = await createAndRequest()
		await runWorkflow(signature, getChoiceResponse('too_early', 0.9))
		await assertNoAnswer(question)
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

	test('reports no Answer when Parallel replies after the timeout', async () => {
		const { question, signature } = await createAndRequest()
		await runWorkflow(signature, getChoiceResponse('1', 0.9), { delayMilliseconds: LATE_REPLY_MILLISECONDS })
		await assertNoAnswer(question)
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
})
