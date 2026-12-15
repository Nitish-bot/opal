import { getCreateAssociatedTokenIdempotentInstructionAsync, TOKEN_PROGRAM_ADDRESS } from '@solana-program/token'
import { type Address, address, type Instruction, type KeyPairSigner, type Signature } from '@solana/kit'
import { Clock, Effect, Result } from 'effect'
import { decodePanelMemberName } from '../../workflow/answer-question/opal'
import {
	type AnswerArgs,
	findConfigPda,
	findQuestionPda,
	getAttestInstruction,
	getCreateQuestionInstructionAsync,
	getFinalizeInstruction,
	getOverruleInstruction,
	getRequestAttemptInstruction,
	getVetoInstruction,
	getVoidAfterDeadlineInstruction,
	MAX_DEADLINE_AFTER_ASK_TIME,
	MIN_DEADLINE_AFTER_ASK_TIME,
	OPAL_PROGRAM_ADDRESS,
	Route,
	type RouteConfigArgs,
} from '../../workflow/answer-question/opal-client'
import {
	decodeArweaveTxId,
	decodeOpalEventsFromLogs,
	type DecodedOpalEvent,
	DEVNET_USDC_MINT,
	findRouteSettingsPda,
	findUsdcAta,
	formatUsdc,
	hexToBytes,
	type RouteInput,
} from '../src/shared/opal'
import { parseArweaveGateways } from './arweave'
import {
	type AskTimeInPastError,
	BadRequestError,
	InsufficientSponsorBalanceError,
	InternalWorkerError,
	NotAttesterError,
	NotReviewerError,
	OpalProgramError,
	type WorkerError,
} from './errors'
import { SolanaSponsorService, WorkerEnv } from './services'

const MIN_SPONSOR_SOL_LAMPORTS = 20_000_000n // 0.02 SOL
const ASK_NOW_MARGIN_SECONDS = 2n
const ASK_NOW_TRIES = 3
const CLOCK_POLL_MS = 250
const CLOCK_READ_TRIES = 3
const CONFIRM_POLL_MS = 500
const CONFIRM_TIMEOUT_MS = 45_000

const toInternalError = (thrown: unknown): InternalWorkerError =>
	new InternalWorkerError({ message: thrown instanceof Error ? thrown.message : String(thrown) })

const requireFundedSponsor = Effect.gen(function* () {
	const sponsor = yield* SolanaSponsorService
	const { signer } = yield* sponsor.getSponsorSigner()
	const balances = yield* sponsor.getSponsorBalances(signer.address)
	if (balances.solLamports < MIN_SPONSOR_SOL_LAMPORTS) {
		return yield* Effect.fail(
			new InsufficientSponsorBalanceError({
				message: `Sponsor wallet SOL balance is too low (${Number(balances.solLamports) / 1e9} SOL)`,
			}),
		)
	}
	return { sponsor, payer: signer, balances }
})

export const confirmSignatureEffect = (
	signature: Signature,
): Effect.Effect<void, WorkerError, SolanaSponsorService> =>
	Effect.gen(function* () {
		const sponsor = yield* SolanaSponsorService
		const poll = Effect.gen(function* () {
			for (;;) {
				const status = yield* sponsor.getSignatureStatus(signature)
				if (status === 'confirmed' || status === 'finalized') {
					return
				}
				if (typeof status === 'object' && 'failed' in status) {
					return yield* Effect.fail(
						new OpalProgramError({
							message: `Transaction ${signature} failed: ${status.failed}`,
						}),
					)
				}
				yield* Effect.sleep(CONFIRM_POLL_MS)
			}
		})
		return yield* Effect.timeoutOrElse(poll, {
			duration: CONFIRM_TIMEOUT_MS,
			orElse: () =>
				Effect.fail(
					new InternalWorkerError({
						status: 504,
						message: `Timed out waiting for transaction ${signature} confirmation`,
					}),
				),
		})
	})

const sendAndConfirmEffect = (
	payer: KeyPairSigner,
	instructions: ReadonlyArray<Instruction>,
): Effect.Effect<Signature, WorkerError | AskTimeInPastError, SolanaSponsorService> =>
	Effect.gen(function* () {
		const sponsor = yield* SolanaSponsorService
		const signature = yield* sponsor.sendTransaction(payer, instructions)
		yield* confirmSignatureEffect(signature)
		return signature
	})

