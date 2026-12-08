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

// The simulator ignores a Confidential HTTP request's own timeout and ends a
// call at 30 seconds, or at the limits file's Confidential HTTP timeout if that
// is lower, so the tests lower it to the timeout the workflow asks for.
const CONFIDENTIAL_HTTP_TIMEOUT = '10s'

type Limits = { ConfidentialHTTP: Record<string, string> }

/**
 * Writes CRE's production limits with the lower Confidential HTTP timeout and
 * returns the file's path. A limits file replaces every default rather than
 * adding to them, so it starts from the exported production limits.
 */
const writeLimits = async () => {
	const exported = Bun.spawnSync(['cre', 'workflow', 'limits', 'export'])
	if (exported.exitCode !== 0) {
		throw new Error(`cre workflow limits export failed: ${exported.stderr.toString()}`)
	}
	const limits = JSON.parse(exported.stdout.toString()) as Limits
	limits.ConfidentialHTTP.ConnectionTimeout = CONFIDENTIAL_HTTP_TIMEOUT
	const path = join(await mkdtemp(join(tmpdir(), 'opal-limits-')), 'limits.json')
	await Bun.write(path, JSON.stringify(limits))
	return path
}

// Every simulation uses the same limits, so they are exported once per test process.
let limitsFile: Promise<string> | undefined

/** Runs one Attempt-request event through the workflow, broadcasting its report. */
export const simulate = async (input: SimulationInput) => {
	limitsFile ??= writeLimits()
	return runSimulator({
		target: TARGET,
		transactionSignature: input.transactionSignature,
		eventIndex: EVENT_INDEX,
		configPath: await writeConfig(input.config),
		limitsPath: await limitsFile,
		environment: { SURFPOOL_RPC_URL: input.rpcUrl, PARALLEL_API_KEY: input.parallelApiKey },
	})
}
