// Runs the workflow in CRE's simulator, which needs the `cre` CLI and a CRE
// account.
import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const PROJECT_ROOT = new URL('../..', import.meta.url).pathname

const WORKFLOW_FOLDER = 'answer-question'

const TARGET = 'local-settings'

// The workflow has one trigger, and each request transaction emits one AttemptRequested event.
const TRIGGER_INDEX = '0'
const EVENT_INDEX = '0'

type WorkflowSettings = Record<string, { 'user-workflow': { 'workflow-name': string } }>

/** The workflow name the simulator puts in report metadata. */
export const getWorkflowName = async () => {
	const settings = Bun.YAML.parse(
		await Bun.file(join(PROJECT_ROOT, WORKFLOW_FOLDER, 'workflow.yaml')).text(),
	) as WorkflowSettings
	return settings[TARGET]['user-workflow']['workflow-name']
}

/** Why the simulator can't run here, or an empty list if it can. */
export const getMissingPrerequisites = (): Array<string> => {
	if (!Bun.which('cre')) {
		return ['the `cre` CLI isn\'t on PATH; install it from https://docs.chain.link/cre']
	}
	const missing: Array<string> = []
	for (const name of ['CRE_SOLANA_PRIVATE_KEY', 'CRE_ETH_PRIVATE_KEY']) {
		if (!process.env[name]) {
			missing.push(`${name} isn't set`)
		}
	}
	if (!process.env.CRE_API_KEY && Bun.spawnSync(['cre', 'whoami']).exitCode !== 0) {
		missing.push('CRE_API_KEY isn\'t set and `cre whoami` fails; set it or run `cre login`')
	}
	return missing
}

export type SimulationInput = {
	rpcUrl: string
	config: Record<string, unknown>
	parallelApiKey: string
	transactionSignature: string
}

// The simulator ignores a Confidential HTTP request's own timeout and ends the
// call only at its Confidential HTTP limit, 90 seconds in CRE's production
// limits, so the tests lower that limit to the timeout the workflow asks for.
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
	const folder = await mkdtemp(join(tmpdir(), 'opal-workflow-'))
	const configPath = join(folder, 'config.json')
	await Bun.write(configPath, JSON.stringify(input.config))
	limitsFile ??= writeLimits()
	const limitsPath = await limitsFile
	const simulator = Bun.spawn(
		[
			'cre',
			'workflow',
			'simulate',
			WORKFLOW_FOLDER,
			'--target',
			TARGET,
			'--config',
			configPath,
			'--non-interactive',
			'--trigger-index',
			TRIGGER_INDEX,
			'--solana-tx-sig',
			input.transactionSignature,
			'--solana-event-index',
			EVENT_INDEX,
			'--broadcast',
			'--limits',
			limitsPath,
		],
		{
			cwd: PROJECT_ROOT,
			env: { ...process.env, SURFPOOL_RPC_URL: input.rpcUrl, PARALLEL_API_KEY: input.parallelApiKey },
			stdout: 'pipe',
			stderr: 'pipe',
		},
	)
	const [stdout, stderr, exitCode] = await Promise.all([
		new Response(simulator.stdout).text(),
		new Response(simulator.stderr).text(),
		simulator.exited,
	])
	return { exitCode, output: stdout + stderr }
}
