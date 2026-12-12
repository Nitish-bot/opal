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

const ROUTE_NAMES = ROUTE_KINDS.map((kind) => ROUTES[kind].name)

const ROUTE_REFUSAL = new RegExp(`--route must be ${ROUTE_NAMES.slice(0, -1).join(', ')} or ${ROUTE_NAMES.at(-1)}`)

type Refusal = [cause: string, specification: unknown, options: Array<string>, error: RegExp]

const getFlags = (stepNames: ReadonlyArray<StepName>) =>
	stepNames.flatMap((stepName) => {
		const { label, flags } = STEPS[stepName]
		return Object.entries<Flag>(flags).map(([flag, type]) => ({ flag, label, ...type }))
	})

// `ask` makes these checks before it reads any flag's value, so any value will do.
const getFlagOptions = ({ flag, type }: { flag: string; type: Flag['type'] }) =>
	type === 'string' ? [`--${flag}`, '1'] : [`--${flag}`]

/**
 * The table's refusals: each flag of a Step on each Route without that Step,
 * and each Route without one flag its Steps need, given the others.
 */
const getRouteFlagRefusals = () =>
	ROUTE_KINDS.flatMap((kind) => {
		const { name, steps } = ROUTES[kind]
		const routeSteps: ReadonlyArray<StepName> = steps
		const refuse = (cause: string, options: Array<string>, error: string): Refusal => [
			cause,
			VALID_SPECIFICATION,
			['--route', name, ...options],
			new RegExp(error),
		]
		const requiredFlags = getFlags(routeSteps).filter(({ required }) => required)
		const otherSteps = STEP_NAMES.filter((stepName) => !routeSteps.includes(stepName))
		return [
			...getFlags(otherSteps).map((stepFlag) => {
				const { flag, label } = stepFlag
				const error = `--${flag} is a ${label} flag, and --route ${name} has no ${label} Step`
				return refuse(`--${flag} on the ${name} Route`, getFlagOptions(stepFlag), error)
			}),
			...requiredFlags.map(({ flag, label }) => {
				const otherOptions = requiredFlags.filter((other) => other.flag !== flag).flatMap(getFlagOptions)
				const error = `--route ${name} needs --${flag}, for its ${label} Step`
				return refuse(`the ${name} Route without --${flag}`, otherOptions, error)
			}),
		]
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
		ROUTE_REFUSAL,
	],
	[
		'an unknown Route',
		VALID_SPECIFICATION,
		['--route', 'key'],
		ROUTE_REFUSAL,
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
