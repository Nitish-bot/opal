// Opal's side of the report: the narrow view of a Question that a run reads,
// the rule for when Opal would ignore a report, Panel member selection from
// the Config, and each kind of report with the accounts the forwarder passes
// Opal. It imports only types from the generated clients, and Opal's constants
// from the Kit client's constants module, which imports only types, so the
// workflow in CRE's QuickJS runtime and the tools in Bun can both use it.
import type { Address } from '@solana/addresses'
import { PANEL_MEMBER_NAME_LENGTH, PANEL_MEMBER_SLOTS } from './opal-client/constants'
import type { MemberPick } from './opal-client/types/memberPick'
import type { Report } from './opal-client/types/report'

export const MILLISECONDS_PER_SECOND = 1000

export type SelectedPanelMember = {
	slot: number
	name: string
}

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
	// Selected Panel members from the Question's mask and the Config's names, in slot order.
	members: Array<SelectedPanelMember>
}

const textEncoder = new TextEncoder()
const textDecoder = new TextDecoder()

/** Encodes a Panel member name into a zero-padded 32-byte array. */
export const encodePanelMemberName = (name: string): Uint8Array => {
	const encoded = textEncoder.encode(name)
	if (encoded.length > PANEL_MEMBER_NAME_LENGTH) {
		throw new Error(`Panel member name "${name}" exceeds ${PANEL_MEMBER_NAME_LENGTH} bytes`)
	}
	const bytes = new Uint8Array(PANEL_MEMBER_NAME_LENGTH)
	bytes.set(encoded)
	return bytes
}

/** Decodes a Panel member's zero-padded name bytes into a string. */
export const decodePanelMemberName = (bytes: ArrayLike<number>): string => {
	const raw = Uint8Array.from(bytes)
	const end = raw.indexOf(0)
	return textDecoder.decode(end === -1 ? raw : raw.subarray(0, end))
}

/** Returns whether `slot` (`0..PANEL_MEMBER_SLOTS`) is set in `mask`. */
export const isSlotSelected = (mask: number, slot: number) => ((mask >>> slot) & 1) !== 0

/** Counts how many Panel member slots are set in `mask`. */
export const countSelectedSlots = (mask: number) => {
	let count = 0
	for (let slot = 0; slot < PANEL_MEMBER_SLOTS; slot++) {
		if (isSlotSelected(mask, slot)) {
			count++
		}
	}
	return count
}

/** Minimum majority Threshold for `memberCount` selected Panel members. */
export const getMajorityThreshold = (memberCount: number) => Math.floor(memberCount / 2) + 1

/** Resolves the selected slots of `mask` against the Config's member list in slot order. */
export const getSelectedPanelMembers = (
	mask: number,
	panelMembers: ReadonlyArray<{ name: ArrayLike<number> }>,
): Array<SelectedPanelMember> => {
	const selected: Array<SelectedPanelMember> = []
	for (let slot = 0; slot < PANEL_MEMBER_SLOTS; slot++) {
		if (isSlotSelected(mask, slot)) {
			selected.push({ slot, name: decodePanelMemberName(panelMembers[slot]?.name ?? []) })
		}
	}
	return selected
}

/**
 * Why Opal would ignore a report for Attempt request `requestNumber`, or
 * `undefined` if it would accept one.
 */
export const getReasonToIgnore = (
	question: Pick<QuestionView, 'pending' | 'openRequestNumber' | 'deadline'>,
	requestNumber: number,
	now: Date,
): string | undefined => {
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

/** Reports an Attempt result carrying each selected Panel member's pick in slot order. */
export const getAttemptResult = (requestNumber: number, picks: Array<MemberPick>): Report => ({
	__kind: 'AttemptResult',
	requestNumber,
	picks,
})

/** Reports a Specification that failed its checks or was not served by any gateway. */
export const getSpecificationRejected = (requestNumber: number): Report => ({
	__kind: 'SpecificationRejected',
	requestNumber,
})

/** Reports a run that failed before asking the Panel, which counts no Attempt. */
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
