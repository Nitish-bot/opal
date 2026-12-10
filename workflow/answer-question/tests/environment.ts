// What the Surfpool test files need: a Surfpool validator with Opal deployed
// and its Config trusting the simulator's reports, and an Integrator.
import { describe } from 'node:test'
import { type Address, address, type KeyPairSigner } from '@solana/kit'
import devnetConfig from '../config.devnet.json'
import { OPAL_PROGRAM_ADDRESS } from '../opal-client'
import { connectToSolana, initializeConfig, type Solana } from '../devnet/opal'
import { getWorkflowName } from '../devnet/simulator'
import { deployOpal, startSurfpool, type Surfpool } from './surfpool'

// The target whose RPC project.yaml reads from SURFPOOL_RPC_URL.
export const TARGET = 'local-settings'

if (!Bun.which('surfpool')) {
	console.warn("Skipping the Surfpool tests: the `surfpool` CLI isn't on PATH")
}
// Bun's node:test ignores a describe's skip option, so skip with describe.skip.
export const describeWithSurfpool = Bun.which('surfpool') ? describe : describe.skip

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
