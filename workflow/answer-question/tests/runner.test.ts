import { after, before, test } from 'node:test'
import assert from 'node:assert'
import type { Subprocess } from 'bun'
import { type Address, some } from '@solana/kit'
import { answer, fetchQuestion, getRequestAttemptInstruction, getVetoInstruction } from '../opal-client'
import { TARGET } from './environment'
import { describeWithSimulator, getAttempts, getReviewedPanel, startWorkflow, type Workflow } from './workflow'

const RUNNER_PATH = new URL('../devnet/runner.ts', import.meta.url).pathname

// The runner prints this once it is watching Opal's logs.
const READY_LINE = 'Watching Opal'

const POLL_MILLISECONDS = 1000

// A run compiles the workflow before it reports, which takes about 10 seconds.
const ANSWER_TIMEOUT_MILLISECONDS = 120_000

describeWithSimulator('the devnet runner', () => {
	let workflow: Workflow
	let runner: Subprocess<'ignore', 'pipe', 'inherit'> | undefined

	before(async () => {
		workflow = await startWorkflow('simulator')
	})

	after(() => {
		runner?.kill()
		workflow?.stop()
	})

	/** Starts the runner against the tests' Surfpool validator and waits until it is watching. */
	const startRunner = async () => {
		const { surfpool, defaultConfigPath, parallelApiKey } = workflow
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
				defaultConfigPath,
			],
			{
				env: { ...Bun.env, SURFPOOL_RPC_URL: surfpool.url, PARALLEL_API_KEY: parallelApiKey },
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

	/** Asks a Question: on the Reviewed panel if it has a Reviewer, and on the Independent panel otherwise. */
	const ask = (reviewer?: Address) => workflow.ask({ route: reviewer ? getReviewedPanel(reviewer) : undefined })

	/** Waits until a report has counted an Attempt on the Question, and returns the Question. */
	const waitForReport = async (question: Address) => {
		const startedAt = Date.now()
		while (Date.now() - startedAt < ANSWER_TIMEOUT_MILLISECONDS) {
			const { data } = await fetchQuestion(workflow.solana.rpc, question)
			if (getAttempts(data).counted > 0) {
				return data
			}
			await Bun.sleep(POLL_MILLISECONDS)
		}
		throw new Error(`No report reached Question ${question}`)
	}

	test('runs the workflow once for each Attempt request in a transaction, among other Opal events', async () => {
		const { solana, integrator } = workflow
		runner = await startRunner()
		const vetoed = await ask(integrator.address)
		const questions = [await ask(), await ask()]

		// The Veto's event comes first, so the requests are the transaction's events 1 and 2.
		await solana.sendTransaction(integrator, [
			getVetoInstruction({ reviewer: integrator, question: vetoed }),
			...questions.map((question) => getRequestAttemptInstruction({ question })),
		])

		for (const question of questions) {
			const data = await waitForReport(question)
			assert.deepEqual(data.answer, some(answer('Outcome', [1])))
		}
		assert.equal(workflow.parallelRequests.length, questions.length)
	})

	test('catches up on Attempt requests made while it was stopped, without running handled ones again', async () => {
		await stopRunner()
		const requestsBefore = workflow.parallelRequests.length
		const question = await ask()
		await workflow.requestAttempt(question)

		runner = await startRunner()
		const data = await waitForReport(question)
		assert.deepEqual(data.answer, some(answer('Outcome', [1])))
		assert.equal(workflow.parallelRequests.length, requestsBefore + 1)
	})
})
