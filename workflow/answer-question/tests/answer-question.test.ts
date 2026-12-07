import { after, before, describe, test } from 'node:test'
import assert from 'node:assert'
import {
	createKeyPairSignerFromBytes,
	getBase58Encoder,
	type KeyPairSigner,
	some,
	unwrapOption,
} from '@solana/kit'
import { fetchSysvarClock } from '@solana/sysvars'
import devnetConfig from '../config.devnet.json'
import {
	Decider,
	fetchQuestion,
	OPAL_PROGRAM_ADDRESS,
	QuestionState,
	REQUEST_LIFETIME,
} from './opal-client'
import { connectToSolana, createQuestion, initializeConfig, requestAttempt, type Solana } from './opal'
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
		const arweaveTransactionId = crypto.getRandomValues(new Uint8Array(32))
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
		await setClock(surfpool, unwrapOption(requested.requestedAt)! + REQUEST_LIFETIME)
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
			eventIndex: 0,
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
		const body = JSON.parse(decisionsRequest.body)
		const { too_early: tooEarlyCriterion, ...outcomeCriteria } = body.questions.outcome.criteria
		assert.equal(body.questions.outcome.type, 'choice')
		assert.deepEqual(outcomeCriteria, { 0: 'Alice', 1: 'Bob', 2: 'Carol', 3: 'Other' })
		assert.equal(typeof tooEarlyCriterion, 'string')
		assert.deepEqual(body.state.specification, SPECIFICATION)
		assert.equal(body.advanced_settings.include_excerpts, false)

		assert.equal(decisionsRequest.headers.get('x-api-key'), parallelApiKey)
		assert.ok(!decisionsRequest.body.includes(parallelApiKey))
	})
})
