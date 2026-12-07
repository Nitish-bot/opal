// Opal's report, which the workflow writes back through the forwarder. Opal's
// accounts, events and log trigger come from the bindings that
// `cre generate-bindings solana` generates from Opal's IDL into `generated/`.
import { type Runtime, type SolanaAccountMeta, solanaAccountMeta } from '@chainlink/cre-sdk'
import { getStructEncoder, getU8Encoder, getU32Encoder } from '@solana/codecs'
import type { AttemptRequested, Opal } from './generated/Opal'

/** The Answer byte Opal reads as "no Answer". */
export const NO_ANSWER = 255

// CRE refuses a Solana write without a compute limit. This is the most the
// simulator allows, leaving room for the real forwarder, which recovers a
// signature for each of f+1 DON nodes. A limit costs nothing unless a
// priority fee is set.
const REPORT_COMPUTE_LIMIT = 300_000

const reportPayloadEncoder = getStructEncoder([
	['requestNumber', getU32Encoder()],
	['answer', getU8Encoder()],
])

/** The forwarder and Opal accounts a report needs, as base58 addresses. */
type ReportAccounts = {
	forwarderState: string
	forwarderAuthority: string
	opalConfig: string
}

/**
 * Writes Opal's 5-byte report, the request number then the Answer byte,
 * through the forwarder. The forwarder hashes the account list into the
 * signed report, so it lists the accounts in the order Opal's `on_report`
 * takes them: the forwarder state, the forwarder's authority for Opal, the
 * Question and the Config.
 */
export const writeReport = (
	runtime: Runtime<unknown>,
	opal: Opal,
	accounts: ReportAccounts,
	{ question, requestNumber }: AttemptRequested,
	answer: number,
) => {
	const remainingAccounts: Array<SolanaAccountMeta> = [
		solanaAccountMeta(accounts.forwarderState),
		solanaAccountMeta(accounts.forwarderAuthority),
		solanaAccountMeta(question, true),
		solanaAccountMeta(accounts.opalConfig),
	]
	const payload = new Uint8Array(reportPayloadEncoder.encode({ requestNumber, answer }))
	return opal.writeReport(runtime, payload, remainingAccounts, {
		computeLimit: REPORT_COMPUTE_LIMIT,
	})
}
