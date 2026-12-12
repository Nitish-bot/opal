import { test } from 'node:test'
import assert from 'node:assert'
import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
	MAX_ATTEMPT_INTERVAL,
	MAX_DEADLINE_AFTER_ASK_TIME,
	MAX_MINIMUM_CONFIDENCE,
	MAX_REVIEW_WINDOW,
	MAX_SPECIFICATION_LENGTH,
	MIN_ATTEMPT_INTERVAL,
	MIN_DEADLINE_AFTER_ASK_TIME,
	MIN_MINIMUM_CONFIDENCE,
	MIN_REVIEW_WINDOW,
} from '../opal-client'
import { type Flag, ROUTE_KINDS, ROUTES, STEP_NAMES, type StepName, STEPS } from '../devnet/routes'

const ASK_PATH = new URL('../devnet/ask.ts', import.meta.url).pathname

// Any valid address: no refusal gets as far as using it.
const REVIEWER = '11111111111111111111111111111111'

const VALID_SPECIFICATION = { version: 1, title: 'Will it rain?', outcomes: [{ name: 'Yes' }, { name: 'No' }], rules: '' }

/** Runs `ask` on a file holding `specification`, and returns its exit code and error output. */
const runAsk = async (specification: unknown, options: Array<string> = []) => {
	const path = join(await mkdtemp(join(tmpdir(), 'opal-specification-')), 'specification.json')
	await Bun.write(path, JSON.stringify(specification))
	const ask = Bun.spawn(['bun', ASK_PATH, path, ...options], { stdout: 'pipe', stderr: 'pipe' })
	const [stderr, exitCode] = await Promise.all([new Response(ask.stderr).text(), ask.exited])
	return { exitCode, stderr }
}

type Refusal = [cause: string, specification: unknown, options: Array<string>, error: RegExp]

/**
 * The refusals of the table of Routes and Steps: each flag of a Step on each
 * Route without that Step, and each Route without a flag its Steps need, given
 * the rest. `ask` makes both checks before it reads any flag's value, so any
 * value will do.
 */
const getRouteFlagRefusals = () =>
	ROUTE_KINDS.flatMap((kind) => {
		const { name, steps } = ROUTES[kind]
		const routeSteps: ReadonlyArray<StepName> = steps
		const getFlags = (stepName: StepName) => Object.entries<Flag>(STEPS[stepName].flags)
		const getFlagOptions = (flag: string, { type }: Flag) => (type === 'string' ? [`--${flag}`, '1'] : [`--${flag}`])
		const requiredFlags = routeSteps.flatMap((stepName) => getFlags(stepName).filter(([, { required }]) => required))
		return STEP_NAMES.flatMap((stepName) => {
			const { title } = STEPS[stepName]
			return getFlags(stepName).flatMap(([flag, flagType]): Array<Refusal> => {
				if (!routeSteps.includes(stepName)) {
					return [
						[
							`--${flag} on the ${name} Route`,
							VALID_SPECIFICATION,
							['--route', name, ...getFlagOptions(flag, flagType)],
							new RegExp(`--${flag} is a ${title} flag, and --route ${name} has no ${title} Step`),
						],
					]
				}
				if (flagType.required) {
					const otherRequiredOptions = requiredFlags
						.filter(([requiredFlag]) => requiredFlag !== flag)
						.flatMap(([requiredFlag, requiredType]) => getFlagOptions(requiredFlag, requiredType))
					return [
						[
							`the ${name} Route without --${flag}`,
							VALID_SPECIFICATION,
							['--route', name, ...otherRequiredOptions],
							new RegExp(`--route ${name} needs --${flag}, for its ${title} Step`),
						],
					]
				}
				return []
			})
		})
	})

// Each refusal happens before `ask` reads a keypair or uploads anything.
const refusals: Array<Refusal> = [
	[
		'a Specification that breaks the rules',
		{ ...VALID_SPECIFICATION, outcomes: [{ name: 'Yes' }, { name: ' yes ' }] },
		[],
		/rules check: outcomes: Outcome names must be unique/,
	],
	[
		'a Title over 200 characters',
		{ ...VALID_SPECIFICATION, title: 'R'.repeat(201) },
		[],
		/rules check: title: Must be at most 200 characters/,
	],
	[
		`a Specification over ${MAX_SPECIFICATION_LENGTH} bytes`,
		{ ...VALID_SPECIFICATION, rules: 'x'.repeat(MAX_SPECIFICATION_LENGTH) },
		[],
		new RegExp(`byte length check: the file is \\d+ bytes, over Opal's ${MAX_SPECIFICATION_LENGTH}`),
	],
	[
		'an Ask time in the past',
		VALID_SPECIFICATION,
		['--route', 'independent-panel', '--ask-time', '2020-01-01T00:00:00Z'],
		/--ask-time is in the past/,
	],
	[
		'a Deadline at the Ask time',
		VALID_SPECIFICATION,
		['--route', 'independent-panel', '--ask-time', '2100-01-01T00:00:00Z', '--deadline', '2100-01-01T00:00:00Z'],
		new RegExp(
			`The Deadline must be from ${MIN_DEADLINE_AFTER_ASK_TIME} to ${MAX_DEADLINE_AFTER_ASK_TIME} seconds after the Ask time`,
		),
	],
	[
		'an Attempt interval over the maximum',
		VALID_SPECIFICATION,
		['--route', 'independent-panel', '--attempt-interval', String(MAX_ATTEMPT_INTERVAL + 1n)],
		new RegExp(`--attempt-interval must be a whole number from ${MIN_ATTEMPT_INTERVAL} to ${MAX_ATTEMPT_INTERVAL}`),
	],
	[
		'a Review window over the maximum',
		VALID_SPECIFICATION,
		['--route', 'reviewed-panel', '--reviewer', REVIEWER, '--review-window', String(MAX_REVIEW_WINDOW + 1n)],
		new RegExp(`--review-window must be a whole number from ${MIN_REVIEW_WINDOW} to ${MAX_REVIEW_WINDOW}`),
	],
	[
		'a missing Route',
		VALID_SPECIFICATION,
		[],
		/--route must be independent-panel, reviewed-panel or trusted-attester/,
	],
	[
		'an unknown Route',
		VALID_SPECIFICATION,
		['--route', 'key'],
		/--route must be independent-panel, reviewed-panel or trusted-attester/,
	],
	[
		'a minimum confidence that is not a whole number',
		VALID_SPECIFICATION,
		['--route', 'independent-panel', '--minimum-confidence', '67.9'],
		new RegExp(`--minimum-confidence must be a whole number from ${MIN_MINIMUM_CONFIDENCE} to ${MAX_MINIMUM_CONFIDENCE}`),
	],
	[
		'a Reviewer that is not an address',
		VALID_SPECIFICATION,
		['--route', 'reviewed-panel', '--reviewer', 'alice'],
		/--reviewer must be an address/,
	],
	...getRouteFlagRefusals(),
]

for (const [cause, specification, options, error] of refusals) {
	test(`the devnet tooling refuses ${cause}`, async () => {
		const { exitCode, stderr } = await runAsk(specification, options)
		assert.equal(exitCode, 1)
		assert.match(stderr, error)
	})
}
