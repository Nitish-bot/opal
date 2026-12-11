// Asks a Question on devnet, acting as an Integrator: checks a Specification
// file as the workflow will, uploads it to Arweave through Turbo, waits until a
// gateway serves it, and creates a Question that references it. Run it from
// workflow/answer-question:
//
//   bun run ask <specification.json>
//     --route independent-panel|reviewed-panel|trusted-attester
//     [--ask-time <ISO 8601>] [--deadline <ISO 8601>]
//     [--attempt-interval <seconds>] [--minimum-confidence <percent>]
//     [--reviewer <address>] [--reviewer-can-overrule] [--review-window <seconds>]
//     [--attester <address>]
//
// The Question is asked now unless --ask-time says otherwise. The Panel flags
// are for the two Routes with a Panel Step. Opal's default fills in either one
// left out, and a Question asked with neither stores no Panel configuration,
// so it follows Opal's defaults whenever they're read. The Review flags are
// for the Reviewed panel only, which needs --reviewer and gives the Reviewer a
// day unless --review-window says otherwise. The Trusted attester needs
// --attester and takes neither the Panel nor the Review flags. Before
// uploading anything, `ask` refuses what Opal would refuse: it checks each
// range against the limits Opal publishes in its IDL, and refuses an Ask time
// in the past.
//
// Turbo stores the file for free: a Specification, at most
// `MAX_SPECIFICATION_LENGTH` bytes, is within
// the per-file free limit Turbo publishes as `freeUploadLimitBytes` at
// https://upload.ardrive.io/info. The upload is signed with the same private
// key that creates the Question.
import { parseArgs } from 'node:util'
import { TurboFactory } from '@ardrive/turbo-sdk'
import { CryptoHasher } from 'bun'
import { address, createKeyPairSignerFromBytes } from '@solana/kit'
import { getBase58Decoder } from '@solana/codecs'
import {
	DEFAULT_ATTEMPT_INTERVAL,
	DEFAULT_MINIMUM_CONFIDENCE,
	fetchConfig,
	findConfigPda,
	MAX_ATTEMPT_INTERVAL,
	MAX_MINIMUM_CONFIDENCE,
	MAX_REVIEW_WINDOW,
	MAX_SPECIFICATION_LENGTH,
	MIN_ATTEMPT_INTERVAL,
	MIN_MINIMUM_CONFIDENCE,
	MIN_REVIEW_WINDOW,
	type PanelConfigArgs,
	type RouteConfigArgs,
} from '../opal-client'
import { ensureError } from '../errors'
import { parseSpecification, type Specification } from '../specification'
import { exitWithError, getRpcSubscriptionsUrl, readCheckedWorkflowConfig, readKeypair, SIGNER_OPTIONS } from './cli'
import { connectToSolana, createQuestion, getDeadlineRefusal } from './opal'

const { values: options, positionals } = parseArgs({
	allowPositionals: true,
	options: {
		...SIGNER_OPTIONS,
		route: { type: 'string' },
		'ask-time': { type: 'string' },
		deadline: { type: 'string' },
		'attempt-interval': { type: 'string' },
		'minimum-confidence': { type: 'string' },
		reviewer: { type: 'string' },
		'reviewer-can-overrule': { type: 'boolean', default: false },
		'review-window': { type: 'string' },
		attester: { type: 'string' },
	},
})

const workflowConfig = await readCheckedWorkflowConfig()

// The Reviewer's time on the Reviewed panel when --review-window is left out.
const DEFAULT_REVIEW_WINDOW = 86_400n

const ARWEAVE_TRANSACTION_ID_LENGTH = 32

const GATEWAY_POLL_MILLISECONDS = 5000

const GATEWAY_TIMEOUT_MILLISECONDS = 10 * 60 * 1000

// A gateway that sends a 5,000-byte file slower than this has stalled.
const GATEWAY_REQUEST_MILLISECONDS = 30 * 1000

/**
 * Returns the Specification in a file, or exits if the workflow would fail
 * every Attempt for it. The Specification check is the workflow's own.
 */
