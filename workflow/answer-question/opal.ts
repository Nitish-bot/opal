// Reads Opal's events and Question accounts, and writes reports to Opal, with
// the account layouts from Opal's committed IDL. It does by hand what
// `cre generate-bindings solana` does from an IDL, for the parts the workflow
// uses. The tests' Codama client isn't used here because it imports all of
// Solana Kit, whose PDA helpers need crypto.subtle, which QuickJS lacks.
import {
	adaptTrigger,
	bytesToBase64,
	bytesToHex,
	calculateAccountsHash,
	encodeForwarderReport,
	prepareSolanaReportRequest,
	type Runtime,
	type SolanaAccountMeta,
	type SolanaClient,
	type SolanaDecodedLog,
	type SolanaLog,
	solanaAccountMeta,
	solanaAddressToBytes,
	type Trigger,
} from '@chainlink/cre-sdk'
import { getAddressDecoder } from '@solana/addresses'
import {
	fixDecoderSize,
	getBytesDecoder,
	getDiscriminatedUnionDecoder,
	getI64Decoder,
	getNullableDecoder,
	getStructDecoder,
	getStructEncoder,
	getTupleDecoder,
	getU8Decoder,
	getU8Encoder,
	getU32Decoder,
	getU32Encoder,
	getU64Decoder,
	getUnitDecoder,
} from '@solana/codecs'
import opalIdl from '../../anchor/idls/opal.json'

const OPAL_PROGRAM_ID = solanaAddressToBytes(opalIdl.address)

const ARWEAVE_TRANSACTION_ID_LENGTH = 32
const SHA256_LENGTH = 32

const getDiscriminator = (
	entries: ReadonlyArray<{ name: string; discriminator: Array<number> }>,
	name: string,
): Uint8Array => {
	const entry = entries.find((candidate) => candidate.name === name)
	if (!entry) {
		throw new Error(`Opal's IDL has no ${name}`)
	}
	return new Uint8Array(entry.discriminator)
}

const ATTEMPT_REQUESTED_DISCRIMINATOR = getDiscriminator(opalIdl.events, 'AttemptRequested')
const QUESTION_DISCRIMINATOR = getDiscriminator(opalIdl.accounts, 'Question')

// Returns the data after Anchor's 8-byte discriminator, if it is the expected one.
const stripDiscriminator = (label: string, expected: Uint8Array, data: Uint8Array): Uint8Array => {
	const actual = data.subarray(0, expected.length)
	if (actual.length !== expected.length || actual.some((byte, index) => byte !== expected[index])) {
		throw new Error(`${label}: discriminator mismatch`)
	}
	return data.subarray(expected.length)
}

const attemptRequestedDecoder = getStructDecoder([
	['question', getAddressDecoder()],
	['requestNumber', getU32Decoder()],
])

export type AttemptRequested = ReturnType<typeof attemptRequestedDecoder.decode>

const decodeAttemptRequestedEvent = (data: Uint8Array): AttemptRequested =>
	attemptRequestedDecoder.decode(
		stripDiscriminator('AttemptRequested event', ATTEMPT_REQUESTED_DISCRIMINATOR, data),
	)

const answerDecoder = getDiscriminatedUnionDecoder(
	[
		['Outcome', getStructDecoder([['fields', getTupleDecoder([getU8Decoder()])]])],
		['Void', getUnitDecoder()],
	],
	{ size: getU8Decoder() },
)

const questionDecoder = getStructDecoder([
	['creator', getAddressDecoder()],
	// Opal's enums are Borsh enums: a u8 variant index, then the variant's fields.
	['state', getU8Decoder()],
	['id', getU64Decoder()],
	[
		'specification',
		getStructDecoder([
			['arweaveTransactionId', fixDecoderSize(getBytesDecoder(), ARWEAVE_TRANSACTION_ID_LENGTH)],
			['length', getU32Decoder()],
			['sha256', fixDecoderSize(getBytesDecoder(), SHA256_LENGTH)],
		]),
	],
	['outcomeCount', getU8Decoder()],
	['reviewer', getNullableDecoder(getAddressDecoder())],
	['reviewerCanOverrule', getU8Decoder()],
	['reviewWindow', getU64Decoder()],
	['minimumConfidence', getU8Decoder()],
	['askTime', getI64Decoder()],
	['deadline', getI64Decoder()],
	['attemptInterval', getU64Decoder()],
	['countedAttempts', getU8Decoder()],
	['requestNumber', getU32Decoder()],
	['requestedAt', getNullableDecoder(getI64Decoder())],
	['lastCountedAttemptAt', getNullableDecoder(getI64Decoder())],
	['answer', getNullableDecoder(answerDecoder)],
	['decidedBy', getNullableDecoder(getU8Decoder())],
	['postedAt', getNullableDecoder(getI64Decoder())],
	['bump', getU8Decoder()],
])

export type Question = ReturnType<typeof questionDecoder.decode>

export const decodeQuestionAccount = (data: Uint8Array): Question =>
	questionDecoder.decode(stripDiscriminator('Question account', QUESTION_DISCRIMINATOR, data))

// The trigger receives events as `contractIdlJson`, base64 of the IDL's JSON.
const OPAL_IDL_BASE64 = bytesToBase64(new TextEncoder().encode(JSON.stringify(opalIdl)))

/**
 * Starts a run for each `AttemptRequested` event Opal emits, with the event
 * decoded alongside the raw log.
 */
export const getAttemptRequestedTrigger = (
	client: SolanaClient,
): Trigger<SolanaLog, SolanaDecodedLog<AttemptRequested>> =>
	adaptTrigger(
		client.logTrigger({
			name: 'opal-attempt-requested',
			address: bytesToBase64(OPAL_PROGRAM_ID),
			eventName: 'AttemptRequested',
			contractIdlJson: OPAL_IDL_BASE64,
		}),
		(log) => ({ log, data: decodeAttemptRequestedEvent(log.data) }),
	)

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
	client: SolanaClient,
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
	const report = runtime
		.report(
			prepareSolanaReportRequest(
				encodeForwarderReport({
					accountHash: calculateAccountsHash(remainingAccounts),
					payload,
				}),
			),
		)
		.result()
	return client
		.writeReport(runtime, {
			remainingAccounts: remainingAccounts.map((account) => ({
				publicKey: bytesToBase64(account.publicKey),
				isWritable: account.isWritable,
			})),
			receiver: bytesToHex(OPAL_PROGRAM_ID),
			computeConfig: { computeLimit: REPORT_COMPUTE_LIMIT },
			report,
		})
		.result()
}
