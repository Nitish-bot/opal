import { after, before, test } from 'node:test'
import assert from 'node:assert'
import type { Subprocess } from 'bun'
import { type Address, some } from '@solana/kit'
import { fetchSysvarClock } from '@solana/sysvars'
import devnetConfig from '../config.devnet.json'
import {
	describeWithSimulator,
	type Environment,
	SPECIFICATION,
	startEnvironment,
	storeSpecification,
} from './environment'
import { fetchQuestion, getRequestAttemptInstruction, getVetoInstruction, Route } from '../opal-client'
import { createQuestion, requestAttempts, type RouteInput } from '../devnet/opal'
import { TARGET, writeConfig } from './simulate'
import { getChoiceResponse, startArweaveStub, startParallelStub } from './stubs'

const RUNNER_PATH = new URL('../devnet/runner.ts', import.meta.url).pathname

const REVIEW_WINDOW_SECONDS = 3600n

// The runner prints this once it is watching Opal's logs.
const READY_LINE = 'Watching Opal'

const POLL_MILLISECONDS = 1000

// A run compiles the workflow before it reports, which takes about 10 seconds.
const ANSWER_TIMEOUT_MILLISECONDS = 120_000

describeWithSimulator('the devnet runner', () => {
	let environment: Environment
	let arweave: ReturnType<typeof startArweaveStub>
	let parallel: ReturnType<typeof startParallelStub>
	let configPath: string
	let runner: Subprocess<'ignore', 'pipe', 'inherit'> | undefined
	const files = new Map<string, Uint8Array>()

	before(async () => {
		environment = await startEnvironment()
		arweave = startArweaveStub(files)
		parallel = startParallelStub(getChoiceResponse('1', 0.9))
		configPath = await writeConfig({
			...devnetConfig,
			arweaveGateways: [arweave.url.origin],
			parallelDecisionsUrl: parallel.server.url.href,
		})
	})

	after(() => {
		runner?.kill()
		environment?.surfpool.stop()
		arweave?.stop(true)
		parallel?.server.stop(true)
	})

	/** Starts the runner against the tests' Surfpool validator and waits until it is watching. */
	const startRunner = async () => {
		const { surfpool } = environment
		const runnerProcess = Bun.spawn(
			[
				'bun',
				RUNNER_PATH,
				'--rpc',
				surfpool.url,
				'--rpc-subscriptions',
				surfpool.webSocketUrl,
				'--target',
				TARGET,
				'--config',
				configPath,
			],
			{
				env: { ...Bun.env, SURFPOOL_RPC_URL: surfpool.url, PARALLEL_API_KEY: 'test-key' },
				stdin: 'ignore',
				stdout: 'pipe',
				stderr: 'inherit',
			},
		)
		const decoder = new TextDecoder()
		const reader = runnerProcess.stdout.getReader()
		let output = ''
		while (!output.includes(READY_LINE)) {
			const { done, value } = await reader.read()
			if (done) {
				throw new Error(`The runner exited before watching Opal:\n${output}`)
			}
			output += decoder.decode(value)
		}
		// Keep reading, so the runner never blocks on a full pipe.
		void (async () => {
			while (!(await reader.read()).done) {}
		})()
		return runnerProcess
	}

	const stopRunner = async () => {
		runner?.kill()
		await runner?.exited
	}

	/** Creates a Question asked now: on the Reviewed panel if it has a Reviewer, and on the Independent panel otherwise. */
	const createAskedQuestion = async (reviewer?: Address) => {
		const { solana, integrator, treasury } = environment
		const clock = await fetchSysvarClock(solana.rpc)
		const routeInput: RouteInput =
			reviewer === undefined
				? { route: Route.IndependentPanel }
				: {
						route: Route.ReviewedPanel,
						reviewSettings: { reviewer, reviewerCanOverrule: false, reviewWindow: REVIEW_WINDOW_SECONDS },
					}
		return createQuestion(solana, integrator, treasury, {
			specification: storeSpecification(files, new TextEncoder().encode(JSON.stringify(SPECIFICATION))),
			outcomeCount: SPECIFICATION.outcomes.length,
			askTime: clock.unixTimestamp,
			...routeInput,
		})
	}

	/** Waits until a report has counted an Attempt on the Question, and returns the Question. */
	const waitForReport = async (question: Address) => {
		const startedAt = Date.now()
		while (Date.now() - startedAt < ANSWER_TIMEOUT_MILLISECONDS) {
			const { data } = await fetchQuestion(environment.solana.rpc, question)
			if (data.countedAttempts > 0) {
				return data
			}
			await Bun.sleep(POLL_MILLISECONDS)
		}
		throw new Error(`No report reached Question ${question}`)
	}

	test('runs the workflow once for each Attempt request in a transaction, among other Opal events', async () => {
		const { solana, integrator } = environment
		runner = await startRunner()
		const vetoed = await createAskedQuestion(integrator.address)
		const questions = [await createAskedQuestion(), await createAskedQuestion()]

		// The Veto's event comes first, so the requests are the transaction's events 1 and 2.
		await solana.sendTransaction(integrator, [
			getVetoInstruction({ reviewer: integrator, question: vetoed }),
			...questions.map((question) => getRequestAttemptInstruction({ question })),
		])

		for (const question of questions) {
			const data = await waitForReport(question)
			assert.deepEqual(data.answer, some(1))
		}
		assert.equal(parallel.requests.length, questions.length)
	})

	test('catches up on Attempt requests made while it was stopped, without running handled ones again', async () => {
		const { solana, integrator } = environment
		await stopRunner()
		const requestsBefore = parallel.requests.length
		const question = await createAskedQuestion()
		await requestAttempts(solana, integrator, [question])

		runner = await startRunner()
		const data = await waitForReport(question)
		assert.deepEqual(data.answer, some(1))
		assert.equal(parallel.requests.length, requestsBefore + 1)
	})
})
