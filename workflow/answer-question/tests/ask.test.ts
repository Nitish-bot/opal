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

const ASK_PATH = new URL('../devnet/ask.ts', import.meta.url).pathname

// Any valid addresses: no refusal gets as far as using them.
const REVIEWER = '11111111111111111111111111111111'
const ATTESTER = '11111111111111111111111111111111'

const VALID_SPECIFICATION = { version: 1, title: 'Will it rain?', outcomes: [{ name: 'Yes' }, { name: 'No' }], rules: '' }

/** Runs `ask` on a file holding `specification`, and returns its exit code and error output. */
const runAsk = async (specification: unknown, options: Array<string> = []) => {
	const path = join(await mkdtemp(join(tmpdir(), 'opal-specification-')), 'specification.json')
	await Bun.write(path, JSON.stringify(specification))
	const ask = Bun.spawn(['bun', ASK_PATH, path, ...options], { stdout: 'pipe', stderr: 'pipe' })
	const [stderr, exitCode] = await Promise.all([new Response(ask.stderr).text(), ask.exited])
	return { exitCode, stderr }
}

// Each refusal happens before `ask` reads a keypair or uploads anything.
const refusals: Array<[string, unknown, Array<string>, RegExp]> = [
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
	...[['--reviewer', REVIEWER], ['--reviewer-can-overrule'], ['--review-window', '3600']].map(
		(reviewOption): [string, unknown, Array<string>, RegExp] => [
			`${reviewOption[0]} on the Independent panel`,
			VALID_SPECIFICATION,
			['--route', 'independent-panel', ...reviewOption],
			/--reviewer, --reviewer-can-overrule and --review-window need --route reviewed-panel/,
		],
	),
	[
		'the Reviewed panel without a Reviewer',
		VALID_SPECIFICATION,
		['--route', 'reviewed-panel', '--reviewer-can-overrule', '--review-window', '3600'],
		/--route reviewed-panel needs --reviewer/,
	],
	[
		'the Trusted attester without an Attester',
		VALID_SPECIFICATION,
		['--route', 'trusted-attester'],
		/--route trusted-attester needs --attester/,
	],
	...[
		['--attempt-interval', '3600'],
		['--minimum-confidence', '90'],
		['--reviewer', REVIEWER],
		['--reviewer-can-overrule'],
		['--review-window', '3600'],
	].map((flag): [string, unknown, Array<string>, RegExp] => [
		`${flag[0]} on the Trusted attester`,
		VALID_SPECIFICATION,
		['--route', 'trusted-attester', '--attester', ATTESTER, ...flag],
		/--route trusted-attester takes no Panel or Review flags/,
	]),
	...['independent-panel', 'reviewed-panel'].map((route): [string, unknown, Array<string>, RegExp] => [
		`--attester on ${route}`,
		VALID_SPECIFICATION,
		['--route', route, '--reviewer', REVIEWER, '--attester', ATTESTER],
		/--attester needs --route trusted-attester/,
	]),
]

for (const [cause, specification, options, error] of refusals) {
	test(`the devnet tooling refuses ${cause}`, async () => {
		const { exitCode, stderr } = await runAsk(specification, options)
		assert.equal(exitCode, 1)
		assert.match(stderr, error)
	})
}