export const waitForClusterTimeEffect = (
	targetTime: bigint,
): Effect.Effect<void, WorkerError, SolanaSponsorService> =>
	Effect.gen(function* () {
		const sponsor = yield* SolanaSponsorService
		let failedReads = 0
		for (;;) {
			const res = yield* Effect.result(sponsor.getClusterTime())
			if (Result.isSuccess(res)) {
				if (res.success >= targetTime) {
					return
				}
				failedReads = 0
			} else {
				failedReads++
				if (failedReads >= CLOCK_READ_TRIES) {
					return yield* Effect.fail(res.failure)
				}
			}
			yield* Effect.sleep(CLOCK_POLL_MS)
		}
	})

const toRouteConfigArgs = (route: RouteInput): RouteConfigArgs => {
	switch (route.kind) {
		case 'IndependentPanel':
			return {
				__kind: 'IndependentPanel',
				panel: route.panel
					? {
							attemptInterval: BigInt(route.panel.attemptInterval),
							minimumConfidence: route.panel.minimumConfidence,
							members: route.panel.members,
							threshold: route.panel.threshold,
						}
					: null,
			}
		case 'ReviewedPanel':
			return {
				__kind: 'ReviewedPanel',
				panel: route.panel
					? {
							attemptInterval: BigInt(route.panel.attemptInterval),
							minimumConfidence: route.panel.minimumConfidence,
							members: route.panel.members,
							threshold: route.panel.threshold,
						}
					: null,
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

const validateDeadlineOffsetEffect = (
	askTime: bigint,
	deadlineOffsetSeconds: bigint | undefined,
): Effect.Effect<bigint | null, BadRequestError> => {
	if (deadlineOffsetSeconds === undefined) {
		return Effect.succeed(null)
	}
	if (deadlineOffsetSeconds < MIN_DEADLINE_AFTER_ASK_TIME || deadlineOffsetSeconds > MAX_DEADLINE_AFTER_ASK_TIME) {
		return Effect.fail(
			new BadRequestError({
				message: `Deadline must be from ${MIN_DEADLINE_AFTER_ASK_TIME} to ${MAX_DEADLINE_AFTER_ASK_TIME} seconds after Ask time`,
			}),
		)
	}
	return Effect.succeed(askTime + deadlineOffsetSeconds)
}

const generateUniqueQuestionIdEffect = Effect.gen(function* () {
	const now = yield* Clock.currentTimeMillis
	const randomByte = crypto.getRandomValues(new Uint16Array(1))[0] % 1000
	return BigInt(now) * 1000n + BigInt(randomByte)
})

export type CreateQuestionParams = {
	specification: {
		arweaveTxId: string
		length: number
		sha256Hex: string
	}
	outcomeCount: number
	askTime?: string | number
	deadlineOffsetSeconds?: string | number
	route: RouteInput
}

export const createQuestionEffect = (
	params: CreateQuestionParams,
): Effect.Effect<
	{
		readonly question: Address
		readonly signature: Signature
		readonly id: string
		readonly askTime: string
		readonly deadline: string | null
	},
	WorkerError,
	SolanaSponsorService
> =>
	Effect.gen(function* () {
		const { sponsor, payer, balances } = yield* requireFundedSponsor
		const { config, routeFees } = yield* sponsor.fetchHealthAccounts()
		const routeFee = routeFees[params.route.kind]

		if (balances.usdcMinorUnits < routeFee) {
			return yield* Effect.fail(
				new InsufficientSponsorBalanceError({
					message: `Sponsor USDC balance (${formatUsdc(balances.usdcMinorUnits)}) is below the Route Fee (${formatUsdc(routeFee)} USDC)`,
				}),
			)
		}

		const arweaveTransactionId = yield* Effect.try({
			try: () => decodeArweaveTxId(params.specification.arweaveTxId),
			catch: (thrown) =>
				new BadRequestError({ message: thrown instanceof Error ? thrown.message : String(thrown) }),
		})
		const sha256Bytes = yield* Effect.try({
			try: () => hexToBytes(params.specification.sha256Hex),
			catch: (thrown) =>
				new BadRequestError({ message: thrown instanceof Error ? thrown.message : String(thrown) }),
		})
		if (sha256Bytes.length !== 32) {
			return yield* Effect.fail(new BadRequestError({ message: 'Specification SHA-256 must be 32 bytes' }))
		}

		const id = yield* generateUniqueQuestionIdEffect
		const [[configAddress], routeSettingsAddress, payerTokenAccount, [question]] = yield* Effect.tryPromise({
			try: () =>
				Promise.all([
					findConfigPda(),
					findRouteSettingsPda(Route[params.route.kind]),
					findUsdcAta(payer.address),
					findQuestionPda({ creator: payer.address, id }),
				]),
			catch: toInternalError,
		})

		const routeConfig = toRouteConfigArgs(params.route)
		const deadlineOffset =
			params.deadlineOffsetSeconds !== undefined ? BigInt(params.deadlineOffsetSeconds) : undefined

		const buildInstructions = (askTime: bigint, deadline: bigint | null) =>
			Effect.tryPromise({
				try: async (): Promise<Instruction[]> => {
					const instructions: Instruction[] = []
					if (!balances.usdcAtaExists) {
						instructions.push(
							await getCreateAssociatedTokenIdempotentInstructionAsync({
								payer,
								owner: payer.address,
								mint: DEVNET_USDC_MINT,
							}),
						)
					}
					instructions.push(
						await getCreateQuestionInstructionAsync({
							creator: payer,
							payer,
							question,
							config: configAddress,
							routeSettings: routeSettingsAddress,
							feeMint: config.params.feeMint,
							payerTokenAccount,
							treasury: config.params.treasury,
							tokenProgram: TOKEN_PROGRAM_ADDRESS,
							id,
							specification: {
								arweaveTransactionId,
								length: params.specification.length,
								sha256: sha256Bytes,
							},
							outcomeCount: params.outcomeCount,
							askTime,
							deadline,
							route: routeConfig,
						}),
					)
					return instructions
				},
				catch: toInternalError,
			})

		if (params.askTime !== undefined) {
			const askTime = BigInt(params.askTime)
			const deadline = yield* validateDeadlineOffsetEffect(askTime, deadlineOffset)
			const instructions = yield* buildInstructions(askTime, deadline)
			const signature = yield* sendAndConfirmEffect(payer, instructions)
			return {
				question,
				signature,
				id: id.toString(),
				askTime: askTime.toString(),
				deadline: deadline?.toString() ?? null,
			}
		}

		const attempt = Effect.gen(function* () {
			const askTime = (yield* sponsor.getClusterTime()) + ASK_NOW_MARGIN_SECONDS
			const deadline = yield* validateDeadlineOffsetEffect(askTime, deadlineOffset)
			const instructions = yield* buildInstructions(askTime, deadline)
			const signature = yield* sponsor.sendTransaction(payer, instructions)
			return { signature, askTime, deadline }
		})

		const { signature, askTime, deadline } = yield* Effect.retry(attempt, {
			times: ASK_NOW_TRIES,
			while: (error) => error._tag === 'AskTimeInPastError',
		})

		yield* confirmSignatureEffect(signature)
		yield* waitForClusterTimeEffect(askTime)

		return {
			question,
			signature,
			id: id.toString(),
			askTime: askTime.toString(),
			deadline: deadline?.toString() ?? null,
		}
	})

export const requestAttemptEffect = (
	questionAddress: string,
): Effect.Effect<{ readonly signature: Signature; readonly events: DecodedOpalEvent[] }, WorkerError, SolanaSponsorService> =>
	Effect.gen(function* () {
		const { sponsor, payer } = yield* requireFundedSponsor
		const ix = getRequestAttemptInstruction({ question: address(questionAddress) })
		const signature = yield* sendAndConfirmEffect(payer, [ix])
		const logs = yield* sponsor.getTransactionLogs(signature)
		return { signature, events: decodeOpalEventsFromLogs(logs) }
	})

const requireReviewerQuestion = (questionAddr: Address, payerAddress: Address) =>
	Effect.gen(function* () {
		const sponsor = yield* SolanaSponsorService
		const question = yield* sponsor.fetchQuestion(questionAddr)
		if (question.route.__kind !== 'ReviewedPanel') {
			return yield* Effect.fail(new BadRequestError({ message: 'This Question has no Review Step' }))
		}
		if (question.route.review.reviewer !== payerAddress) {
			return yield* Effect.fail(
				new NotReviewerError({
					message: `Sponsor wallet is not the Question Reviewer (${question.route.review.reviewer}); sign with the Reviewer wallet instead`,
				}),
			)
		}
		return question
	})

export const vetoEffect = (
	questionAddress: string,
): Effect.Effect<{ readonly signature: Signature }, WorkerError, SolanaSponsorService> =>
	Effect.gen(function* () {
		const { payer } = yield* requireFundedSponsor
		const questionAddr = address(questionAddress)
		yield* requireReviewerQuestion(questionAddr, payer.address)
		const ix = getVetoInstruction({ reviewer: payer, question: questionAddr })
		const signature = yield* sendAndConfirmEffect(payer, [ix])
		return { signature }
	})

export const overruleEffect = (
	questionAddress: string,
	outcome: number,
): Effect.Effect<{ readonly signature: Signature }, WorkerError, SolanaSponsorService> =>
	Effect.gen(function* () {
		const { payer } = yield* requireFundedSponsor
		const questionAddr = address(questionAddress)
		yield* requireReviewerQuestion(questionAddr, payer.address)
		const ix = getOverruleInstruction({ reviewer: payer, question: questionAddr, outcome })
		const signature = yield* sendAndConfirmEffect(payer, [ix])
		return { signature }
	})

export const attestEffect = (
	questionAddress: string,
	answerInput: { kind: 'Outcome'; index: number } | { kind: 'Void' },
): Effect.Effect<{ readonly signature: Signature }, WorkerError, SolanaSponsorService> =>
	Effect.gen(function* () {
		const { sponsor, payer } = yield* requireFundedSponsor
		const questionAddr = address(questionAddress)
		const question = yield* sponsor.fetchQuestion(questionAddr)
		if (question.route.__kind !== 'TrustedAttester') {
			return yield* Effect.fail(new BadRequestError({ message: 'This Question has no Attest Step' }))
		}
		if (question.route.attest.attester !== payer.address) {
			return yield* Effect.fail(
				new NotAttesterError({
					message: `Sponsor wallet is not the Question Attester (${question.route.attest.attester}); sign with the Attester wallet instead`,
				}),
			)
		}
		const answer: AnswerArgs =
			answerInput.kind === 'Void' ? { __kind: 'Void' } : { __kind: 'Outcome', fields: [answerInput.index] }
		const ix = getAttestInstruction({ attester: payer, question: questionAddr, answer })
		const signature = yield* sendAndConfirmEffect(payer, [ix])
		return { signature }
	})

export const finalizeEffect = (
	questionAddress: string,
): Effect.Effect<{ readonly signature: Signature }, WorkerError, SolanaSponsorService> =>
	Effect.gen(function* () {
		const { payer } = yield* requireFundedSponsor
		const ix = getFinalizeInstruction({ question: address(questionAddress) })
		const signature = yield* sendAndConfirmEffect(payer, [ix])
		return { signature }
	})

export const voidAfterDeadlineEffect = (
	questionAddress: string,
): Effect.Effect<{ readonly signature: Signature }, WorkerError, SolanaSponsorService> =>
	Effect.gen(function* () {
		const { payer } = yield* requireFundedSponsor
		const ix = getVoidAfterDeadlineInstruction({ question: address(questionAddress) })
		const signature = yield* sendAndConfirmEffect(payer, [ix])
		return { signature }
	})

export const readHealthEffect = () =>
	Effect.gen(function* () {
		const env = yield* WorkerEnv
		const sponsorService = yield* SolanaSponsorService
		const [configAddress] = yield* Effect.tryPromise({
			try: () => findConfigPda(),
			catch: toInternalError,
		})
		const { config, routeFees, clusterTime } = yield* sponsorService.fetchHealthAccounts()

		const panelMembers = config.panelMembers
			.map((member, slot) => ({
				slot,
				name: decodePanelMemberName(member.name),
				open: member.open,
			}))
			.filter((member) => member.name.length > 0)

		const sponsorResult = yield* Effect.result(
			Effect.gen(function* () {
				const { signer } = yield* sponsorService.getSponsorSigner()
				const balances = yield* sponsorService.getSponsorBalances(signer.address)
				return {
					available: balances.solLamports >= MIN_SPONSOR_SOL_LAMPORTS,
					address: signer.address as string,
					solLamports: balances.solLamports.toString(),
					usdcMinorUnits: balances.usdcMinorUnits.toString(),
					usdcFormatted: formatUsdc(balances.usdcMinorUnits),
				}
			}),
		)

		const sponsor = Result.isSuccess(sponsorResult)
			? sponsorResult.success
			: {
					available: false,
					address: null,
					solLamports: '0',
					usdcMinorUnits: '0',
					usdcFormatted: '0.00',
				}

		return {
			ok: true,
			programAddress: OPAL_PROGRAM_ADDRESS,
			configAddress,
			feeMint: config.params.feeMint,
			treasury: config.params.treasury,
			defaultPanelMembers: config.defaultPanelMembers,
			panelMembers,
			routeFees: {
				IndependentPanel: {
					minorUnits: routeFees.IndependentPanel.toString(),
					usdc: formatUsdc(routeFees.IndependentPanel),
				},
				ReviewedPanel: {
					minorUnits: routeFees.ReviewedPanel.toString(),
					usdc: formatUsdc(routeFees.ReviewedPanel),
				},
				TrustedAttester: {
					minorUnits: routeFees.TrustedAttester.toString(),
					usdc: formatUsdc(routeFees.TrustedAttester),
				},
			},
			clusterTime: clusterTime.toString(),
			sponsor,
			turnstileSiteKey: env.TURNSTILE_SITE_KEY?.trim() || null,
			arweaveGateways: parseArweaveGateways(env.ARWEAVE_GATEWAYS),
		}
	})
