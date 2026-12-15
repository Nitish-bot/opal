import { getCreateAssociatedTokenIdempotentInstructionAsync, TOKEN_PROGRAM_ADDRESS } from '@solana-program/token'
import { type Address, address, type Instruction, type ReadonlyUint8Array, type TransactionSigner } from '@solana/kit'
import { countSelectedSlots, getMajorityThreshold } from '../../../workflow/answer-question/opal'
import {
	getCreateQuestionInstructionAsync,
	isOpalError,
	MAX_DEADLINE_AFTER_ASK_TIME,
	MIN_DEADLINE_AFTER_ASK_TIME,
	type OpalError,
	type PanelConfigArgs,
	type RouteConfigArgs,
} from '../../../workflow/answer-question/opal-client'
import { DEMO_DEFAULTS, DEVNET_USDC_MINT, type RouteInput } from './opal'

type PanelInput = {
	attemptInterval: string | number
	minimumConfidence: number
	members: number
	threshold: number
} | null | undefined

const resolvePanelConfig = (panel: PanelInput, defaultPanelMembers: number): PanelConfigArgs => {
	if (panel && panel.members !== 0) {
		return {
			attemptInterval: BigInt(panel.attemptInterval),
			minimumConfidence: panel.minimumConfidence,
			members: panel.members,
			threshold: panel.threshold,
		}
	}
	return {
		attemptInterval: DEMO_DEFAULTS.attemptInterval,
		minimumConfidence: DEMO_DEFAULTS.minimumConfidence,
		members: defaultPanelMembers,
		threshold: getMajorityThreshold(Math.max(1, countSelectedSlots(defaultPanelMembers))),
	}
}

/** Converts a Demo Route input into onchain `RouteConfigArgs`, synthesizing Panel defaults when omitted. */
export const toRouteConfigArgs = (route: RouteInput, defaultPanelMembers: number): RouteConfigArgs => {
	switch (route.kind) {
		case 'IndependentPanel':
			return {
				__kind: 'IndependentPanel',
				panel: resolvePanelConfig(route.panel, defaultPanelMembers),
			}
		case 'ReviewedPanel':
			return {
				__kind: 'ReviewedPanel',
				panel: resolvePanelConfig(route.panel, defaultPanelMembers),
				review: {
					reviewer: address(route.reviewer),
					reviewerCanOverrule: route.reviewerCanOverrule,
					reviewWindow: BigInt(route.reviewWindow),
				},
			}
		case 'TrustedAttester':
			return {
				__kind: 'TrustedAttester',
				attest: {
					attester: address(route.attester),
				},
			}
	}
}

/** Validates an optional Deadline offset against Opal's bounds and returns the resolved Deadline timestamp. */
export const validateDeadlineOffset = (
	askTime: bigint,
	deadlineOffsetSeconds: bigint | undefined,
): bigint | null => {
	if (deadlineOffsetSeconds === undefined) {
		return null
	}
	if (deadlineOffsetSeconds < MIN_DEADLINE_AFTER_ASK_TIME || deadlineOffsetSeconds > MAX_DEADLINE_AFTER_ASK_TIME) {
		throw new Error(
			`Deadline must be from ${MIN_DEADLINE_AFTER_ASK_TIME} to ${MAX_DEADLINE_AFTER_ASK_TIME} seconds after Ask time`,
		)
	}
	return askTime + deadlineOffsetSeconds
}

/** Generates a collision-resistant Question ID from the current millisecond timestamp and a random suffix. */
export const generateUniqueQuestionId = (nowMs = Date.now()): bigint => {
	const randomSuffix = crypto.getRandomValues(new Uint16Array(1))[0] % 1000
	return BigInt(nowMs) * 1000n + BigInt(randomSuffix)
}

export type BuildCreateQuestionInstructionsParams = {
	payer: TransactionSigner
	usdcAtaExists: boolean
	question: Address
	configAddress: Address
	routeSettingsAddress: Address
	feeMint: Address
	payerTokenAccount: Address
	treasury: Address
	id: bigint
	specification: {
		arweaveTransactionId: ReadonlyUint8Array
		length: number
		sha256: ReadonlyUint8Array
	}
	outcomeCount: number
	askTime: bigint
	deadline: bigint | null
	route: RouteConfigArgs
}

/** Builds the optional idempotent USDC ATA creation instruction followed by Opal's `create_question` instruction. */
export const buildCreateQuestionInstructions = async (
	params: BuildCreateQuestionInstructionsParams,
): Promise<Array<Instruction>> => {
	const instructions: Array<Instruction> = []
	if (!params.usdcAtaExists) {
		instructions.push(
			await getCreateAssociatedTokenIdempotentInstructionAsync({
				payer: params.payer,
				owner: params.payer.address,
				mint: DEVNET_USDC_MINT,
			}),
		)
	}
	instructions.push(
		await getCreateQuestionInstructionAsync({
			creator: params.payer,
			payer: params.payer,
			question: params.question,
			config: params.configAddress,
			routeSettings: params.routeSettingsAddress,
			feeMint: params.feeMint,
			payerTokenAccount: params.payerTokenAccount,
			treasury: params.treasury,
			tokenProgram: TOKEN_PROGRAM_ADDRESS,
			id: params.id,
			specification: params.specification,
			outcomeCount: params.outcomeCount,
			askTime: params.askTime,
			deadline: params.deadline,
			route: params.route,
		}),
	)
	return instructions
}

/** Checks whether a thrown error (or its `.cause`) matches an Opal error for the full ordered instruction list. */
export const isOpalInstructionError = (
	thrown: unknown,
	instructions: ReadonlyArray<Instruction>,
	code?: OpalError,
): boolean => {
	const transactionMessage = { instructions: [...instructions] }
	return [thrown, thrown instanceof Error ? thrown.cause : undefined].some((err) =>
		isOpalError(err, transactionMessage, code),
	)
}
