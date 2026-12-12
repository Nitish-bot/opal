// Posts an Attester's Answer for a Question on the Trusted attester, on
// devnet: an Outcome by its index, counted from 0 in the Specification's
// order, or `void`. The Answer is final at once. Run it from
// workflow/answer-question with
// `bun run attest <question> <outcome index|void> [--keypair <path>]`.
import { parseArgs } from 'node:util'
import { address, createKeyPairSignerFromBytes } from '@solana/kit'
import { answer, MAX_OUTCOME_COUNT } from '../opal-client'
import { exitWithError, getRpcSubscriptionsUrl, readKeypair, SIGNER_OPTIONS } from './cli'
import { connectToSolana } from './opal'
import { STEPS } from './routes'

const { values: options, positionals } = parseArgs({ allowPositionals: true, options: SIGNER_OPTIONS })

/** Returns the Answer `value` names, or exits unless it is `void` or an index below `MAX_OUTCOME_COUNT`. */
const parseAnswer = (value: string) => {
	if (value === 'void') {
		return answer('Void')
	}
	const index = Number(value)
	if (!/^\d+$/.test(value) || index >= MAX_OUTCOME_COUNT) {
		return exitWithError(`The Answer must be an Outcome index from 0 to ${MAX_OUTCOME_COUNT - 1}, or void`)
	}
	return answer('Outcome', [index])
}

if (positionals.length !== 2) {
	exitWithError('Usage: bun run attest <question> <outcome index|void> [--keypair <path>]')
}
const attesterAnswer = parseAnswer(positionals[1])
const attester = await createKeyPairSignerFromBytes(await readKeypair(options.keypair))
const solana = connectToSolana(options.rpc, getRpcSubscriptionsUrl(options))
const signature = await solana.sendTransaction(attester, [
	STEPS.attest.actions.attest(attester, address(positionals[0]), attesterAnswer),
])
console.log(`Attested in transaction ${signature}`)
