// Answers Attempt requests on devnet by running the workflow in CRE's
// simulator for each one. Run it from workflow/answer-question with
// `bun run runner`.
//
// It watches Opal's program logs and runs `cre workflow simulate --broadcast`
// once for each AttemptRequested event, one run at a time. When it starts, and
// whenever it reconnects, it also catches up on the last day's Opal
// transactions, skipping requests that are no longer open.
//
// TODO(https://github.com/jewl-labs/opal/issues/33): delete the runner once
// Chainlink grants Early Access and the workflow runs on a CRE DON, which
// watches for the events itself.
import { parseArgs } from 'node:util'
import { containsBytes, createSolanaRpc, createSolanaRpcSubscriptions, isSome, type Signature, unwrapOption } from '@solana/kit'
import {
	ATTEMPT_REQUESTED_EVENT_DISCRIMINATOR,
	type AttemptRequestedEvent,
	fetchMaybeQuestion,
	getAttemptRequestedEventDecoder,
	OPAL_PROGRAM_ADDRESS,
	QuestionState,
} from '../opal-client'
import { ensureError } from '../errors'
import {
	CONNECTION_OPTIONS,
	getRpcSubscriptionsUrl,
	hideApiKey,
	readCheckedWorkflowConfig,
	WORKFLOW_CONFIG_OPTIONS,
} from './cli'
import { DEVNET_TARGET, simulate } from './simulator'

const { values: options } = parseArgs({
	options: {
		...CONNECTION_OPTIONS,
		// A target in workflow.yaml and project.yaml, whose RPC must be the one above.
		target: { type: 'string', default: DEVNET_TARGET },
		...WORKFLOW_CONFIG_OPTIONS,
	},
})

await readCheckedWorkflowConfig(options.target, options.config)

const rpc = createSolanaRpc(options.rpc)
const rpcSubscriptionsUrl = getRpcSubscriptionsUrl(options)
const rpcSubscriptions = createSolanaRpcSubscriptions(rpcSubscriptionsUrl)

// A request older than this can still be answered once someone requests again.
const CATCH_UP_SECONDS = 24 * 60 * 60

const RECONNECT_DELAY_MILLISECONDS = 5000

const PROGRAM_DATA_PREFIX = 'Program data: '

// The log lines that open and close a program's invocation, as Agave writes
// them. Base58 addresses are 32 to 44 characters long.
const invokePattern = /^Program ([1-9A-HJ-NP-Za-km-z]{32,44}) invoke \[\d+\]$/
const exitPattern = /^Program [1-9A-HJ-NP-Za-km-z]{32,44} (success|failed: .*)$/

// Agave stops logging once a transaction's logs reach its limit.
const TRUNCATED_LOG = 'Log truncated'

const attemptRequestedDecoder = getAttemptRequestedEventDecoder()

type AttemptRequest = { eventIndex: number; event: AttemptRequestedEvent }

/**
 * The AttemptRequested events Opal emitted in a transaction's logs, each with
 * the index the simulator gives it: its position among the `Program data:`
 * lines of every program in the transaction.
 */
const findAttemptRequests = (logs: ReadonlyArray<string>): Array<AttemptRequest> => {
	const invokedPrograms: Array<string> = []
	const requests: Array<AttemptRequest> = []
	let eventIndex = 0
	for (const log of logs) {
		if (log.startsWith(TRUNCATED_LOG)) {
			break
		}
		const invoked = invokePattern.exec(log)
		if (invoked) {
			invokedPrograms.push(invoked[1])
		} else if (exitPattern.test(log)) {
			invokedPrograms.pop()
		} else if (log.startsWith(PROGRAM_DATA_PREFIX)) {
			const data = Buffer.from(log.slice(PROGRAM_DATA_PREFIX.length), 'base64')
			if (
				invokedPrograms.at(-1) === OPAL_PROGRAM_ADDRESS &&
				containsBytes(data, ATTEMPT_REQUESTED_EVENT_DISCRIMINATOR, 0)
			) {
				requests.push({ eventIndex, event: attemptRequestedDecoder.decode(data) })
			}
			eventIndex += 1
		}
	}
	return requests
}

/**
 * Whether the event's request is still the Question's open Attempt request.
 * Catch-up finds every request from the last day, and the workflow would stop
 * at once for those already answered or renewed, but only after the simulator
 * spends about 10 seconds compiling it, so the runner skips them first.
 */