const checkFile = (file: Uint8Array): Specification => {
	const check = parseSpecification(file)
	if (!check.success) {
		return exitWithError(check.error)
	}
	if (file.length > MAX_SPECIFICATION_LENGTH) {
		return exitWithError(`byte length check: the file is ${file.length} bytes, over Opal's ${MAX_SPECIFICATION_LENGTH}`)
	}
	return check.specification
}

const MILLISECONDS_PER_SECOND = 1000

/** Returns a time option in Unix seconds, or exits unless it is an ISO 8601 time. */
const parseOptionalTime = (flag: string, isoTime: string | undefined) => {
	if (isoTime === undefined) {
		return undefined
	}
	const milliseconds = new Date(isoTime).getTime()
	if (Number.isNaN(milliseconds)) {
		return exitWithError(`--${flag} must be an ISO 8601 time`)
	}
	return BigInt(Math.floor(milliseconds / MILLISECONDS_PER_SECOND))
}

/** Returns a whole-number option, or exits unless it is in the range Opal accepts. */
const parseOptionalInteger = (flag: string, value: string | undefined, min: bigint, max: bigint) => {
	if (value === undefined) {
		return undefined
	}
	const integer = /^\d+$/.test(value) ? BigInt(value) : undefined
	if (integer === undefined || integer < min || integer > max) {
		return exitWithError(`--${flag} must be a whole number from ${min} to ${max}`)
	}
	return integer
}

/**
 * Returns the Ask time and the Deadline, or exits unless Opal would accept
 * them. A Question asked now is checked against the current time here, and
 * `createQuestion` checks it again against the Ask time it is sent with.
 */
const getTimes = () => {
	const now = BigInt(Math.floor(Date.now() / MILLISECONDS_PER_SECOND))
	const askTime = parseOptionalTime('ask-time', options['ask-time'])
	const deadline = parseOptionalTime('deadline', options.deadline)
	if (askTime !== undefined && askTime < now) {
		return exitWithError('--ask-time is in the past')
	}
	const deadlineRefusal = getDeadlineRefusal(askTime ?? now, deadline)
	if (deadlineRefusal !== undefined) {
		return exitWithError(`--deadline is out of range: ${deadlineRefusal}`)
	}
	return { askTime, deadline }
}

/**
 * Returns the Panel configuration, with Opal's default for either option left
 * out, or `null` for Opal's defaults if both are.
 */
const getPanelConfig = (): PanelConfigArgs | null => {
	const attemptInterval = parseOptionalInteger(
		'attempt-interval',
		options['attempt-interval'],
		MIN_ATTEMPT_INTERVAL,
		MAX_ATTEMPT_INTERVAL,
	)
	const minimumConfidence = parseOptionalInteger(
		'minimum-confidence',
		options['minimum-confidence'],
		BigInt(MIN_MINIMUM_CONFIDENCE),
		BigInt(MAX_MINIMUM_CONFIDENCE),
	)
	if (attemptInterval === undefined && minimumConfidence === undefined) {
		return null
	}
	return {
		attemptInterval: attemptInterval ?? DEFAULT_ATTEMPT_INTERVAL,
		minimumConfidence: Number(minimumConfidence ?? DEFAULT_MINIMUM_CONFIDENCE),
	}
}

/** Returns the Route with its Step configurations, or exits unless the options name a Route and fit it. */
const getRouteConfig = (): RouteConfigArgs => {
	const {
		route,
		reviewer,
		'reviewer-can-overrule': reviewerCanOverrule,
		'review-window': reviewWindow,
		'attempt-interval': attemptInterval,
		'minimum-confidence': minimumConfidence,
		attester,
	} = options
	const hasReviewFlag = reviewer !== undefined || reviewerCanOverrule || reviewWindow !== undefined
	if (route === 'trusted-attester') {
		if (attester === undefined) {
			return exitWithError('--route trusted-attester needs --attester')
		}
		if (hasReviewFlag || attemptInterval !== undefined || minimumConfidence !== undefined) {
			return exitWithError('--route trusted-attester takes no Panel or Review flags')
		}
		return { __kind: 'TrustedAttester', attest: { attester: address(attester) } }
	}
	if (attester !== undefined) {
		return exitWithError('--attester needs --route trusted-attester')
	}
	if (route === 'independent-panel') {
		if (hasReviewFlag) {
			return exitWithError('--reviewer, --reviewer-can-overrule and --review-window need --route reviewed-panel')
		}
		return { __kind: 'IndependentPanel', panel: getPanelConfig() }
	}
	if (route === 'reviewed-panel') {
		if (reviewer === undefined) {
			return exitWithError('--route reviewed-panel needs --reviewer')
		}
		const review = {
			reviewer: address(reviewer),
			reviewerCanOverrule,
			reviewWindow:
				parseOptionalInteger('review-window', reviewWindow, MIN_REVIEW_WINDOW, MAX_REVIEW_WINDOW) ??
				DEFAULT_REVIEW_WINDOW,
		}
		return { __kind: 'ReviewedPanel', panel: getPanelConfig(), review }
	}
	return exitWithError('--route must be independent-panel, reviewed-panel or trusted-attester')
}

