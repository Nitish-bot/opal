import { findAssociatedTokenPda, TOKEN_PROGRAM_ADDRESS } from '@solana-program/token'
import { type Address, address, containsBytes, isAddress, type ReadonlyUint8Array } from '@solana/kit'
import { z } from 'zod'
import { findRouteSettingsPda } from '../../../workflow/answer-question/devnet/addresses'
import {
	ANSWER_POSTED_EVENT_DISCRIMINATOR,
	type AnswerPostedEvent,
	ATTEMPT_REQUESTED_EVENT_DISCRIMINATOR,
	type AttemptRequestedEvent,
	DEFAULT_MINIMUM_CONFIDENCE,
	FINALIZED_EVENT_DISCRIMINATOR,
	type FinalizedEvent,
	getAnswerPostedEventDecoder,
	getAttemptRequestedEventDecoder,
	getFinalizedEventDecoder,
	getOverruledEventDecoder,
	getReportAcceptedEventDecoder,
	getVetoedEventDecoder,
	MAX_ATTEMPT_INTERVAL,
	MAX_DEADLINE_AFTER_ASK_TIME,
	MAX_MINIMUM_CONFIDENCE,
	MAX_OUTCOME_COUNT,
	MAX_PANEL_MEMBERS,
	MAX_REVIEW_WINDOW,
	MAX_SPECIFICATION_LENGTH,
	MIN_ATTEMPT_INTERVAL,
	MIN_DEADLINE_AFTER_ASK_TIME,
	MIN_MINIMUM_CONFIDENCE,
	MIN_OUTCOME_COUNT,
	MIN_REVIEW_WINDOW,
	MIN_SPECIFICATION_LENGTH,
	OPAL_PROGRAM_ADDRESS,
	OVERRULED_EVENT_DISCRIMINATOR,
	type OverruledEvent,
	REPORT_ACCEPTED_EVENT_DISCRIMINATOR,
	type ReportAcceptedEvent,
	type Route,
	VETOED_EVENT_DISCRIMINATOR,
	type VetoedEvent,
} from '../../../workflow/answer-question/opal-client'

export { findRouteSettingsPda }

export const DEVNET_USDC_MINT = address('4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU')

export const USDC_DECIMALS = 6

const BASE_UNITS_PER_USDC = 10n ** BigInt(USDC_DECIMALS)

export const DEMO_DEFAULTS = {
	attemptInterval: 0n,
	reviewWindow: 60n,
	reviewerCanOverrule: true,
	minimumConfidence: DEFAULT_MINIMUM_CONFIDENCE,
} as const

/** Formats USDC minor units as a human-readable USDC string, trimming trailing zeros down to cents. */
export const formatUsdc = (baseUnits: bigint): string => {
	if (baseUnits < 0n) {
		return `-${formatUsdc(-baseUnits)}`
	}
	const fraction = (baseUnits % BASE_UNITS_PER_USDC).toString().padStart(USDC_DECIMALS, '0')
	return `${baseUnits / BASE_UNITS_PER_USDC}.${fraction.replace(new RegExp(`0{1,${USDC_DECIMALS - 2}}$`), '')}`
}

/** Formats basis points (e.g. 6700 -> "67%", 6750 -> "67.5%"). */
export const formatConfidenceBps = (bps: number): string => {
	const percent = (bps / 100).toFixed(2).replace(/\.?0+$/, '')
	return `${percent}%`
}

export const explorerTxUrl = (signature: string): string =>
	`https://explorer.solana.com/tx/${signature}?cluster=devnet`

export const explorerAddressUrl = (addr: string): string =>
	`https://explorer.solana.com/address/${addr}?cluster=devnet`

export const arweaveRawUrl = (txId: string, gateway = 'https://arweave.net'): string =>
	`${gateway.replace(/\/+$/, '')}/raw/${txId}`

export const findUsdcAta = async (owner: Address): Promise<Address> => {
	const [tokenAccount] = await findAssociatedTokenPda({
		owner,
		mint: DEVNET_USDC_MINT,
		tokenProgram: TOKEN_PROGRAM_ADDRESS,
	})
	return tokenAccount
}

export const ARWEAVE_TX_ID_REGEX = /^[A-Za-z0-9_-]{43}$/

export const bytesToHex = (bytes: ReadonlyUint8Array | ArrayLike<number>): string =>
	Array.from(Uint8Array.from(bytes), (byte) => byte.toString(16).padStart(2, '0')).join('')

export const hexToBytes = (hex: string): Uint8Array => {
	if (hex.length % 2 !== 0 || !/^[0-9a-fA-F]*$/.test(hex)) {
		throw new Error('Invalid hex string')
	}
	const bytes = new Uint8Array(hex.length / 2)
	for (let i = 0; i < bytes.length; i++) {
		bytes[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16)
	}
	return bytes
}

