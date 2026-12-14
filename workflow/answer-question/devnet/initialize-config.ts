// Initializes Opal's Config on devnet after the program is deployed, signed by
// the program's upgrade authority, which becomes the Admin. The Config trusts
// Chainlink's mock forwarder and the simulator's reports for the workflow
// named in workflow.yaml's devnet-settings target. It also creates every
// Route's account, with a Fee of zero.
// Run it from workflow/answer-question with `bun run initialize-config`.
import { parseArgs } from 'node:util'
import { createKeyPairSignerFromBytes } from '@solana/kit'
import {
	getRpcSubscriptionsUrl,
	readKeypair,
	readCheckedWorkflowConfig,
	SIGNER_OPTIONS,
	WORKFLOW_CONFIG_OPTIONS,
} from './cli'
import { connectToSolana, initializeConfig } from './opal'
import { DEVNET_TARGET, getWorkflowName } from './simulator'

const { values: options } = parseArgs({ options: { ...SIGNER_OPTIONS, ...WORKFLOW_CONFIG_OPTIONS } })

const workflowConfig = await readCheckedWorkflowConfig(DEVNET_TARGET, options.config)

const upgradeAuthority = await createKeyPairSignerFromBytes(await readKeypair(options.keypair))
const solana = connectToSolana(options.rpc, getRpcSubscriptionsUrl(options))
const treasury = await initializeConfig(
	solana,
	upgradeAuthority,
	await getWorkflowName(DEVNET_TARGET),
	workflowConfig.forwarderState,
)
console.log(
	`Initialized Opal's Config at ${workflowConfig.opalConfig} with ${upgradeAuthority.address} as Admin, ${treasury} as treasury, Panel members parallel-decisions (default) and exa-decisions, and every Route's account with a Fee of zero`,
)
