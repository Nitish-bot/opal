// What the Surfpool test files need: a Surfpool validator with Opal deployed
// and its Config trusting the simulator's reports, an Integrator, and, for the
// workflow tests, the simulator's wallet funded to pay for reports.
import { describe } from 'node:test'
import { CryptoHasher } from 'bun'
import { type Address, address, createKeyPairSignerFromBytes, getBase58Encoder, type KeyPairSigner } from '@solana/kit'
import devnetConfig from '../config.devnet.json'
import { OPAL_PROGRAM_ADDRESS, Route, type SpecificationArgs } from '../opal-client'
import { connectToSolana, initializeConfig, type RouteInput, type Solana } from '../devnet/opal'
import { getMissingPrerequisites, getWorkflowName } from '../devnet/simulator'
import { TARGET } from './simulate'
import { deployOpal, startSurfpool, type Surfpool } from './surfpool'

const missingPrerequisites = getMissingPrerequisites()
if (missingPrerequisites.length > 0) {
	console.warn(`Skipping the workflow tests: ${missingPrerequisites.join('; ')}`)
}
// Bun's node:test ignores a describe's skip option, so skip with describe.skip.
export const describeWithSimulator = missingPrerequisites.length > 0 ? describe.skip : describe

if (!Bun.which('surfpool')) {
	console.warn("Skipping the Surfpool tests: the `surfpool` CLI isn't on PATH")
}
export const describeWithSurfpool = Bun.which('surfpool') ? describe : describe.skip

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

const ARWEAVE_TRANSACTION_ID_LENGTH = 32

export const REVIEW_WINDOW_SECONDS = 3600n

/** The Reviewed panel, with `reviewer` as a Reviewer that can't Overrule and an hour's Review window. */
export const getReviewedPanel = (reviewer: Address): Extract<RouteInput, { route: Route.ReviewedPanel }> => ({
	route: Route.ReviewedPanel,
	reviewConfig: { reviewer, reviewerCanOverrule: false, reviewWindow: REVIEW_WINDOW_SECONDS },
})

export type Environment = {
	surfpool: Surfpool
	solana: Solana
	integrator: KeyPairSigner
	treasury: Address
}

/**
 * Starts Surfpool with Opal deployed and its Config initialized, and funds an
 * Integrator. CRE's simulator isn't needed.
 */
export const startSurfpoolWithOpal = async (): Promise<Environment> => {
	const surfpool = await startSurfpool()
	// The caller's `after` can only stop a validator it was handed.
	try {
		const solana = connectToSolana(surfpool.url, surfpool.webSocketUrl)
		const admin = await solana.createFundedSigner()
		await deployOpal(surfpool, OPAL_PROGRAM_ADDRESS, admin.address)
		const treasury = await initializeConfig(
			solana,
			admin,
			await getWorkflowName(TARGET),
			address(devnetConfig.forwarderState),
		)
		const integrator = await solana.createFundedSigner()
		return { surfpool, solana, integrator, treasury }
	} catch (error) {
		surfpool.stop()
		throw error
	}
}

/** Starts Surfpool as `startSurfpoolWithOpal` does, and funds the wallet the simulator sends reports from. */
export const startEnvironment = async (): Promise<Environment> => {
	const environment = await startSurfpoolWithOpal()
	try {
		const transmitter = await createKeyPairSignerFromBytes(
			getBase58Encoder().encode(process.env.CRE_SOLANA_PRIVATE_KEY ?? ''),
		)
		await environment.solana.fund(transmitter.address)
		return environment
	} catch (error) {
		environment.surfpool.stop()
		throw error
	}
}

/**
 * Adds a file to an Arweave stub's files under a new transaction ID, and
 * returns what a Question records about it.
 */
export const storeSpecification = (files: Map<string, Uint8Array>, file: Uint8Array): SpecificationArgs => {
	const arweaveTransactionId = crypto.getRandomValues(new Uint8Array(ARWEAVE_TRANSACTION_ID_LENGTH))
	files.set(Buffer.from(arweaveTransactionId).toString('base64url'), file)
	return {
		arweaveTransactionId,
		length: file.length,
		sha256: new CryptoHasher('sha256').update(file).digest(),
	}
}