export const encodeArweaveTxId = (bytes: ReadonlyUint8Array | ArrayLike<number>): string => {
	const raw = Uint8Array.from(bytes)
	if (raw.length !== 32) {
		throw new Error(`Expected 32-byte Arweave transaction ID, got ${raw.length} bytes`)
	}
	let binary = ''
	for (const byte of raw) {
		binary += String.fromCharCode(byte)
	}
	return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export const decodeArweaveTxId = (txId: string): Uint8Array => {
	if (!ARWEAVE_TX_ID_REGEX.test(txId)) {
		throw new Error(`Invalid Arweave transaction ID: ${txId}`)
	}
	const base64 = txId.replace(/-/g, '+').replace(/_/g, '/') + '='
	const binary = atob(base64)
	if (binary.length !== 32) {
		throw new Error(`Expected 32-byte Arweave transaction ID, decoded ${binary.length} bytes`)
	}
	const bytes = new Uint8Array(32)
	for (let i = 0; i < 32; i++) {
		bytes[i] = binary.charCodeAt(i)
	}
	return bytes
}

const decodeBase64 = (base64: string): Uint8Array => {
	const binary = atob(base64)
	const bytes = new Uint8Array(binary.length)
	for (let i = 0; i < binary.length; i++) {
		bytes[i] = binary.charCodeAt(i)
	}
	return bytes
}

export type DecodedOpalEvent =
	| { kind: 'AttemptRequested'; eventIndex: number; data: AttemptRequestedEvent }
	| { kind: 'ReportAccepted'; eventIndex: number; data: ReportAcceptedEvent }
	| { kind: 'AnswerPosted'; eventIndex: number; data: AnswerPostedEvent }
	| { kind: 'Vetoed'; eventIndex: number; data: VetoedEvent }
	| { kind: 'Overruled'; eventIndex: number; data: OverruledEvent }
	| { kind: 'Finalized'; eventIndex: number; data: FinalizedEvent }

const PROGRAM_DATA_PREFIX = 'Program data: '
const TRUNCATED_LOG = 'Log truncated'
const invokePattern = /^Program ([1-9A-HJ-NP-Za-km-z]{32,44}) invoke \[\d+\]$/
const exitPattern = /^Program [1-9A-HJ-NP-Za-km-z]{32,44} (success|failed: .*)$/

const attemptRequestedDecoder = getAttemptRequestedEventDecoder()
const reportAcceptedDecoder = getReportAcceptedEventDecoder()
const answerPostedDecoder = getAnswerPostedEventDecoder()
const vetoedDecoder = getVetoedEventDecoder()
const overruledDecoder = getOverruledEventDecoder()
const finalizedDecoder = getFinalizedEventDecoder()

/** Decodes every Opal Anchor event emitted inside a transaction's logs. */
export const decodeOpalEventsFromLogs = (logs: readonly string[]): Array<DecodedOpalEvent> => {
	const invokedPrograms: Array<string> = []
	const events: Array<DecodedOpalEvent> = []
	let eventIndex = 0
	for (const log of logs) {
		if (log.startsWith(TRUNCATED_LOG)) {
			break
		}
		const invoked = invokePattern.exec(log)
		if (invoked) {
			invokedPrograms.push(invoked[1])
			continue
		}
		if (exitPattern.test(log)) {
			invokedPrograms.pop()
			continue
		}
		if (!log.startsWith(PROGRAM_DATA_PREFIX)) {
			continue
		}
		if (invokedPrograms.at(-1) === OPAL_PROGRAM_ADDRESS) {
			const data = decodeBase64(log.slice(PROGRAM_DATA_PREFIX.length))
			if (containsBytes(data, ATTEMPT_REQUESTED_EVENT_DISCRIMINATOR, 0)) {
				events.push({ kind: 'AttemptRequested', eventIndex, data: attemptRequestedDecoder.decode(data) })
			} else if (containsBytes(data, REPORT_ACCEPTED_EVENT_DISCRIMINATOR, 0)) {
				events.push({ kind: 'ReportAccepted', eventIndex, data: reportAcceptedDecoder.decode(data) })
			} else if (containsBytes(data, ANSWER_POSTED_EVENT_DISCRIMINATOR, 0)) {
				events.push({ kind: 'AnswerPosted', eventIndex, data: answerPostedDecoder.decode(data) })
			} else if (containsBytes(data, VETOED_EVENT_DISCRIMINATOR, 0)) {
				events.push({ kind: 'Vetoed', eventIndex, data: vetoedDecoder.decode(data) })
			} else if (containsBytes(data, OVERRULED_EVENT_DISCRIMINATOR, 0)) {
				events.push({ kind: 'Overruled', eventIndex, data: overruledDecoder.decode(data) })
			} else if (containsBytes(data, FINALIZED_EVENT_DISCRIMINATOR, 0)) {
				events.push({ kind: 'Finalized', eventIndex, data: finalizedDecoder.decode(data) })
			}
		}
		eventIndex += 1
	}
	return events
}

export const solanaAddressSchema = z
	.string()
	.refine((value) => isAddress(value), 'Must be a valid Solana address')

export const arweaveTxIdSchema = z
	.string()
	.regex(ARWEAVE_TX_ID_REGEX, 'Must be a 43-character Arweave transaction ID')

export const sha256HexSchema = z
	.string()
	.regex(/^[0-9a-f]{64}$/i, 'Must be a 64-character hex SHA-256 digest')

const nonNegativeIntegerStringOrNumber = z.union([
	z.number().int().nonnegative(),
	z.string().regex(/^\d+$/),
])

export const panelConfigInputSchema = z.object({
	attemptInterval: nonNegativeIntegerStringOrNumber.refine((value) => {
		const v = BigInt(value)
		return v >= MIN_ATTEMPT_INTERVAL && v <= MAX_ATTEMPT_INTERVAL
	}, `attemptInterval must be from ${MIN_ATTEMPT_INTERVAL} to ${MAX_ATTEMPT_INTERVAL}`),
	minimumConfidence: z.number().int().min(MIN_MINIMUM_CONFIDENCE).max(MAX_MINIMUM_CONFIDENCE),
	members: z.number().int().positive().refine((mask) => {
		let count = 0
		for (let i = 0; i < 32; i++) {
			if (((mask >>> i) & 1) !== 0) count++
		}
		return count >= 1 && count <= MAX_PANEL_MEMBERS
	}, `members must select 1 to ${MAX_PANEL_MEMBERS} slots`),
	threshold: z.number().int().min(1).max(MAX_PANEL_MEMBERS),
})

export const routeInputSchema = z.discriminatedUnion('kind', [
	z.object({
		kind: z.literal('IndependentPanel'),
		panel: panelConfigInputSchema.nullable().optional(),
	}),
	z.object({
		kind: z.literal('ReviewedPanel'),
		panel: panelConfigInputSchema.nullable().optional(),
		reviewer: solanaAddressSchema,
		reviewerCanOverrule: z.boolean(),
		reviewWindow: nonNegativeIntegerStringOrNumber.refine((value) => {
			const v = BigInt(value)
			return v >= MIN_REVIEW_WINDOW && v <= MAX_REVIEW_WINDOW
		}, `reviewWindow must be from ${MIN_REVIEW_WINDOW} to ${MAX_REVIEW_WINDOW}`),
	}),
	z.object({
		kind: z.literal('TrustedAttester'),
		attester: solanaAddressSchema,
	}),
])

export type RouteInput = z.infer<typeof routeInputSchema>

export const uploadSpecRequestSchema = z.object({
	specification: z.unknown(),
	turnstileToken: z.string().optional(),
})

export const createQuestionRequestSchema = z.object({
	specification: z.object({
		arweaveTxId: arweaveTxIdSchema,
		length: z.number().int().min(MIN_SPECIFICATION_LENGTH).max(MAX_SPECIFICATION_LENGTH),
		sha256Hex: sha256HexSchema,
	}),
	outcomeCount: z.number().int().min(MIN_OUTCOME_COUNT).max(MAX_OUTCOME_COUNT),
	askTime: nonNegativeIntegerStringOrNumber.optional(),
	deadlineOffsetSeconds: nonNegativeIntegerStringOrNumber
		.refine((value) => {
			const v = BigInt(value)
			return v >= MIN_DEADLINE_AFTER_ASK_TIME && v <= MAX_DEADLINE_AFTER_ASK_TIME
		}, `deadlineOffsetSeconds must be from ${MIN_DEADLINE_AFTER_ASK_TIME} to ${MAX_DEADLINE_AFTER_ASK_TIME}`)
		.optional(),
	route: routeInputSchema,
	turnstileToken: z.string().optional(),
})

export const requestAttemptRequestSchema = z.object({
	question: solanaAddressSchema,
	turnstileToken: z.string().optional(),
})

export const questionActionRequestSchema = z.object({
	question: solanaAddressSchema,
})

export const overruleRequestSchema = z.object({
	question: solanaAddressSchema,
	outcome: z.number().int().min(0).max(MAX_OUTCOME_COUNT - 1),
})

export const attestAnswerSchema = z.discriminatedUnion('kind', [
	z.object({
		kind: z.literal('Outcome'),
		index: z.number().int().min(0).max(MAX_OUTCOME_COUNT - 1),
	}),
	z.object({
		kind: z.literal('Void'),
	}),
])

export const attestRequestSchema = z.object({
	question: solanaAddressSchema,
	answer: attestAnswerSchema,
})

export type ApiErrorCode =
	| 'BAD_REQUEST'
	| 'FORBIDDEN_RPC_METHOD'
	| 'RATE_LIMITED'
	| 'TURNSTILE_FAILED'
	| 'INSUFFICIENT_SPONSOR_BALANCE'
	| 'SPONSOR_UNAVAILABLE'
	| 'NOT_REVIEWER'
	| 'NOT_ATTESTER'
	| 'ARWEAVE_UPLOAD_FAILED'
	| 'GATEWAY_UNAVAILABLE'
	| 'SPECIFICATION_INVALID'
	| 'OPAL_ERROR'
	| 'INTERNAL_ERROR'

export type ApiErrorResponse = {
	error: {
		code: ApiErrorCode
		message: string
		retryAfterSeconds?: number
	}
}

export type RouteOption = Route
