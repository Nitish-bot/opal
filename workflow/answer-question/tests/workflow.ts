// The workflow tests' one setup: Surfpool with Opal, one stand-in for the
// Arweave gateways and one for Parallel's Decisions API, and workflow configs
// pointing at them. Tests ask Questions, request Attempts and run the workflow
// on a request, choosing how the stand-ins reply. A run is hosted in CRE's
// simulator, or in Bun for the Attempt run's own decisions.
import assert from 'node:assert'
import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe } from 'node:test'
import { CryptoHasher } from 'bun'
import {
	type Address,
	createKeyPairSignerFromBytes,
	getBase58Encoder,
	isSome,
	none,
	type Signature,
} from '@solana/kit'
import devnetConfig from '../config.devnet.json'
import {
	type Attempts,
	fetchQuestion,
	type Question,
	QuestionState,
	type RouteConfigArgs,
	type SpecificationArgs,
} from '../opal-client'
import { createQuestion, requestAttempts } from '../devnet/opal'
import { getMissingPrerequisites, simulate } from '../devnet/simulator'
import { type BunHostConfig, runInBun } from './bun-host'
import { startSurfpoolWithOpal, TARGET } from './environment'
import { getFreePort } from './surfpool'

const missingPrerequisites = getMissingPrerequisites()
if (missingPrerequisites.length > 0) {
	console.warn(`Skipping the simulator tests: ${missingPrerequisites.join('; ')}`)
}
// Bun's node:test ignores a describe's skip option, so skip with describe.skip.
export const describeWithSimulator = missingPrerequisites.length > 0 ? describe.skip : describe

