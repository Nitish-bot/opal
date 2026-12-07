import { after, before, test } from 'node:test'
import assert from 'node:assert'
import { some } from '@solana/kit'
import { fetchSysvarClock } from '@solana/sysvars'
import devnetConfig from '../config.devnet.json'
import {
	describeWithSimulator,
	type Environment,
	SPECIFICATION,
	startEnvironment,
	storeSpecification,
} from './environment'
import { fetchQuestion, QuestionState, type SpecificationArgs } from './opal-client'
import { createQuestion, requestAttempt } from './opal'
import { simulate } from './simulate'
import { getChoiceResponse, startArweaveStub, startParallelStub } from './stubs'
import { getFreePort } from './surfpool'

const encode = (specification: unknown) => new TextEncoder().encode(JSON.stringify(specification))

type AttemptInput = {
	specification: SpecificationArgs
	outcomeCount?: number
	arweaveGateways?: Array<string>
}

describeWithSimulator("the workflow's Specification checks", () => {
	let environment: Environment
	let arweave: ReturnType<typeof startArweaveStub>
	let parallel: ReturnType<typeof startParallelStub>
	const files = new Map<string, Uint8Array>()

	before(async () => {
		environment = await startEnvironment()
		arweave = startArweaveStub(files)
		parallel = startParallelStub(getChoiceResponse('1', 0.9))
	})

	after(() => {
		environment?.surfpool.stop()
		arweave?.stop(true)
		parallel?.server.stop(true)
	})

	/**
	 * Creates a Question, requests an Attempt and runs the workflow for it.
	 * Returns the Question and the Decisions requests Parallel's stub received.
	 */
	const runAttempt = async ({
		specification,
		outcomeCount = SPECIFICATION.outcomes.length,
		arweaveGateways = [arweave.url.origin],
	}: AttemptInput) => {
		const { surfpool, solana, integrator, treasury } = environment
		const clock = await fetchSysvarClock(solana.rpc)
		const question = await createQuestion(solana, integrator, treasury, {
			specification,
			outcomeCount,
			askTime: clock.unixTimestamp,
			minimumConfidence: 67,
		})
		const signature = await requestAttempt(solana, integrator, question)
		const earlierRequestCount = parallel.requests.length
		const simulation = await simulate({
			rpcUrl: surfpool.url,
			config: { ...devnetConfig, arweaveGateways, parallelDecisionsUrl: parallel.server.url.href },
			parallelApiKey: 'test-key',
			transactionSignature: signature,
		})
		assert.equal(simulation.exitCode, 0, simulation.output)
		const { data } = await fetchQuestion(solana.rpc, question)
		return { question: data, decisionsRequests: parallel.requests.slice(earlierRequestCount) }
	}

	test('fetches the Specification from the second gateway when the first is unreachable', async () => {
		const unreachableGateway = `http://127.0.0.1:${getFreePort()}`
		const { question, decisionsRequests } = await runAttempt({
			specification: storeSpecification(files, encode(SPECIFICATION)),
			arweaveGateways: [unreachableGateway, arweave.url.origin],
		})
		assert.equal(decisionsRequests.length, 1)
		assert.equal(question.state, QuestionState.Resolved)
		assert.deepEqual(question.answer, some(1))
	})
})
