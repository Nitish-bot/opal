// Requests an Attempt for each Question given, in one devnet transaction, so
// the runner handles several Opal events from one transaction. Run it from
// workflow/answer-question with `bun run request-attempts <question>...`.
import { parseArgs } from 'node:util'
import { address, createKeyPairSignerFromBytes } from '@solana/kit'
import { exitWithError, getRpcSubscriptionsUrl, readKeypair, SIGNER_OPTIONS } from './cli'
import { connectToSolana, requestAttempts } from './opal'

const { values: options, positionals } = parseArgs({ allowPositionals: true, options: SIGNER_OPTIONS })

if (positionals.length === 0) {
	exitWithError('Usage: bun run request-attempts <question>... [--keypair <path>]')
}
const requester = await createKeyPairSignerFromBytes(await readKeypair(options.keypair))
const solana = connectToSolana(options.rpc, getRpcSubscriptionsUrl(options))
const signature = await requestAttempts(solana, requester, positionals.map((question) => address(question)))
console.log(`Requested Attempts in transaction ${signature}`)
