import { test } from 'node:test'
import assert from 'node:assert'
import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const ASK_PATH = new URL('../devnet/ask.ts', import.meta.url).pathname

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
		'a Specification over 5,000 bytes',
		{ ...VALID_SPECIFICATION, rules: 'x'.repeat(5000) },
		[],
		/byte length check: the file is \d+ bytes, over Opal's 5000/,
	],
	[
		'a minimum confidence that is not a whole number',
		VALID_SPECIFICATION,
		['--minimum-confidence', '67.9'],
		/--minimum-confidence must be a whole number from 51 to 100/,
	],
	[
		'Overrule permission without a Reviewer',
		VALID_SPECIFICATION,
		['--reviewer-can-overrule'],
		/--reviewer-can-overrule and --review-window need --reviewer/,
	],
	[
		'a Review window without a Reviewer',
		VALID_SPECIFICATION,
		['--review-window', '3600'],
		/--reviewer-can-overrule and --review-window need --reviewer/,
	],
]

for (const [cause, specification, options, error] of refusals) {
	test(`the devnet tooling refuses ${cause}`, async () => {
		const { exitCode, stderr } = await runAsk(specification, options)
		assert.equal(exitCode, 1)
		assert.match(stderr, error)
	})
}
