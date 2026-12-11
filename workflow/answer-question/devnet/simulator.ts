// Runs the workflow in CRE's simulator, which needs Opal's fork of the CRE CLI
// and a CRE account.
// Unprefixed: with the devnet tools' dependencies, which bring several copies
// of @types/node, `tsc -p devnet` types `node:fs/promises` and `node:os`
// imports as `never`.
import { mkdtemp } from 'fs/promises'
import { tmpdir } from 'os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const PROJECT_ROOT = fileURLToPath(new URL('../..', import.meta.url))

// The build of the fork's commit that the `cre-cli` submodule pins, which the
// package scripts make with `bun run build-cli`. A `cre` on PATH may be the
// official CLI or another build of the fork.
const CRE = fileURLToPath(new URL('../../../cre-cli/cre', import.meta.url))

const WORKFLOW_FOLDER = 'answer-question'

// The workflow has one trigger.
const TRIGGER_INDEX = '0'

// The target in workflow.yaml and project.yaml for Opal on devnet.
export const DEVNET_TARGET = 'devnet-settings'

type WorkflowTarget = {
	'user-workflow': { 'workflow-name': string }
	'workflow-artifacts': { 'config-path': string }
}

const readWorkflowTarget = async (target: string) => {
	const targets = Bun.YAML.parse(
		await Bun.file(join(PROJECT_ROOT, WORKFLOW_FOLDER, 'workflow.yaml')).text(),
	) as Record<string, WorkflowTarget>
	return targets[target]
}

/** The workflow name the simulator puts in report metadata when it runs `target`. */
export const getWorkflowName = async (target: string) =>
	(await readWorkflowTarget(target))['user-workflow']['workflow-name']

/** The path of the workflow config the simulator reads when it runs `target`. */
export const getConfigPath = async (target: string) =>
	join(PROJECT_ROOT, WORKFLOW_FOLDER, (await readWorkflowTarget(target))['workflow-artifacts']['config-path'])

/** Why the simulator can't run here, or an empty list if it can. */
export const getMissingPrerequisites = (): Array<string> => {
	if (!Bun.which(CRE)) {
		return ['the CRE CLI fork isn\'t built; run `git submodule update --init`, then `bun run build-cli`']
	}
	const missing: Array<string> = []
	for (const name of ['CRE_SOLANA_PRIVATE_KEY', 'CRE_ETH_PRIVATE_KEY']) {
		if (!process.env[name]) {
			missing.push(`${name} isn't set`)
		}
	}
	if (!process.env.CRE_API_KEY && Bun.spawnSync([CRE, 'whoami']).exitCode !== 0) {
		missing.push('CRE_API_KEY isn\'t set and `cre whoami` fails; set it or run `bun run cre login`')
	}
	return missing
}

// The simulator ignores a Confidential HTTP request's own timeout and ends a
// call at 30 seconds, or at the limits file's Confidential HTTP timeout if that
// is lower, so every run lowers it to the timeout the workflow asks for,
// `DECISIONS_TIMEOUT` in decisions.ts, as a DON would honour it.
const CONFIDENTIAL_HTTP_TIMEOUT = '25s'

type Limits = { ConfidentialHTTP: Record<string, string> }

/**
 * Writes CRE's production limits with the lower Confidential HTTP timeout and
 * returns the file's path. A limits file replaces every default rather than
 * adding to them, so it starts from the exported production limits.
 */
const writeLimits = async () => {
	const exported = Bun.spawnSync([CRE, 'workflow', 'limits', 'export'])
	if (exported.exitCode !== 0) {
		throw new Error(`cre workflow limits export failed: ${exported.stderr.toString()}`)
	}
	const limits = JSON.parse(exported.stdout.toString()) as Limits
	limits.ConfidentialHTTP.ConnectionTimeout = CONFIDENTIAL_HTTP_TIMEOUT
	const path = join(await mkdtemp(join(tmpdir(), 'opal-limits-')), 'limits.json')
	await Bun.write(path, JSON.stringify(limits))
	return path
}

// Every simulation uses the same limits, so they are exported once per process.
let limitsFile: Promise<string> | undefined

export type Simulation = {
	// A target in workflow.yaml and project.yaml.
	target: string
	transactionSignature: string
	// The event's position among every `Program data:` log line in the
	// transaction, from any program.
	eventIndex: number
	// Overrides the target's config.
	configPath?: string
	environment?: Record<string, string>
}

/**
 * Runs the workflow for one Attempt-request event and broadcasts its report.
 * Returns the simulator's exit code and its output, which holds the run's logs.
 */
export const simulate = async (simulation: Simulation) => {
	limitsFile ??= writeLimits()
	const simulator = Bun.spawn(
		[
			CRE,
			'workflow',
			'simulate',
			WORKFLOW_FOLDER,
			'--target',
			simulation.target,
			...(simulation.configPath ? ['--config', simulation.configPath] : []),
			'--non-interactive',
			'--trigger-index',
			TRIGGER_INDEX,
			'--solana-tx-sig',
			simulation.transactionSignature,
			'--solana-event-index',
			String(simulation.eventIndex),
			'--broadcast',
			'--limits',
			await limitsFile,
			// The CLI reads workflow/.env by default, and its values override the
			// environment, so the tests' own API key would lose to a developer's
			// real one. Every caller passes what the simulator needs in the
			// environment: the package scripts load workflow/.env for the runner.
			'--env',
			'/dev/null',
		],
		{
			cwd: PROJECT_ROOT,
			env: { ...process.env, ...simulation.environment },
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
