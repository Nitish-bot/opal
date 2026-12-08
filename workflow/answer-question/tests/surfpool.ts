// A local Surfpool validator forked from devnet, so Chainlink's mock forwarder
// and devnet USDC are there, with Opal deployed to it.
import type { Subprocess } from 'bun'
import type { Address } from '@solana/kit'

const OPAL_PROGRAM_PATH = new URL('../../../anchor/target/deploy/opal.so', import.meta.url).pathname

// Surfpool's RPC accepts requests of up to 5 MB; hex doubles the bytes.
const PROGRAM_CHUNK_LENGTH = 1024 * 1024

const STARTUP_TIMEOUT_MILLISECONDS = 60_000

const STARTUP_POLL_MILLISECONDS = 500

export type Surfpool = {
	url: string
	webSocketUrl: string
	call: (method: string, params: Array<unknown>) => Promise<unknown>
	stop: () => void
}

export const getFreePort = (): number => {
	const server = Bun.serve({ port: 0, fetch: () => new Response() })
	const port = server.port
	server.stop(true)
	if (port === undefined) {
		throw new Error('No free port')
	}
	return port
}

export const startSurfpool = async (): Promise<Surfpool> => {
	const port = getFreePort()
	const webSocketPort = getFreePort()
	const url = `http://127.0.0.1:${port}`
	const validator: Subprocess = Bun.spawn(
		[
			'surfpool',
			'start',
			'--network',
			'devnet',
			'--ci',
			'--no-deploy',
			// `anchor build` compiles Opal for SBPF v3, which Surfpool 1.4 leaves
			// off by default: without it, Opal's instructions succeed without
			// running.
			'--features-all',
			'--port',
			String(port),
			'--ws-port',
			String(webSocketPort),
		],
		{ stdout: 'ignore', stderr: 'inherit' },
	)

	const call = async (method: string, params: Array<unknown>) => {
		const response = await fetch(url, {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
		})
		const body = (await response.json()) as { result?: unknown; error?: { message: string } }
		if (body.error) {
			throw new Error(`${method} failed: ${body.error.message}`)
		}
		return body.result
	}

	const startedAt = Date.now()
	while (true) {
		try {
			await call('getHealth', [])
			break
		} catch {
			if (Date.now() - startedAt > STARTUP_TIMEOUT_MILLISECONDS) {
				validator.kill()
				throw new Error(`Surfpool didn't answer at ${url}`)
			}
			await Bun.sleep(STARTUP_POLL_MILLISECONDS)
		}
	}
	return { url, webSocketUrl: `ws://127.0.0.1:${webSocketPort}`, call, stop: () => validator.kill() }
}

/**
 * Deploys the program `anchor build` compiled, with the given upgrade
 * authority. Surfpool never fetches Opal or any account it owns from devnet,
 * so devnet's Config and Questions stay out of the tests.
 */
export const deployOpal = async (surfpool: Surfpool, programId: Address, upgradeAuthority: Address) => {
	const programFile = Bun.file(OPAL_PROGRAM_PATH)
	if (!(await programFile.exists())) {
		throw new Error(`${OPAL_PROGRAM_PATH} is missing: run \`anchor build\` in anchor/ first`)
	}
	await surfpool.call('surfnet_offlineAccount', [programId, { includeOwnedAccounts: true }])
	const program = new Uint8Array(await programFile.arrayBuffer())
	for (let offset = 0; offset < program.length; offset += PROGRAM_CHUNK_LENGTH) {
		const chunk = program.subarray(offset, offset + PROGRAM_CHUNK_LENGTH)
		await surfpool.call('surfnet_writeProgram', [
			programId,
			Buffer.from(chunk).toString('hex'),
			offset,
			upgradeAuthority,
		])
	}
}

/** Moves the validator's clock to a Unix timestamp, in seconds. */
export const setClock = (surfpool: Surfpool, unixTimestamp: bigint) =>
	surfpool.call('surfnet_timeTravel', [{ absoluteTimestamp: Number(unixTimestamp) * 1000 }])
