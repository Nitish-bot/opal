// Runs the workflow in CRE's simulator, which needs the `cre` CLI and a CRE
// account.
import { join } from 'node:path'

const PROJECT_ROOT = new URL('../..', import.meta.url).pathname

const WORKFLOW_FOLDER = 'answer-question'

// The workflow has one trigger.
const TRIGGER_INDEX = '0'

type WorkflowSettings = Record<string, { 'user-workflow': { 'workflow-name': string } }>

/** The workflow name the simulator puts in report metadata when it runs `target`. */
export const getWorkflowName = async (target: string) => {
	const settings = Bun.YAML.parse(
		await Bun.file(join(PROJECT_ROOT, WORKFLOW_FOLDER, 'workflow.yaml')).text(),
	) as WorkflowSettings
	return settings[target]['user-workflow']['workflow-name']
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

export type Simulation = {
	// A target in workflow.yaml and project.yaml.
	target: string
	transactionSignature: string
	// The event's position among every `Program data:` log line in the
	// transaction, from any program.
	eventIndex: number
	// Override the target's config and CRE's production limits.
	configPath?: string
	limitsPath?: string
	environment?: Record<string, string>
}

/**
 * Runs the workflow for one Attempt-request event and broadcasts its report.
 * Returns the simulator's exit code and its output, which holds the run's logs.
 */
export const simulate = async (simulation: Simulation) => {
	const simulator = Bun.spawn(
		[
			'cre',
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
			...(simulation.limitsPath ? ['--limits', simulation.limitsPath] : []),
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
