// Posts an Attester's Answer for a Question on the Trusted attester, on
// devnet: an Outcome by its index, counted from 0 in the Specification's
// order, or `void`. The Answer is final at once. Run it from
// workflow/answer-question with
// `bun run attest <question> <outcome index|void> [--keypair <path>]`.
import { parseArgs } from 'node:util'
import { address, createKeyPairSignerFromBytes } from '@solana/kit'
import { VOID_ANSWER } from '../opal-client'
import { exitWithError, getRpcSubscriptionsUrl, readKeypair, SIGNER_OPTIONS } from './cli'
import { attest, connectToSolana } from './opal'

const { values: options, positionals } = parseArgs({ allowPositionals: true, options: SIGNER_OPTIONS })

/** Returns the Answer byte Opal takes, or exits unless `value` is `void` or a whole number below `VOID_ANSWER`. */
const parseAnswer = (value: string) => {
	if (value === 'void') {
		return VOID_ANSWER
	}
	const index = Number(value)
	if (!/^\d+$/.test(value) || index >= VOID_ANSWER) {
		return exitWithError(`The Answer must be an Outcome index from 0 to ${VOID_ANSWER - 1}, or void`)
	}
	return index
}

if (positionals.length !== 2) {
	exitWithError('Usage: bun run attest <question> <outcome index|void> [--keypair <path>]')
}
const answer = parseAnswer(positionals[1])
const attester = await createKeyPairSignerFromBytes(await readKeypair(options.keypair))
const solana = connectToSolana(options.rpc, getRpcSubscriptionsUrl(options))
const signature = await attest(solana, attester, address(positionals[0]), answer)
console.log(`Attested in transaction ${signature}`)
