import { test } from 'node:test'
import assert from 'node:assert'
import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import devnetConfig from '../config.devnet.json'

const INITIALIZE_CONFIG_PATH = new URL('../devnet/initialize-config.ts', import.meta.url).pathname

// Any address other than the forwarder's authority for Opal.
const STALE_FORWARDER_AUTHORITY = '11111111111111111111111111111111'

test('the devnet tooling refuses a workflow config whose forwarder authority is stale', async () => {
	const configPath = join(await mkdtemp(join(tmpdir(), 'opal-workflow-')), 'config.json')
	await Bun.write(configPath, JSON.stringify({ ...devnetConfig, forwarderAuthority: STALE_FORWARDER_AUTHORITY }))
	// The refusal comes before the tool reads a keypair or connects.
	const initializeConfig = Bun.spawn(['bun', INITIALIZE_CONFIG_PATH, '--config', configPath], {
		stdout: 'pipe',
		stderr: 'pipe',
	})
	const [stderr, exitCode] = await Promise.all([new Response(initializeConfig.stderr).text(), initializeConfig.exited])
	assert.equal(exitCode, 1)
	assert.ok(
		stderr.includes(`forwarderAuthority is ${STALE_FORWARDER_AUTHORITY}; change it to ${devnetConfig.forwarderAuthority}`),
		stderr,
	)
	assert.ok(!stderr.includes('opalConfig'), stderr)
})
