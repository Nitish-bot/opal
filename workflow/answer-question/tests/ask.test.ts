import { test } from 'node:test'
import assert from 'node:assert'
import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const ASK_PATH = new URL('../devnet/ask.ts', import.meta.url).pathname

test('the devnet tooling refuses a Specification that breaks the rules, before uploading it', async () => {
	const path = join(await mkdtemp(join(tmpdir(), 'opal-specification-')), 'specification.json')
	await Bun.write(
		path,
		JSON.stringify({ version: 1, title: 'Will it rain?', outcomes: [{ name: 'Yes' }, { name: ' yes ' }], rules: '' }),
	)
	const ask = Bun.spawn(['bun', ASK_PATH, path], { stdout: 'pipe', stderr: 'pipe' })
	const [stderr, exitCode] = await Promise.all([new Response(ask.stderr).text(), ask.exited])
	assert.equal(exitCode, 1)
	assert.match(stderr, /rules check: outcomes: Outcome names must be unique/)
})