export const SPECIFICATION = {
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

export const encodeSpecification = (specification: unknown) => new TextEncoder().encode(JSON.stringify(specification))

export const REVIEW_WINDOW_SECONDS = 3600n

/** The Reviewed panel, with `reviewer` as a Reviewer that can't Overrule and an hour's Review window. */
export const getReviewedPanel = (reviewer: Address): Extract<RouteConfigArgs, { __kind: 'ReviewedPanel' }> => ({
	__kind: 'ReviewedPanel',
	panel: null,
	review: { reviewer, reviewerCanOverrule: false, reviewWindow: REVIEW_WINDOW_SECONDS },
})

/** The Attempts of a Question on a Route with a Panel Step. */
export const getAttempts = ({ attempts }: Question): Attempts => {
	assert.ok(isSome(attempts), 'the Question has no Attempts')
	return attempts.value
}

/**
 * Checks that the run reported an Uncounted run, which Opal accepted: the
 * request is closed, no Attempt is counted and the Question is still Pending.
 */
export const assertUncountedRun = ({ question, logs }: Run) => {
	assert.match(logs, /Reporting an Uncounted run/)
	const { counted, requestedAt } = getAttempts(question)
	assert.equal(counted, 0)
	assert.deepEqual(requestedAt, none())
	assert.equal(question.state, QuestionState.Pending)
	assert.deepEqual(question.answer, none())
}

/** A Decisions answer picking `choice` with the given probability. */
export const getChoiceResponse = (choice: string, probability: number) => ({
	mode: 'fast',
	answers: {
		outcome: { type: 'choice', choice, probabilities: { [choice]: probability }, confidence: null },
	},
	usage: { input_tokens: 0, output_tokens: 0 },
	citations: [{ url: 'https://example.com/result', title: null, excerpts: [] }],
	decision_id: 'decisions_00000000000000000000000000000000',
})

/** A Decisions answer refusing to pick. */
export const REFUSAL_RESPONSE = {
	...getChoiceResponse('0', 1),
	answers: { outcome: { type: 'refusal' } },
}

/** The body Parallel sends with an error status. */
export const ERROR_RESPONSE = {
	type: 'error',
	error: { ref_id: '00000000-0000-0000-0000-000000000000', message: 'Internal server error' },
}

/** The parts of a Decisions request body the tests check. */
export type DecisionsRequestBody = {
	state: Record<string, string>
	questions: { outcome: { instructions: string; criteria: Record<string, string> } }
}

type ReceivedRequest = {
	url: string
	headers: Headers
	body: string
}

/**
 * What one gateway in the config serves: the files stored with
 * `storeSpecification`, one file for every transaction ID, one error status
 * for every transaction ID, or nothing, at an address no server listens on.
 */
type GatewayReply = 'stored' | { file: Uint8Array } | { status: number } | 'unreachable'

/** A reply from Parallel's stand-in, or nothing, at an address no server listens on. */
type ParallelReply =
	| {
			body: unknown
			status?: number
			delayMilliseconds?: number
	  }
	| 'unreachable'

/** How the stand-ins reply in a run. */
export type Replies = {
	// The config's gateways, in order.
	gateways?: Array<GatewayReply>
	parallel?: ParallelReply
}

const DEFAULT_REPLIES: Required<Replies> = {
	gateways: ['stored'],
	parallel: { body: getChoiceResponse('1', 0.9) },
}

/** A request transaction and the Question it requests an Attempt for. */
export type AttemptRequest = {
	question: Address
	signature: Signature
}

export type AskInput = {
	// The Independent panel with Opal's defaults unless given.
	route?: RouteConfigArgs
	// SPECIFICATION, stored with the Arweave stand-in, unless given.
	specification?: SpecificationArgs
	outcomeCount?: number
	deadline?: bigint
}

export type Run = {
	question: Question
	arweaveRequests: Array<ReceivedRequest>
	parallelRequests: Array<ReceivedRequest>
	// The simulator's output, or the Bun-hosted run's logs.
	logs: string
}

const ARWEAVE_TRANSACTION_ID_LENGTH = 32

// Each request transaction the tests send emits one AttemptRequested event.
const EVENT_INDEX = 0

const notFound = () => new Response('Not found', { status: 404 })

const receive = async (requests: Array<ReceivedRequest>, request: Request) => {
	requests.push({ url: request.url, headers: request.headers, body: await request.text() })
}

/**
 * Stands in for Arweave gateways, each a path on one server whose name says
 * what it serves, as ar.io gateways do at `/raw/<Arweave transaction ID>`.
 */
const startArweaveStandIn = () => {
	const storedFiles = new Map<string, Uint8Array>()
	const gatewayFiles = new Map<string, Uint8Array>()
	const requests: Array<ReceivedRequest> = []
	const server = Bun.serve({
		port: 0,
		routes: {
			'/stored/raw/:transactionId': async (request) => {
				await receive(requests, request)
				const file = storedFiles.get(request.params.transactionId)
				return file ? new Response(file) : notFound()
			},
			'/serving/:gateway/raw/:transactionId': async (request) => {
				await receive(requests, request)
				const file = gatewayFiles.get(request.params.gateway)
				return file ? new Response(file) : notFound()
			},
			'/status/:status/raw/:transactionId': async (request) => {
				await receive(requests, request)
				return new Response(null, { status: Number(request.params.status) })
			},
		},
		fetch: async (request) => {
			await receive(requests, request)
			return notFound()
		},
	})
	const unreachableUrl = `http://127.0.0.1:${getFreePort()}`

	/** Adds a file under a new transaction ID, and returns what a Question records about it. */
	const storeSpecification = (file: Uint8Array): SpecificationArgs => {
		const arweaveTransactionId = crypto.getRandomValues(new Uint8Array(ARWEAVE_TRANSACTION_ID_LENGTH))
		storedFiles.set(Buffer.from(arweaveTransactionId).toString('base64url'), file)
		return { arweaveTransactionId, length: file.length, sha256: new CryptoHasher('sha256').update(file).digest() }
	}

	const getGatewayUrl = (reply: GatewayReply) => {
		if (reply === 'stored') {
			return `${server.url.origin}/stored`
		}
		if (reply === 'unreachable') {
			return unreachableUrl
		}
		if ('status' in reply) {
			return `${server.url.origin}/status/${reply.status}`
		}
		const gateway = crypto.randomUUID()
		gatewayFiles.set(gateway, reply.file)
		return `${server.url.origin}/serving/${gateway}`
	}

	return { server, requests, storeSpecification, getGatewayUrl }
}

/** Stands in for Parallel's Decisions API, at one path for each reply. */
const startParallelStandIn = () => {
	const replies = new Map<string, Exclude<ParallelReply, 'unreachable'>>()
	const requests: Array<ReceivedRequest> = []
	const server = Bun.serve({
		port: 0,
		// Bun closes a connection after 10 idle seconds by default, which would
		// end a delayed reply before the simulator's timeout does.
		idleTimeout: 0,
		routes: {
			'/:reply': async (request) => {
				await receive(requests, request)
				const reply = replies.get(request.params.reply)
				if (!reply) {
					return notFound()
				}
				await Bun.sleep(reply.delayMilliseconds ?? 0)
				return Response.json(reply.body, { status: reply.status ?? 200 })
			},
		},
		fetch: async (request) => {
			await receive(requests, request)
			return notFound()
		},
	})

	const unreachableUrl = `http://127.0.0.1:${getFreePort()}`

	const getDecisionsUrl = (reply: ParallelReply) => {
		if (reply === 'unreachable') {
			return unreachableUrl
		}
		const path = crypto.randomUUID()
		replies.set(path, reply)
		return `${server.url.origin}/${path}`
	}

	return { server, requests, getDecisionsUrl }
}

/** Where a run is hosted: CRE's simulator, or Bun. */
export type Host = 'simulator' | 'bun'

/**
 * Starts Surfpool with Opal, funds the wallet that sends reports, and starts
 * the stand-ins. Runs go through `host`.
 */
export const startWorkflow = async (host: Host) => {
	const environment = await startSurfpoolWithOpal()
	const { surfpool, solana, integrator, treasury } = environment
	const stoppers = [() => surfpool.stop()]
	const stop = () => {
		for (const stopper of stoppers) {
			stopper()
		}
	}

	try {
		const arweaveStandIn = startArweaveStandIn()
		stoppers.push(() => arweaveStandIn.server.stop(true))
		const parallelStandIn = startParallelStandIn()
		stoppers.push(() => parallelStandIn.server.stop(true))

		/** A workflow config pointing at the stand-ins, replying as given. */
		const getConfig = ({ gateways, parallel }: Required<Replies>): BunHostConfig & typeof devnetConfig => ({
			...devnetConfig,
			arweaveGateways: gateways.map(arweaveStandIn.getGatewayUrl),
			parallelDecisionsUrl: parallelStandIn.getDecisionsUrl(parallel),
		})

		/** Writes a workflow config pointing at the stand-ins, replying as given, and returns its path. */
		const writeConfig = async (replies: Required<Replies>) => {
			const path = join(await mkdtemp(join(tmpdir(), 'opal-workflow-')), 'config.json')
			await Bun.write(path, JSON.stringify(getConfig(replies)))
			return path
		}

		// The simulator sends reports from the wallet CRE_SOLANA_PRIVATE_KEY names.
		const transmitter =
			host === 'simulator'
				? await createKeyPairSignerFromBytes(getBase58Encoder().encode(process.env.CRE_SOLANA_PRIVATE_KEY ?? ''))
				: await solana.createFundedSigner()
		await solana.fund(transmitter.address)
		const parallelApiKey = `test-key-${crypto.randomUUID()}`
		const defaultConfigPath = await writeConfig(DEFAULT_REPLIES)

		/** Creates a Question asked now. */
		const ask = ({
			route = { __kind: 'IndependentPanel', panel: null },
			specification = arweaveStandIn.storeSpecification(encodeSpecification(SPECIFICATION)),
			outcomeCount = SPECIFICATION.outcomes.length,
			deadline,
		}: AskInput = {}) => createQuestion(solana, integrator, treasury, { specification, outcomeCount, deadline, route })

		const requestAttempt = async (question: Address): Promise<AttemptRequest> => ({
			question,
			signature: await requestAttempts(solana, integrator, [question]),
		})

		/** Runs the workflow in CRE's simulator on the request's event, broadcasting its report, and returns its output. */
		const runInSimulator = async (signature: Signature, replies: Replies) => {
			const configPath =
				replies.gateways || replies.parallel ? await writeConfig({ ...DEFAULT_REPLIES, ...replies }) : defaultConfigPath
			const simulation = await simulate({
				target: TARGET,
				transactionSignature: signature,
				eventIndex: EVENT_INDEX,
				configPath,
				environment: { SURFPOOL_RPC_URL: surfpool.url, PARALLEL_API_KEY: parallelApiKey },
			})
			assert.equal(simulation.exitCode, 0, simulation.output)
			return simulation.output
		}

		/** Runs the Attempt run in Bun on the request's event, sending its report, and returns its logs. */
		const runInBunHost = async (signature: Signature, replies: Replies) => {
			const logs: Array<string> = []
			const config = getConfig({ ...DEFAULT_REPLIES, ...replies })
			await runInBun({ logs, solana, transmitter, config, parallelApiKey }, signature)
			return logs.join('\n')
		}

		/** Runs the workflow on the request's event, reporting through the forwarder, with the stand-ins replying as given. */
		const run = async ({ question, signature }: AttemptRequest, replies: Replies = {}): Promise<Run> => {
			const arweaveRequestCount = arweaveStandIn.requests.length
			const parallelRequestCount = parallelStandIn.requests.length
			const logs = host === 'simulator' ? await runInSimulator(signature, replies) : await runInBunHost(signature, replies)
			return {
				question: (await fetchQuestion(solana.rpc, question)).data,
				arweaveRequests: arweaveStandIn.requests.slice(arweaveRequestCount),
				parallelRequests: parallelStandIn.requests.slice(parallelRequestCount),
				logs,
			}
		}

		return {
			...environment,
			parallelApiKey,
			// For processes that run the workflow themselves, with the stand-ins' default replies.
			defaultConfigPath,
			parallelRequests: parallelStandIn.requests,
			storeSpecification: arweaveStandIn.storeSpecification,
			ask,
			requestAttempt,
			run,
			stop,
		}
	} catch (error) {
		stop()
		throw error
	}
}

export type Workflow = Awaited<ReturnType<typeof startWorkflow>>
