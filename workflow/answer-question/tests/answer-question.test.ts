import { after, before, test } from 'node:test'
import assert from 'node:assert'
import { type Address, getBase58Encoder, isSome, type Signature, some } from '@solana/kit'
import { fetchSysvarClock } from '@solana/sysvars'
import devnetConfig from '../config.devnet.json'
import {
	describeWithSimulator,
	type Environment,
	SPECIFICATION,
	startEnvironment,
	storeSpecification,
} from './environment'
import {
	Decider,
	fetchQuestion,
	getOnReportInstructionDataDecoder,
	OPAL_PROGRAM_ADDRESS,
	QuestionState,
	REQUEST_LIFETIME,
	Route,
} from '../opal-client'
import {
	createQuestion,
	encodeWorkflowName,
	requestAttempts,
	type RouteInput,
	SIMULATOR_WORKFLOW_OWNER,
	type Solana,
} from '../devnet/opal'
import { getWorkflowName } from '../devnet/simulator'
import { simulate, TARGET } from './simulate'
import { getChoiceResponse, startArweaveStub, startParallelStub } from './stubs'
import { setClock } from './surfpool'

// Report metadata: workflow CID (32 bytes), workflow name (10), owner (20), report ID (2).
const METADATA_NAME = { start: 32, end: 42 }
const METADATA_OWNER = { start: 42, end: 62 }

const REVIEW_WINDOW_SECONDS = 3600n

/**
 * What a Panel Answer leaves on each Panel Route: the Question's state, and
 * how long after posting the Answer becomes final.
 */
const PANEL_ROUTES = [
	{
		name: 'the Independent panel',
		getRouteInput: (): RouteInput => ({ route: Route.IndependentPanel }),
		state: QuestionState.Resolved,
		secondsUntilFinal: 0n,
	},
	{
		name: 'the Reviewed panel',
		getRouteInput: (reviewer: Address): RouteInput => ({
			route: Route.ReviewedPanel,
			reviewSettings: { reviewer, reviewerCanOverrule: false, reviewWindow: REVIEW_WINDOW_SECONDS },
		}),
		state: QuestionState.Answered,
		secondsUntilFinal: REVIEW_WINDOW_SECONDS,
	},
]

type DecisionsRequestBody = {
	state: Record<string, string>
	questions: { outcome: { instructions: string; criteria: Record<string, string> } }
}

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
	let environment: Environment

	before(async () => {
		environment = await startEnvironment()
	})

	after(() => environment?.surfpool.stop())

	for (const { name, getRouteInput, state, secondsUntilFinal } of PANEL_ROUTES) {
		test(`answers a Question on ${name} with the Outcome Parallel picked, for the request that started the run`, async () => {
			const { surfpool, solana, integrator, treasury } = environment
			const files = new Map<string, Uint8Array>()
			const specification = storeSpecification(files, new TextEncoder().encode(JSON.stringify(SPECIFICATION)))
			const arweave = startArweaveStub(files)
			const parallel = startParallelStub(getChoiceResponse('1', 0.9))
			const parallelApiKey = `test-key-${crypto.randomUUID()}`

			const clock = await fetchSysvarClock(solana.rpc)
			const question = await createQuestion(solana, integrator, treasury, {
				specification,
				outcomeCount: SPECIFICATION.outcomes.length,
				askTime: clock.unixTimestamp,
				...getRouteInput(integrator.address),
			})
			// The first request goes unanswered and is renewed, so the run answers request 2.
			await requestAttempts(solana, integrator, [question])
			const { data: requested } = await fetchQuestion(solana.rpc, question)
			assert.ok(isSome(requested.requestedAt))
			await setClock(surfpool, requested.requestedAt.value + REQUEST_LIFETIME)
			const signature = await requestAttempts(solana, integrator, [question])

			const simulation = await simulate({
				rpcUrl: surfpool.url,
				config: {
					...devnetConfig,
					arweaveGateways: [arweave.url.origin],
					parallelDecisionsUrl: parallel.server.url.href,
				},
				parallelApiKey,
				transactionSignature: signature,
			})
			arweave.stop(true)
			parallel.server.stop(true)
			assert.equal(simulation.exitCode, 0, simulation.output)

			const { data } = await fetchQuestion(solana.rpc, question)
			assert.equal(data.requestNumber, 2)
			assert.equal(data.countedAttempts, 1)
			assert.equal(data.state, state)
			assert.deepEqual(data.answer, some(1))
			assert.deepEqual(data.decidedBy, some(Decider.Panel))
			assert.ok(isSome(data.postedAt))
			assert.deepEqual(data.finalAt, some(data.postedAt.value + secondsUntilFinal))

			assert.equal(parallel.requests.length, 1)
			const [decisionsRequest] = parallel.requests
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
			assert.deepEqual(report, new Uint8Array([2, 0, 0, 0, 1]))
		})
	}
})
