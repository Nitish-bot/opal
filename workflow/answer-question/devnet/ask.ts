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
// The Panel flags are for the two Routes with a Panel Step, and Opal's
// defaults fill them in when they are left out. The Review flags are for the
// Reviewed panel only, which needs --reviewer and gives the Reviewer a day
// unless --review-window says otherwise. The Trusted attester needs
// --attester and takes neither the Panel nor the Review flags.
//
// Turbo stores the file for free: a Specification, at most 5,000 bytes, is within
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
	Route,
} from '../opal-client'
import { ensureError } from '../errors'
import { parseSpecification, type Specification } from '../specification'
import {
	exitWithError,
	getRpcSubscriptionsUrl,
	readKeypair,
	readWorkflowConfig,
	SIGNER_OPTIONS,
	WORKFLOW_CONFIG_OPTIONS,
} from './cli'
import { connectToSolana, createQuestion, type RouteInput } from './opal'
import { DEVNET_TARGET, getConfigPath } from './simulator'

const { values: options, positionals } = parseArgs({
	allowPositionals: true,
	options: {
		...SIGNER_OPTIONS,
		...WORKFLOW_CONFIG_OPTIONS,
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

const workflowConfig = await readWorkflowConfig(options.config ?? (await getConfigPath(DEVNET_TARGET)))

// Opal refuses a longer Specification on every Route.
const MAX_SPECIFICATION_LENGTH = 5000

// Opal refuses any other minimum confidence.
const MIN_MINIMUM_CONFIDENCE = 51
const MAX_MINIMUM_CONFIDENCE = 100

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

const parseTime = (isoTime: string) => BigInt(Math.floor(new Date(isoTime).getTime() / 1000))

const parseOptionalTime = (isoTime: string | undefined) => (isoTime === undefined ? undefined : parseTime(isoTime))

const parseOptionalInteger = (value: string | undefined) => (value === undefined ? undefined : BigInt(value))

/** Returns the minimum confidence option, or exits unless it is a whole percent Opal accepts. */
const parseMinimumConfidence = (value: string | undefined) => {
	if (value === undefined) {
		return undefined
	}
	const percent = Number(value)
	if (!Number.isInteger(percent) || percent < MIN_MINIMUM_CONFIDENCE || percent > MAX_MINIMUM_CONFIDENCE) {
		return exitWithError(
			`--minimum-confidence must be a whole number from ${MIN_MINIMUM_CONFIDENCE} to ${MAX_MINIMUM_CONFIDENCE}`,
		)
	}
	return percent
}

/** Returns the Panel configuration, with Opal's defaults for any option left out. */
const getPanelConfig = () => ({
	attemptInterval: parseOptionalInteger(options['attempt-interval']) ?? DEFAULT_ATTEMPT_INTERVAL,
	minimumConfidence: parseMinimumConfidence(options['minimum-confidence']) ?? DEFAULT_MINIMUM_CONFIDENCE,
})

/** Returns the Route with its Step configurations, or exits unless the options name a Route and fit it. */
const getRouteInput = (): RouteInput => {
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
		return { route: Route.TrustedAttester, attestConfig: { attester: address(attester) } }
	}
	if (attester !== undefined) {
		return exitWithError('--attester needs --route trusted-attester')
	}
	if (route === 'independent-panel') {
		if (hasReviewFlag) {
			return exitWithError('--reviewer, --reviewer-can-overrule and --review-window need --route reviewed-panel')
		}
		return { route: Route.IndependentPanel, panelConfig: getPanelConfig() }
	}
	if (route === 'reviewed-panel') {
		if (reviewer === undefined) {
			return exitWithError('--route reviewed-panel needs --reviewer')
		}
		const reviewConfig = {
			reviewer: address(reviewer),
			reviewerCanOverrule,
			reviewWindow: parseOptionalInteger(reviewWindow) ?? DEFAULT_REVIEW_WINDOW,
		}
		return { route: Route.ReviewedPanel, panelConfig: getPanelConfig(), reviewConfig }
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
	const routeInput = getRouteInput()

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
		askTime: parseOptionalTime(options['ask-time']) ?? BigInt(Math.floor(Date.now() / 1000)),
		deadline: parseOptionalTime(options.deadline),
		...routeInput,
	})
	console.log(`Created Question ${question}`)
}

if (positionals.length !== 1) {
	exitWithError('Usage: bun run ask <specification.json> [options]; see devnet/ask.ts')
}
await ask(positionals[0])
