import { after, before, test } from 'node:test'
import assert from 'node:assert'
import type { Subprocess } from 'bun'
import { type Address, some } from '@solana/kit'
import { answer, fetchQuestion, getRequestAttemptInstruction, getVetoInstruction, type Question } from '../opal-client'
import { TARGET } from './environment'
import { type RpcProxy, startRpcProxy } from './rpc-proxy'
import { describeWithSimulator, getAttempts, getReviewedPanel, startWorkflow, type Workflow } from './workflow'

const RUNNER_PATH = new URL('../devnet/runner.ts', import.meta.url).pathname

// The runner prints this once it is watching Opal's logs.
const READY_LINE = 'Watching Opal'

const POLL_MILLISECONDS = 1000

// A run compiles the workflow before it reports, which takes about 10 seconds.
const ANSWER_TIMEOUT_MILLISECONDS = 120_000

describeWithSimulator('the devnet runner', () => {
	let workflow: Workflow
	// The runner and its simulator runs reach Surfpool's RPC through it.
	let rpcProxy: RpcProxy
	let runner: Subprocess<'ignore', 'pipe', 'inherit'> | undefined
	// What the running runner has printed.
	let output = ''

	before(async () => {
		workflow = await startWorkflow('simulator')
		rpcProxy = startRpcProxy(workflow.surfpool.url)
	})

	after(() => {
		runner?.kill()
		rpcProxy?.stop()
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
				rpcProxy.url,
				'--rpc-subscriptions',
				surfpool.webSocketUrl,
				'--target',
				TARGET,
				'--config',
				defaultConfigPath,
			],
			{
				env: { ...Bun.env, SURFPOOL_RPC_URL: rpcProxy.url, PARALLEL_API_KEY: parallelApiKey },
				stdin: 'ignore',
				stdout: 'pipe',
				stderr: 'inherit',
			},
		)
		const decoder = new TextDecoder()
		const reader = runnerProcess.stdout.getReader()
		output = ''
		while (!output.includes(READY_LINE)) {
			const { done, value } = await reader.read()
			if (done) {
				throw new Error(`The runner exited before watching Opal:\n${output}`)
			}
			output += decoder.decode(value)
		}
		// Keep reading, so the runner never blocks on a full pipe.
		void (async () => {
			for (let read = await reader.read(); !read.done; read = await reader.read()) {
				output += decoder.decode(read.value)
			}
		})()
		return runnerProcess
	}

	const stopRunner = async () => {
		runner?.kill()
		await runner?.exited
	}

	/** Polls until `predicate` holds, failing with `failure` and the runner's output if it never does. */
	const waitUntil = async (predicate: () => boolean | Promise<boolean>, failure: string) => {
		const startedAt = Date.now()
		while (!(await predicate())) {
			if (Date.now() - startedAt > ANSWER_TIMEOUT_MILLISECONDS) {
				throw new Error(`${failure}. The runner printed:\n${output}`)
			}
			await Bun.sleep(POLL_MILLISECONDS)
		}
	}

	/** Asks a Question: on the Reviewed panel if it has a Reviewer, and on the Independent panel otherwise. */
	const ask = (reviewer?: Address) => workflow.ask({ route: reviewer ? getReviewedPanel(reviewer) : undefined })

	/** Waits until a report has counted an Attempt on the Question, and returns the Question. */
	const waitForReport = async (question: Address) => {
		let data: Question | undefined
		await waitUntil(async () => {
			data = (await fetchQuestion(workflow.solana.rpc, question)).data
			return getAttempts(data).counted > 0
		}, `No report reached Question ${question}`)
		return data as Question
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

	test('retries an RPC call that fails during catch-up, without starting catch-up over', async () => {
		await stopRunner()
		const question = await ask()
		await workflow.requestAttempt(question)
		const callsBefore = rpcProxy.calls.length
		rpcProxy.fail('getTransaction', 429)

		runner = await startRunner()
		const data = await waitForReport(question)
		assert.deepEqual(data.answer, some(answer('Outcome', [1])))
		// Each catch-up starts with a page of signatures that has no `before`.
		const catchUps = rpcProxy
			.getCalls('getSignaturesForAddress', callsBefore)
			.filter(({ params }) => !(params[1] as { before?: string }).before)
		assert.equal(catchUps.length, 1)
		assert.doesNotMatch(output, /reconnecting/)
	})

	// Fails a report's write at once. The simulator ignores an error from
	// `sendTransaction` and polls for the transaction until CRE's 3-minute
	// capability timeout, and the runner itself never calls this method.
	const failReportWrites = (count = 1, heldUntil?: Promise<unknown>) =>
		rpcProxy.fail('getLatestBlockhash', 429, count, heldUntil)

	test('retries a run whose report write fails, until a run succeeds', async () => {
		const question = await ask()
		const callsBefore = rpcProxy.calls.length
		failReportWrites()

		await workflow.requestAttempt(question)
		const data = await waitForReport(question)
		assert.deepEqual(data.answer, some(answer('Outcome', [1])))
		assert.equal(rpcProxy.getCalls('getLatestBlockhash', callsBefore).length, 2)
	})

	test("doesn't retry a run once Opal would ignore its report", async () => {
		const { solana, integrator } = workflow
		const question = await ask(integrator.address)
		const failedBefore = rpcProxy.failedCalls.length
		// The failed write gets its reply once the Veto lands, so the retry
		// checks the Question only after the Veto.
		const vetoed = Promise.withResolvers<void>()
		failReportWrites(Infinity, vetoed.promise)

		await workflow.requestAttempt(question)
		await waitUntil(() => rpcProxy.failedCalls.length > failedBefore, 'No report write reached the RPC')
		await solana.sendTransaction(integrator, [getVetoInstruction({ reviewer: integrator, question })])
		vetoed.resolve()
		await waitUntil(
			() => new RegExp(`Skipping request 1 for Question ${question} .*: the Question isn't Pending`).test(output),
			"The runner didn't skip the retry",
		)
		rpcProxy.heal()
		assert.equal(rpcProxy.failedCalls.length, failedBefore + 1)
	})
})
