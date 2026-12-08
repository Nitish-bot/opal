// Runs the workflow in CRE's simulator against the tests' Surfpool validator,
// with a config pointing at their stub servers.
import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { simulate as runSimulator } from '../devnet/simulator'

// The target whose RPC project.yaml reads from SURFPOOL_RPC_URL.
export const TARGET = 'local-settings'

// Each request transaction the tests send emits one AttemptRequested event.
const EVENT_INDEX = 0

export type SimulationInput = {
	rpcUrl: string
	config: Record<string, unknown>
	parallelApiKey: string
	transactionSignature: string
}

/** Writes a workflow config to a new temporary file and returns its path. */
export const writeConfig = async (config: Record<string, unknown>) => {
	const path = join(await mkdtemp(join(tmpdir(), 'opal-workflow-')), 'config.json')
	await Bun.write(path, JSON.stringify(config))
	return path
}

/** Runs one Attempt-request event through the workflow, broadcasting its report. */
export const simulate = async (input: SimulationInput) => {
	return runSimulator({
		target: TARGET,
		transactionSignature: input.transactionSignature,
		eventIndex: EVENT_INDEX,
		configPath: await writeConfig(input.config),
		environment: { SURFPOOL_RPC_URL: input.rpcUrl, PARALLEL_API_KEY: input.parallelApiKey },
	})
}
