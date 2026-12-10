import { test } from 'node:test'
import assert from 'node:assert'
import devnetConfig from '../config.devnet.json'
import { writeConfig } from './simulate'

const INITIALIZE_CONFIG_PATH = new URL('../devnet/initialize-config.ts', import.meta.url).pathname

// The forwarder's authority for Opal under another program ID.
const STALE_FORWARDER_AUTHORITY = '11111111111111111111111111111111'

test('the devnet tooling refuses a workflow config whose forwarder authority is stale', async () => {
	const configPath = await writeConfig({ ...devnetConfig, forwarderAuthority: STALE_FORWARDER_AUTHORITY })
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
