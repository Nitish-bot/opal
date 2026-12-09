// Initializes Opal's Config on devnet after the program is deployed, signed by
// the program's upgrade authority, which becomes the Admin. The Config trusts
// Chainlink's mock forwarder and the simulator's reports for the workflow
// named in workflow.yaml's devnet-settings target, and sets every Route's Fee
// to zero.
// Run it from workflow/answer-question with `bun run initialize-config`.
import { parseArgs } from 'node:util'
import { createKeyPairSignerFromBytes } from '@solana/kit'
import devnetConfig from '../config.devnet.json'
import { findConfigPda } from '../opal-client'
import { exitWithError, getRpcSubscriptionsUrl, readKeypair, SIGNER_OPTIONS } from './cli'
import { connectToSolana, initializeConfig } from './opal'
import { getWorkflowName } from './simulator'

const TARGET = 'devnet-settings'

const { values: options } = parseArgs({ options: SIGNER_OPTIONS })

// The Config's address comes from Opal's program ID alone. The workflow reads
// it from config.devnet.json, so a mismatch would leave the workflow reading
// an account that isn't Opal's Config.
const [config] = await findConfigPda()
if (config !== devnetConfig.opalConfig) {
	exitWithError(`config.devnet.json names ${devnetConfig.opalConfig} as the Config; change it to ${config}`)
}

const upgradeAuthority = await createKeyPairSignerFromBytes(await readKeypair(options.keypair))
const solana = connectToSolana(options.rpc, getRpcSubscriptionsUrl(options))
const treasury = await initializeConfig(solana, upgradeAuthority, await getWorkflowName(TARGET))
console.log(`Initialized Opal's Config at ${config}, with ${upgradeAuthority.address} as Admin and ${treasury} as treasury`)
