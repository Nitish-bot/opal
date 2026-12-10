// Command-line options the devnet tools share, and the workflow config they read.
import { join } from 'node:path'
import { address } from '@solana/kit'
import type devnetConfig from '../config.devnet.json'
import { OPAL_PROGRAM_ADDRESS } from '../opal-client'
import { deriveWorkflowAddresses } from './addresses'

// workflow/.env names the RPC, since a provider's URL holds an API key, and the
// package scripts load that file.
const rpcUrl = Bun.env.DEVNET_RPC_URL || 'https://api.devnet.solana.com'

export const CONNECTION_OPTIONS = {
	rpc: { type: 'string', default: rpcUrl },
	// Defaults to `--rpc` with `ws` in place of `http`.
	'rpc-subscriptions': { type: 'string' },
} as const

/** The subscriptions URL `--rpc-subscriptions` names, or the one that goes with `--rpc`. */
export const getRpcSubscriptionsUrl = (options: { rpc: string; 'rpc-subscriptions'?: string }) =>
	options['rpc-subscriptions'] ?? options.rpc.replace(/^http/, 'ws')

export const WORKFLOW_CONFIG_OPTIONS = {
	// Overrides the workflow config that workflow.yaml names for the target.
	config: { type: 'string' },
} as const

export const SIGNER_OPTIONS = {
	...CONNECTION_OPTIONS,
	// A keypair file in the Solana CLI's format.
	keypair: { type: 'string', default: join(Bun.env.HOME ?? '', '.config', 'solana', 'id.json') },
} as const

/** Reads a keypair file in the Solana CLI's format, a JSON array of its 64 bytes. */
export const readKeypair = async (path: string) => new Uint8Array(await Bun.file(path).json())

export const exitWithError = (message: string): never => {
	console.error(message)
	process.exit(1)
}

export type WorkflowConfig = typeof devnetConfig

/**
 * Reads the workflow config at `path`, and exits, naming each field to change
 * and the value it should hold, if an address in it doesn't match Opal's
 * program ID.
 */
export const readWorkflowConfig = async (path: string): Promise<WorkflowConfig> => {
	const config = (await Bun.file(path).json()) as WorkflowConfig
	const derivedAddresses = await deriveWorkflowAddresses(address(config.forwarderState))
	const mismatches = (Object.keys(derivedAddresses) as Array<keyof typeof derivedAddresses>)
		.filter((field) => config[field] !== derivedAddresses[field])
		.map((field) => `  ${field} is ${config[field]}; change it to ${derivedAddresses[field]}`)
	if (mismatches.length > 0) {
		exitWithError(
			[`${path} doesn't match Opal's program ID ${OPAL_PROGRAM_ADDRESS}:`, ...mismatches].join('\n'),
		)
	}
	return config
}

// The simulator and failed RPC connections name the RPC's whole URL, where
// Helius puts its API key.
export const hideApiKey = (value: unknown) =>
	(typeof value === 'string' ? value : Bun.inspect(value)).replace(/api-key=[\w-]+/g, 'api-key=<hidden>')

// Bun reports a failed top-level `await` as an uncaught exception, so this
// hides the API key in any error a tool doesn't catch.
process.on('uncaughtException', (thrownObject) => exitWithError(hideApiKey(thrownObject)))
process.on('unhandledRejection', (reason) => exitWithError(hideApiKey(reason)))
