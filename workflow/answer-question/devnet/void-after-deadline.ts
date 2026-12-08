// Gives each Pending Question given a Void Answer on devnet, once its Deadline
// has passed. Anyone can sign. Run it from workflow/answer-question with
// `bun run void-after-deadline <question>...`.
import { parseArgs } from 'node:util'
import { address, createKeyPairSignerFromBytes } from '@solana/kit'
import { getVoidAfterDeadlineInstruction } from '../opal-client'
import { exitWithError, getRpcSubscriptionsUrl, readKeypair, SIGNER_OPTIONS } from './cli'
import { connectToSolana } from './opal'

const { values: options, positionals } = parseArgs({ allowPositionals: true, options: SIGNER_OPTIONS })

if (positionals.length === 0) {
	exitWithError('Usage: bun run void-after-deadline <question>... [--keypair <path>]')
}
const payer = await createKeyPairSignerFromBytes(await readKeypair(options.keypair))
const solana = connectToSolana(options.rpc, getRpcSubscriptionsUrl(options))
const signature = await solana.sendTransaction(
	payer,
	positionals.map((question) => getVoidAfterDeadlineInstruction({ question: address(question) })),
)
console.log(`Voided in transaction ${signature}`)
