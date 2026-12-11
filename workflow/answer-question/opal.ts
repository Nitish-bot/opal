// Opal's report, which the workflow writes back through the forwarder, and the
// runs whose report Opal would ignore. Opal's accounts, events and log trigger
// come from the bindings that `cre generate-bindings solana` generates from
// Opal's IDL into `generated/`.
import { type Runtime, type SolanaAccountMeta, solanaAccountMeta } from '@chainlink/cre-sdk'
import { getStructEncoder, getU8Encoder, getU32Encoder } from '@solana/codecs'
import { type AttemptRequested, type Opal, type Question, QuestionState } from './generated/Opal'

/** The Answer byte Opal reads as "no Answer". */
export const NO_ANSWER = 255

export const MILLISECONDS_PER_SECOND = 1000

/**
 * Why Opal would ignore a report for `event`, or `undefined` if it would
 * accept one. The run stops when there is a reason, before calling Parallel.
 */
export const getReasonToStop = (
	question: Question,
	event: AttemptRequested,
	now: Date,
): string | undefined => {
	if (question.state !== QuestionState.Pending) {
		return "the Question isn't Pending"
	}
	// A Question without a Panel Step has no Attempts, so no request is open.
	const { attempts } = question
	if (attempts === null || attempts.requestedAt === null || attempts.requestNumber !== event.requestNumber) {
		return `request ${event.requestNumber} isn't the Question's open Attempt request`
	}
	// Opal checks the Deadline against the chain's Clock when the report lands.
	// The run checks it against DON time, which every node agrees on, rather
	// than the Clock sysvar, which changes every slot, so nodes reading it at
	// different moments would see different values.
	if (BigInt(Math.floor(now.getTime() / MILLISECONDS_PER_SECOND)) >= question.deadline) {
		return "the Question's Deadline has passed"
	}
	return undefined
}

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
