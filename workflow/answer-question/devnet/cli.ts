// Command-line options the devnet tools share, and the workflow config they read.
import { join } from 'node:path'
import { type Address, address, isAddress } from '@solana/kit'
import opalIdl from '../../../anchor/idls/opal.json'
import type devnetConfig from '../config.devnet.json'
import { OPAL_PROGRAM_ADDRESS } from '../opal-client'
import { deriveWorkflowAddresses } from './addresses'
import { DEVNET_TARGET, getConfigPath } from './simulator'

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

const ADDRESS_FIELDS = ['opalConfig', 'forwarderState', 'forwarderAuthority'] as const

type AddressField = (typeof ADDRESS_FIELDS)[number]

export type WorkflowConfig = Omit<typeof devnetConfig, AddressField> & Record<AddressField, Address>

/**
 * Reads the workflow config at `configPath`, or else the one workflow.yaml
 * names for `target`. Exits, naming each field to change and the value it
 * should hold, if an address in it isn't one or doesn't match Opal's program
 * ID.
 */
export const readCheckedWorkflowConfig = async (
	target = DEVNET_TARGET,
	configPath?: string,
): Promise<WorkflowConfig> => {
	// Codama writes the program ID into the client, so a client generated
	// before a redeploy under a new program ID would derive the old addresses.
	if (OPAL_PROGRAM_ADDRESS !== opalIdl.address) {
		exitWithError(
			`opal-client is generated for program ${OPAL_PROGRAM_ADDRESS}, but anchor/idls/opal.json names ${opalIdl.address}; run \`bun run generate-client\` and \`bun run generate-bindings\``,
		)
	}
	const path = configPath ?? (await getConfigPath(target))
	const config = (await Bun.file(path).json()) as typeof devnetConfig
	const exitNaming = (refusals: Array<string>) =>
		exitWithError(
			[`${path} doesn't hold the addresses for Opal's program ID ${OPAL_PROGRAM_ADDRESS}:`, ...refusals].join('\n'),
		)

	const malformedFields = ADDRESS_FIELDS.filter((field) => !isAddress(config[field]))
	if (malformedFields.length > 0) {
		exitNaming(malformedFields.map((field) => `  ${field} is ${config[field]}, which isn't an address`))
	}
	const workflowConfig: WorkflowConfig = {
		...config,
		opalConfig: address(config.opalConfig),
		forwarderState: address(config.forwarderState),
		forwarderAuthority: address(config.forwarderAuthority),
	}
	const derivedAddresses = await deriveWorkflowAddresses(workflowConfig.forwarderState)
	const mismatchedFields = (Object.keys(derivedAddresses) as Array<keyof typeof derivedAddresses>).filter(
		(field) => workflowConfig[field] !== derivedAddresses[field],
	)
	if (mismatchedFields.length > 0) {
		exitNaming(
			mismatchedFields.map(
				(field) => `  ${field} is ${workflowConfig[field]}; change it to ${derivedAddresses[field]}`,
			),
		)
	}
	return workflowConfig
}

// The simulator and failed RPC connections name the RPC's whole URL, where
// Helius puts its API key.
export const hideApiKey = (value: unknown) =>
	(typeof value === 'string' ? value : Bun.inspect(value)).replace(/api-key=[\w-]+/g, 'api-key=<hidden>')

// Bun reports a failed top-level `await` as an uncaught exception, so this
// hides the API key in any error a tool doesn't catch.
process.on('uncaughtException', (thrownObject) => exitWithError(hideApiKey(thrownObject)))
process.on('unhandledRejection', (reason) => exitWithError(hideApiKey(reason)))
