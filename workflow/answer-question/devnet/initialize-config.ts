// Initializes Opal's Config on devnet after the program is deployed, signed by
// the program's upgrade authority, which becomes the Admin. The Config trusts
// Chainlink's mock forwarder and the simulator's reports for the workflow
// named in workflow.yaml's devnet-settings target, and sets every Route's Fee
// to zero.
// Run it from workflow/answer-question with `bun run initialize-config`.
import { parseArgs } from 'node:util'
import { address, createKeyPairSignerFromBytes } from '@solana/kit'
import {
	getRpcSubscriptionsUrl,
	readKeypair,
	readWorkflowConfig,
	SIGNER_OPTIONS,
	WORKFLOW_CONFIG_OPTIONS,
} from './cli'
import { connectToSolana, initializeConfig } from './opal'
import { DEVNET_TARGET, getConfigPath, getWorkflowName } from './simulator'

const { values: options } = parseArgs({ options: { ...SIGNER_OPTIONS, ...WORKFLOW_CONFIG_OPTIONS } })

const workflowConfig = await readWorkflowConfig(options.config ?? (await getConfigPath(DEVNET_TARGET)))

const upgradeAuthority = await createKeyPairSignerFromBytes(await readKeypair(options.keypair))
const solana = connectToSolana(options.rpc, getRpcSubscriptionsUrl(options))
const treasury = await initializeConfig(
	solana,
	upgradeAuthority,
	await getWorkflowName(DEVNET_TARGET),
	address(workflowConfig.forwarderState),
)
console.log(
	`Initialized Opal's Config at ${workflowConfig.opalConfig}, with ${upgradeAuthority.address} as Admin and ${treasury} as treasury`,
)