/** Uploads the file through Turbo, signed with the private key in `keypair`, and returns its Arweave transaction ID. */
const uploadToArweave = async (keypair: Uint8Array, file: Uint8Array) => {
	const turbo = TurboFactory.authenticated({ privateKey: getBase58Decoder().decode(keypair), token: 'solana' })
	const { id } = await turbo.upload({
		data: file,
		// Gateways serve the bytes as uploaded only for some content types.
		dataItemOpts: { tags: [{ name: 'Content-Type', value: 'application/json' }] },
	})
	console.log(`Uploaded the Specification to Arweave as ${id}`)
	return id
}

const isServedBy = async (gateway: string, transactionId: string, file: Uint8Array, timeoutMilliseconds: number) => {
	try {
		// The signal also ends a body that is still arriving when it fires.
		const response = await fetch(`${gateway}/raw/${transactionId}`, {
			signal: AbortSignal.timeout(timeoutMilliseconds),
		})
		return response.ok && Buffer.from(await response.arrayBuffer()).equals(file)
	} catch (thrownObject) {
		console.error(`${gateway} didn't answer: ${ensureError(thrownObject).message}`)
		return false
	}
}

/** Waits until one of the workflow's gateways serves the file's exact bytes. */
const waitUntilServed = async (transactionId: string, file: Uint8Array) => {
	const deadline = Date.now() + GATEWAY_TIMEOUT_MILLISECONDS
	while (Date.now() < deadline) {
		for (const gateway of workflowConfig.arweaveGateways) {
			const timeoutMilliseconds = Math.min(GATEWAY_REQUEST_MILLISECONDS, deadline - Date.now())
			if (timeoutMilliseconds > 0 && (await isServedBy(gateway, transactionId, file, timeoutMilliseconds))) {
				console.log(`${gateway} serves the Specification`)
				return
			}
		}
		await Bun.sleep(GATEWAY_POLL_MILLISECONDS)
	}
	exitWithError(`No gateway served ${transactionId} within ${GATEWAY_TIMEOUT_MILLISECONDS / 60_000} minutes`)
}

const ask = async (path: string) => {
	const file = new Uint8Array(await Bun.file(path).arrayBuffer())
	const specification = checkFile(file)
	const times = getTimes()
	const route = getRouteConfig()

	const keypair = await readKeypair(options.keypair)
	const integrator = await createKeyPairSignerFromBytes(keypair)
	const transactionId = await uploadToArweave(keypair, file)
	await waitUntilServed(transactionId, file)

	const arweaveTransactionId = Buffer.from(transactionId, 'base64url')
	if (arweaveTransactionId.length !== ARWEAVE_TRANSACTION_ID_LENGTH) {
		exitWithError(`Turbo returned ${transactionId}, which isn't an Arweave transaction ID`)
	}
	const solana = connectToSolana(options.rpc, getRpcSubscriptionsUrl(options))
	const { data: config } = await fetchConfig(solana.rpc, (await findConfigPda())[0])
	const question = await createQuestion(solana, integrator, config.params.treasury, {
		specification: {
			arweaveTransactionId,
			length: file.length,
			sha256: new CryptoHasher('sha256').update(file).digest(),
		},
		outcomeCount: specification.outcomes.length,
		...times,
		route,
	})
	console.log(`Created Question ${question}`)
}

if (positionals.length !== 1) {
	exitWithError('Usage: bun run ask <specification.json> [options]; see devnet/ask.ts')
}
await ask(positionals[0])