const isRequestOpen = async ({ question, requestNumber }: AttemptRequestedEvent) => {
	const account = await fetchMaybeQuestion(rpc, question, { commitment: 'confirmed' })
	if (!account.exists || account.data.state !== QuestionState.Pending) {
		return false
	}
	const attempts = unwrapOption(account.data.attempts)
	return attempts !== null && isSome(attempts.requestedAt) && attempts.requestNumber === requestNumber
}

// Each event, as `<transaction signature>:<event index>`, that this process has handled.
const handledEvents = new Set<string>()

const runWorkflow = async (signature: Signature, { eventIndex, event }: AttemptRequest) => {
	const description = `request ${event.requestNumber} for Question ${event.question} (transaction ${signature}, event ${eventIndex})`
	const eventKey = `${signature}:${eventIndex}`
	if (handledEvents.has(eventKey)) {
		return
	}
	if (!(await isRequestOpen(event))) {
		console.log(`Skipping ${description}: it is no longer open`)
		return
	}
	handledEvents.add(eventKey)
	console.log(`Running the workflow for ${description}`)
	const { exitCode, output } = await simulate({
		target: options.target,
		transactionSignature: signature,
		eventIndex,
		configPath: options.config,
	})
	console.log(hideApiKey(output))
	if (exitCode !== 0) {
		console.error(`The simulator exited with code ${exitCode} for ${description}`)
	}
}

// Runs one workflow at a time, in the order transactions were queued.
let queue = Promise.resolve()

const queueTransaction = (signature: Signature, logs: ReadonlyArray<string>) => {
	queue = queue.then(async () => {
		for (const request of findAttemptRequests(logs)) {
			try {
				await runWorkflow(signature, request)
			} catch (thrownObject) {
				console.error(`Handling event ${request.eventIndex} of ${signature} failed:`, hideApiKey(ensureError(thrownObject)))
			}
		}
	})
}

/** The signatures of Opal's successful transactions since `since`, a Unix timestamp, oldest first. */
const getRecentSignatures = async (since: bigint) => {
	const signatures: Array<Signature> = []
	let before: Signature | undefined
	while (true) {
		// Newest first, up to 1,000 at a time.
		const page = await rpc.getSignaturesForAddress(OPAL_PROGRAM_ADDRESS, { before, commitment: 'confirmed' }).send()
		// The RPC may not know when a transaction landed; such a transaction is skipped.
		const recent = page.filter(({ blockTime }) => blockTime !== null && blockTime >= since)
		signatures.push(...recent.filter(({ err }) => err === null).map(({ signature }) => signature))
		if (page.length === 0 || page.some(({ blockTime }) => blockTime !== null && blockTime < since)) {
			return signatures.reverse()
		}
		before = page[page.length - 1].signature
	}
}

const catchUp = async () => {
	const since = BigInt(Math.floor(Date.now() / 1000) - CATCH_UP_SECONDS)
	for (const signature of await getRecentSignatures(since)) {
		const transaction = await rpc
			.getTransaction(signature, { commitment: 'confirmed', encoding: 'json', maxSupportedTransactionVersion: 0 })
			.send()
		queueTransaction(signature, transaction?.meta?.logMessages ?? [])
	}
}

/**
 * Subscribes to Opal's logs and queues each new transaction until the
 * subscription ends, catching up meanwhile. Subscribing before catching up
 * means no transaction falls between the two.
 */
const watch = async () => {
	const abortController = new AbortController()
	try {
		const notifications = await rpcSubscriptions
			.logsNotifications({ mentions: [OPAL_PROGRAM_ADDRESS] }, { commitment: 'confirmed' })
			.subscribe({ abortSignal: abortController.signal })
		// Kit drops notifications that arrive before anything reads them, so the
		// runner reads them while it catches up, not after.
		const queueNotifications = async () => {
			for await (const { value } of notifications) {
				if (value.err === null) {
					queueTransaction(value.signature, value.logs)
				}
			}
		}
		const catchUpAndAnnounce = async () => {
			await catchUp()
			// The host only: the rest of the URL may hold an API key.
			console.log(`Watching Opal's logs at ${new URL(rpcSubscriptionsUrl).host}`)
		}
		await Promise.all([queueNotifications(), catchUpAndAnnounce()])
	} finally {
		abortController.abort()
	}
}

while (true) {
	try {
		await watch()
		console.error("The subscription to Opal's logs ended; reconnecting")
	} catch (thrownObject) {
		console.error("Watching Opal's logs failed; reconnecting:", hideApiKey(ensureError(thrownObject)))
	}
	await Bun.sleep(RECONNECT_DELAY_MILLISECONDS)
}
