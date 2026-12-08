// Vetoes a Question on devnet, signed by its Reviewer. Run it from
// workflow/answer-question with `bun run veto <question> [--keypair <path>]`.
import { parseArgs } from 'node:util'
import { address, createKeyPairSignerFromBytes } from '@solana/kit'
import { getVetoInstruction } from '../opal-client'
import { exitWithError, getRpcSubscriptionsUrl, readKeypair, SIGNER_OPTIONS } from './cli'
import { connectToSolana } from './opal'

const { values: options, positionals } = parseArgs({ allowPositionals: true, options: SIGNER_OPTIONS })

if (positionals.length !== 1) {
	exitWithError('Usage: bun run veto <question> [--keypair <path>]')
}
const reviewer = await createKeyPairSignerFromBytes(await readKeypair(options.keypair))
const solana = connectToSolana(options.rpc, getRpcSubscriptionsUrl(options))
const signature = await solana.sendTransaction(reviewer, [
	getVetoInstruction({ reviewer, question: address(positionals[0]) }),
])
console.log(`Vetoed in transaction ${signature}`)
