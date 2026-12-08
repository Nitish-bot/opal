// Initializes Opal's Config on devnet after the program is deployed, signed by
// the program's upgrade authority, which becomes the Admin. The Config trusts
// Chainlink's mock forwarder and the simulator's reports for the workflow
// named in workflow.yaml's devnet-settings target, and sets a Fee of zero. Run
// it from workflow/answer-question with `bun run initialize-config`.
import { parseArgs } from 'node:util'
import { createKeyPairSignerFromBytes } from '@solana/kit'
import devnetConfig from '../config.devnet.json'
import { findConfigPda } from '../opal-client'
import { readKeypair, SIGNER_OPTIONS } from './cli'
import { connectToSolana, initializeConfig } from './opal'
import { getWorkflowName } from './simulator'

const TARGET = 'devnet-settings'

const { values: options } = parseArgs({ options: SIGNER_OPTIONS })

const upgradeAuthority = await createKeyPairSignerFromBytes(await readKeypair(options.keypair))
const solana = connectToSolana(options.rpc, options['rpc-subscriptions'])
const treasury = await initializeConfig(solana, upgradeAuthority, await getWorkflowName(TARGET))
const [config] = await findConfigPda()
console.log(`Initialized Opal's Config at ${config}, with ${upgradeAuthority.address} as Admin and ${treasury} as treasury`)
if (config !== devnetConfig.opalConfig) {
	console.error(`config.devnet.json names ${devnetConfig.opalConfig} as the Config; change it to ${config}`)
	process.exit(1)
}
