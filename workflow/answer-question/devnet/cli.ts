// Command-line options the devnet tools share.
import { join } from 'node:path'

export const CONNECTION_OPTIONS = {
	rpc: { type: 'string', default: 'https://api.devnet.solana.com' },
	'rpc-subscriptions': { type: 'string', default: 'wss://api.devnet.solana.com' },
} as const

export const SIGNER_OPTIONS = {
	...CONNECTION_OPTIONS,
	// A keypair file in the Solana CLI's format.
	keypair: { type: 'string', default: join(Bun.env.HOME ?? '', '.config', 'solana', 'id.json') },
} as const

/** Reads a keypair file in the Solana CLI's format, a JSON array of its 64 bytes. */
export const readKeypair = async (path: string) => new Uint8Array(await Bun.file(path).json())

/** Prints why the command can't go on, and exits. */
export const exitWithError = (message: string): never => {
	console.error(message)
	process.exit(1)
}
