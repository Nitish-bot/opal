// Opal's side of the report: the narrow view of a Question that a run reads,
// the rule for when Opal would ignore a report, the Answer byte's meanings,
// and each kind of report with the accounts the forwarder passes Opal. It
// imports only types from the generated clients, and Opal's constants from
// the Kit client's constants module, which imports only types, so the
// workflow in CRE's QuickJS runtime and the tools in Bun can both use it.
import type { Address } from '@solana/addresses'
import type { Report } from './opal-client/types/report'
import { DEFAULT_MINIMUM_CONFIDENCE, NO_ANSWER } from './opal-client/constants'

export { NO_ANSWER }

export const MILLISECONDS_PER_SECOND = 1000

/**
 * What a run reads of a Question. The CRE bindings and the Kit client each
 * decode a Question their own way, and each host fills this from its own.
 */
export type QuestionView = {
	pending: boolean
	// The open Attempt request's number, or `null` if no request is open,
	// as on a Route without a Panel Step.
	openRequestNumber: number | null
	askTime: bigint
	deadline: bigint
	outcomeCount: number
	specification: {
		arweaveTransactionId: ArrayLike<number>
		length: number
		sha256: ArrayLike<number>
	}
	// From the Panel configuration, or Opal's default.
	minimumConfidence: number
}

/** The minimum confidence in a Panel configuration, or Opal's default for a Question created without one. */
export const getMinimumConfidence = (panel: { minimumConfidence: number } | null) =>
	panel?.minimumConfidence ?? DEFAULT_MINIMUM_CONFIDENCE

/**
 * Why Opal would ignore a report for Attempt request `requestNumber`, or
 * `undefined` if it would accept one.
 */
export const getReasonToIgnore = (question: QuestionView, requestNumber: number, now: Date): string | undefined => {
	if (!question.pending) {
		return "the Question isn't Pending"
	}
	if (question.openRequestNumber !== requestNumber) {
		return `request ${requestNumber} isn't the Question's open Attempt request`
	}
	// Opal checks the Deadline against the chain's Clock when the report lands.
	// A run checks it against its host's time: under CRE, DON time, which every
	// node agrees on, rather than the Clock sysvar, which changes every slot, so
	// nodes reading it at different moments would see different values.
	if (BigInt(Math.floor(now.getTime() / MILLISECONDS_PER_SECOND)) >= question.deadline) {
		return "the Question's Deadline has passed"
	}
	return undefined
}

/** Reports an Attempt that counts, with an Outcome index or `NO_ANSWER`. */
export const getAttemptResult = (requestNumber: number, answer: number): Report => ({
	__kind: 'AttemptResult',
	requestNumber,
	answer,
})

/** Reports a run that failed through Opal's or a provider's fault, which counts no Attempt. */
export const getUncountedRun = (requestNumber: number): Report => ({ __kind: 'UncountedRun', requestNumber })

/** The forwarder and Opal accounts a report needs, as base58 addresses. */
export type ReportAccounts = {
	forwarderState: string
	forwarderAuthority: string
	opalConfig: string
}

/**
 * The accounts the forwarder passes Opal with a report, in the order Opal's
 * `on_report` takes them: the forwarder state, the forwarder's authority for
 * Opal, the Question and the Config. The forwarder hashes the list into the
 * signed report, so the order matters.
 */
export const getReceiverAccounts = (accounts: ReportAccounts, question: Address) => [
	{ address: accounts.forwarderState, writable: false },
	{ address: accounts.forwarderAuthority, writable: false },
	{ address: question, writable: true },
	{ address: accounts.opalConfig, writable: false },
]
