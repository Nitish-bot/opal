// Command-line options the devnet tools share.
import { join } from 'node:path'

// workflow/.env names the RPC, since a provider's URL holds an API key, and the
// package scripts load that file.
const rpcUrl = Bun.env.DEVNET_RPC_URL || 'https://api.devnet.solana.com'

export const CONNECTION_OPTIONS = {
	rpc: { type: 'string', default: rpcUrl },
	'rpc-subscriptions': { type: 'string', default: rpcUrl.replace(/^http/, 'ws') },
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
