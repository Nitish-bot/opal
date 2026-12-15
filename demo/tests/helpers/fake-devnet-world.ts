import { DataItem } from '@dha-team/arbundles'
import {
	ASSOCIATED_TOKEN_PROGRAM_ADDRESS,
	getTokenEncoder,
	TOKEN_PROGRAM_ADDRESS,
} from '@solana-program/token'
import {
	type Address,
	address,
	compileTransaction,
	createKeyPairSignerFromBytes,
	decompileTransactionMessage,
	generateKeyPair,
	getBase58Decoder,
	getBase58Encoder,
	getBase64Decoder,
	getBase64Encoder,
	getCompiledTransactionMessageDecoder,
	getTransactionDecoder,
	type Instruction,
	isSome,
	type KeyPairSigner,
	none,
	type ReadonlyUint8Array,
	type Signature,
	some,
	unixTimestamp,
} from '@solana/kit'
import { getSysvarClockEncoder, SYSVAR_CLOCK_ADDRESS } from '@solana/sysvars'
import {
	countSelectedSlots,
	encodePanelMemberName,
	getMajorityThreshold,
} from '../../../workflow/answer-question/opal'
import {
	type Answer,
	type Config,
	Decider,
	DEFAULT_ATTEMPT_INTERVAL,
	DEFAULT_MINIMUM_CONFIDENCE,
	findConfigPda,
	getAnswerPostedEventEncoder,
	getAttemptRequestedEventEncoder,
	getConfigEncoder,
	getFinalizedEventEncoder,
	getOverruledEventEncoder,
	getQuestionEncoder,
	getReportAcceptedEventEncoder,
	getRouteSettingsEncoder,
	getVetoedEventEncoder,
	MAX_ATTEMPT_REQUESTS,
	MAX_COUNTED_ATTEMPTS,
	OPAL_ERROR__ANSWER_FINAL,
	OPAL_ERROR__ASK_TIME_IN_PAST,
	OPAL_ERROR__AT_OR_AFTER_DEADLINE,
	OPAL_ERROR__ATTEMPT_INTERVAL_NOT_PASSED,
	OPAL_ERROR__BEFORE_ASK_TIME,
	OPAL_ERROR__BEFORE_DEADLINE,
	OPAL_ERROR__INVALID_OUTCOME,
	OPAL_ERROR__NO_ATTEST_STEP,
	OPAL_ERROR__NO_PANEL_STEP,
	OPAL_ERROR__NO_REVIEW_STEP,
	OPAL_ERROR__NOT_ATTESTER,
	OPAL_ERROR__NOT_REVIEWER,
	OPAL_ERROR__OVERRULE_NOT_ALLOWED,
	OPAL_ERROR__QUESTION_NOT_ANSWERED,
	OPAL_ERROR__QUESTION_NOT_PENDING,
	OPAL_ERROR__REQUEST_STILL_OPEN,
	OPAL_ERROR__REVIEW_WINDOW_OPEN,
	OPAL_PROGRAM_ADDRESS,
	OpalInstruction,
	parseOpalInstruction,
	type Question,
	QuestionState,
	RENEWAL_DELAY,
	type ReportArgs,
	Route,
	type RouteConfig,
	type RouteConfigArgs,
} from '../../../workflow/answer-question/opal-client'
import {
	ARWEAVE_TX_ID_REGEX,
	DEVNET_USDC_MINT,
	findRouteSettingsPda,
	findUsdcAta,
	formatUsdc,
} from '../../src/shared/opal'
import { PRESET_IDS, PRESETS, type RouteKind, serializeSpecification } from '../../src/shared/presets'
import manifest from '../../src/shared/presets-manifest.json'
import {
	AskTimeInPastError,
	InternalWorkerError,
	NotAttesterError,
	NotReviewerError,
	OpalProgramError,
	TurnstileFailedError,
	type WorkerError,
} from '../../worker/errors'
import { handleRequestWithLayer } from '../../worker/index'
import {
	ArweaveService,
	makeInMemoryRateLimitStoreLayer,
	type SignatureStatus,
	SolanaSponsorService,
	TurnstileService,
	WorkerEnv,
	type WorkerServices,
} from '../../worker/services'
import type { Env } from '../../worker/types'
import { Effect, Layer } from 'effect'

const DEFAULT_DEADLINE_AFTER_ASK_TIME = 7n * 24n * 60n * 60n
const DEFAULT_CLUSTER_TIME = 1_800_000_000n
const DEFAULT_SLOT = 100n
const DEFAULT_SOL_LAMPORTS = 5_000_000_000n
const DEFAULT_USDC_MINOR_UNITS = 100_000_000n
const WALLET_SOL_LAMPORTS = 2_000_000_000n
const WALLET_USDC_MINOR_UNITS = 50_000_000n
const PRIMARY_ARWEAVE_GATEWAY = 'https://arweave.net'
const SECONDARY_ARWEAVE_GATEWAY = 'https://ar-io.dev'
const SYSTEM_PROGRAM_ADDRESS = address('11111111111111111111111111111111')
const SYSVAR_OWNER_ADDRESS = address('Sysvar1111111111111111111111111111111111111')
const FORWARDER_PROGRAM_ADDRESS = address('11111111111111111111111111111112')
const FORWARDER_STATE_ADDRESS = address('So11111111111111111111111111111111111111112')
const LATEST_BLOCKHASH = 'GH7ome3EiwEr7tu9JuTh2dpYWBJK3z69Xm1ZE3MEE6JC'

const base58Decoder = getBase58Decoder()
const base58Encoder = getBase58Encoder()
const base64Decoder = getBase64Decoder()
const base64Encoder = getBase64Encoder()
const transactionDecoder = getTransactionDecoder()
const compiledMsgDecoder = getCompiledTransactionMessageDecoder()

const configEncoder = getConfigEncoder()
const routeSettingsEncoder = getRouteSettingsEncoder()
const questionEncoder = getQuestionEncoder()
const sysvarClockEncoder = getSysvarClockEncoder()
const tokenEncoder = getTokenEncoder()

const attemptRequestedEncoder = getAttemptRequestedEventEncoder()
const reportAcceptedEncoder = getReportAcceptedEventEncoder()
const answerPostedEncoder = getAnswerPostedEventEncoder()
const vetoedEncoder = getVetoedEventEncoder()
const overruledEncoder = getOverruledEventEncoder()
const finalizedEncoder = getFinalizedEventEncoder()

export type FakeTx = {
	readonly signature: Signature
	readonly slot: bigint
	readonly blockTime: bigint
	readonly err: Record<string, unknown> | null
	readonly logs: ReadonlyArray<string>
	readonly status: SignatureStatus
}

export type ArweaveEntry = {
	readonly bytes: Uint8Array
	readonly readyAfterChecks: number
	checks: number
}

export type FakeDevnetWorldOptions = {
	readonly clusterTime?: bigint
	readonly slot?: bigint
	readonly routeFees?: Partial<Record<RouteKind, bigint>>
	readonly sponsorSolLamports?: bigint
	readonly sponsorUsdcMinorUnits?: bigint
	readonly walletSolLamports?: bigint
	readonly walletUsdcMinorUnits?: bigint
}

type GeneratedSigner = {
	readonly signer: KeyPairSigner
	readonly keypairBytes: Uint8Array
}

async function generateSignerWithBytes(): Promise<GeneratedSigner> {
	const keypair = await generateKeyPair(true)
	const pkcs8 = new Uint8Array(await crypto.subtle.exportKey('pkcs8', keypair.privateKey))
	const spki = new Uint8Array(await crypto.subtle.exportKey('spki', keypair.publicKey))
	const keypairBytes = new Uint8Array(64)
	keypairBytes.set(pkcs8.slice(-32), 0)
	keypairBytes.set(spki.slice(-32), 32)
	const signer = await createKeyPairSignerFromBytes(keypairBytes)
	return { signer, keypairBytes }
}

const cloneRouteConfig = (route: RouteConfigArgs, config: Config): RouteConfig => {
	const defaultPanel = () => {
		const count = countSelectedSlots(config.defaultPanelMembers)
		return {
			attemptInterval: DEFAULT_ATTEMPT_INTERVAL,
			minimumConfidence: DEFAULT_MINIMUM_CONFIDENCE,
			members: config.defaultPanelMembers,
			threshold: getMajorityThreshold(count),
		}
	}

	switch (route.__kind) {
		case 'IndependentPanel':
			return {
				__kind: 'IndependentPanel',
				panel:
					route.panel && isSome(route.panel as never)
						? some({
								attemptInterval: BigInt((route.panel as { value: { attemptInterval: number | bigint } }).value.attemptInterval),
								minimumConfidence: (route.panel as { value: { minimumConfidence: number } }).value.minimumConfidence,
								members: (route.panel as { value: { members: number } }).value.members,
								threshold: (route.panel as { value: { threshold: number } }).value.threshold,
							})
						: some(defaultPanel()),
			}
		case 'ReviewedPanel':
			return {
				__kind: 'ReviewedPanel',
				panel:
					route.panel && isSome(route.panel as never)
						? some({
								attemptInterval: BigInt((route.panel as { value: { attemptInterval: number | bigint } }).value.attemptInterval),
								minimumConfidence: (route.panel as { value: { minimumConfidence: number } }).value.minimumConfidence,
								members: (route.panel as { value: { members: number } }).value.members,
								threshold: (route.panel as { value: { threshold: number } }).value.threshold,
							})
						: some(defaultPanel()),
				review: {
					reviewer: typeof route.review.reviewer === 'string' ? route.review.reviewer : route.review.reviewer.address,
					reviewerCanOverrule: route.review.reviewerCanOverrule,
					reviewWindow: BigInt(route.review.reviewWindow),
				},
			}
		case 'TrustedAttester':
			return {
				__kind: 'TrustedAttester',
				attest: {
					attester: typeof route.attest.attester === 'string' ? route.attest.attester : route.attest.attester.address,
				},
			}
	}
}

class SimulatedOpalFailure extends Error {
	constructor(
		public readonly code: number,
		message: string,
	) {
		super(message)
		this.name = 'SimulatedOpalFailure'
	}
}

export class FakeDevnetWorld {
	clusterTime: bigint
	slot: bigint
	readonly sponsorSigner: KeyPairSigner
	readonly sponsorKeypairBytes: Uint8Array
	readonly treasurySigner: KeyPairSigner
	readonly treasuryAddress: Address
	readonly userWalletSigner: KeyPairSigner
	readonly userWalletKeypairBytes: Uint8Array
	readonly configPda: Address
	readonly routeSettingsPdas: Record<RouteKind, Address>
	readonly config: Config
	readonly routeFees: Record<RouteKind, bigint>
	readonly questions = new Map<Address, Question>()
	readonly txHistory = new Map<Address, Array<FakeTx>>()
	readonly txBySig = new Map<Signature, FakeTx>()
	readonly arweaveStore = new Map<string, ArweaveEntry>()

	private readonly solBalances = new Map<Address, bigint>()
	private readonly usdcBalances = new Map<Address, bigint>()
	private readonly ataToOwner = new Map<Address, Address>()
	private readonly usdcAtas = new Set<Address>()
	private readonly rateLimitStore = new Map<string, ReadonlyArray<number>>()

	private txCounter = 0
	private healthFailureMessage: string | null = null
	private nextSponsorError: WorkerError | null = null
	private turnstileFailureMessage: string | null = null
	private customGatewayDelayChecks = 0

	private constructor(params: {
		clusterTime: bigint
		slot: bigint
		sponsor: GeneratedSigner
		treasury: GeneratedSigner
		treasuryUsdcAta: Address
		sponsorUsdcAta: Address
		userWallet: GeneratedSigner
		userWalletUsdcAta: Address
		configPda: Address
		routeSettingsPdas: Record<RouteKind, Address>
		routeFees: Record<RouteKind, bigint>
		sponsorSolLamports: bigint
		sponsorUsdcMinorUnits: bigint
		walletSolLamports: bigint
		walletUsdcMinorUnits: bigint
	}) {
		this.clusterTime = params.clusterTime
		this.slot = params.slot
		this.sponsorSigner = params.sponsor.signer
		this.sponsorKeypairBytes = params.sponsor.keypairBytes
		this.treasurySigner = params.treasury.signer
		this.treasuryAddress = params.treasuryUsdcAta
		this.userWalletSigner = params.userWallet.signer
		this.userWalletKeypairBytes = params.userWallet.keypairBytes
		this.configPda = params.configPda
		this.routeSettingsPdas = params.routeSettingsPdas
		this.routeFees = { ...params.routeFees }

		const panelMembers = Array.from({ length: 32 }, (_, slot) => {
			if (slot === 0) return { name: encodePanelMemberName('parallel-decisions'), open: true }
			if (slot === 1) return { name: encodePanelMemberName('exa-decisions'), open: true }
			return { name: encodePanelMemberName(''), open: false }
		})

		this.config = {
			discriminator: new Uint8Array(8),
			params: {
				admin: this.sponsorSigner.address,
				feeMint: DEVNET_USDC_MINT,
				treasury: params.treasuryUsdcAta,
				forwarderProgram: FORWARDER_PROGRAM_ADDRESS,
				forwarderState: FORWARDER_STATE_ADDRESS,
				workflowOwner: new Uint8Array(20),
				workflowName: new Uint8Array(10),
			},
			panelMembers,
			defaultPanelMembers: 0b11,
			bump: 255,
			reserved: new Uint8Array(64),
		}

		this.solBalances.set(this.sponsorSigner.address, params.sponsorSolLamports)
		this.usdcBalances.set(this.sponsorSigner.address, params.sponsorUsdcMinorUnits)
		this.ataToOwner.set(params.sponsorUsdcAta, this.sponsorSigner.address)
		this.usdcAtas.add(params.sponsor.signer.address)

		this.solBalances.set(this.userWalletSigner.address, params.walletSolLamports)
		this.usdcBalances.set(this.userWalletSigner.address, params.walletUsdcMinorUnits)
		this.ataToOwner.set(params.userWalletUsdcAta, this.userWalletSigner.address)
		this.usdcAtas.add(this.userWalletSigner.address)

		this.usdcBalances.set(this.treasurySigner.address, 0n)
		this.ataToOwner.set(params.treasuryUsdcAta, this.treasurySigner.address)
		this.usdcAtas.add(this.treasurySigner.address)

		for (const id of PRESET_IDS) {
			const entry = manifest[id]
			if (entry?.arweaveTxId) {
				const bytes = serializeSpecification(PRESETS[id].specification)
				this.arweaveStore.set(entry.arweaveTxId, {
					bytes,
					readyAfterChecks: 0,
					checks: 0,
				})
			}
		}
	}

	static async create(options: FakeDevnetWorldOptions = {}): Promise<FakeDevnetWorld> {
		const [sponsor, treasury, userWallet, [configPda], indPda, revPda, attPda] = await Promise.all([
			generateSignerWithBytes(),
			generateSignerWithBytes(),
			generateSignerWithBytes(),
			findConfigPda(),
			findRouteSettingsPda(Route.IndependentPanel),
			findRouteSettingsPda(Route.ReviewedPanel),
			findRouteSettingsPda(Route.TrustedAttester),
		])
		const [sponsorUsdcAta, treasuryUsdcAta, userWalletUsdcAta] = await Promise.all([
			findUsdcAta(sponsor.signer.address),
			findUsdcAta(treasury.signer.address),
			findUsdcAta(userWallet.signer.address),
		])
		return new FakeDevnetWorld({
			clusterTime: options.clusterTime ?? DEFAULT_CLUSTER_TIME,
			slot: options.slot ?? DEFAULT_SLOT,
			sponsor,
			treasury,
			treasuryUsdcAta,
			sponsorUsdcAta,
			userWallet,
			userWalletUsdcAta,
			configPda,
			routeSettingsPdas: {
				IndependentPanel: indPda,
				ReviewedPanel: revPda,
				TrustedAttester: attPda,
			},
			routeFees: {
				IndependentPanel: options.routeFees?.IndependentPanel ?? 0n,
				ReviewedPanel: options.routeFees?.ReviewedPanel ?? 0n,
				TrustedAttester: options.routeFees?.TrustedAttester ?? 0n,
			},
			sponsorSolLamports: options.sponsorSolLamports ?? DEFAULT_SOL_LAMPORTS,
			sponsorUsdcMinorUnits: options.sponsorUsdcMinorUnits ?? DEFAULT_USDC_MINOR_UNITS,
			walletSolLamports: options.walletSolLamports ?? WALLET_SOL_LAMPORTS,
			walletUsdcMinorUnits: options.walletUsdcMinorUnits ?? WALLET_USDC_MINOR_UNITS,
		})
	}

	setHealthFailure(message: string | null): void {
		this.healthFailureMessage = message
	}

	setNextSponsorError(error: WorkerError | null): void {
		this.nextSponsorError = error
	}

	setTurnstileFailure(message: string | null): void {
		this.turnstileFailureMessage = message
	}

	setCustomGatewayDelay(checks: number): void {
		this.customGatewayDelayChecks = Math.max(0, checks)
	}

	advanceTime(seconds: bigint): void {
		this.clusterTime += seconds
		this.slot += seconds * 2n
	}

	private nextSignature(): Signature {
		this.txCounter += 1
		const bytes = new Uint8Array(64)
		bytes[0] = 0x40
		bytes[60] = (this.txCounter >>> 24) & 0xff
		bytes[61] = (this.txCounter >>> 16) & 0xff
		bytes[62] = (this.txCounter >>> 8) & 0xff
		bytes[63] = this.txCounter & 0xff
		return base58Decoder.decode(bytes) as Signature
	}

	private recordTx(
		accountKeys: ReadonlyArray<Address>,
		ixLabel: string,
		encodedEvents: ReadonlyArray<ReadonlyUint8Array>,
	): FakeTx {
		this.slot += 1n
		const signature = this.nextSignature()
		const logs = [
			`Program ${OPAL_PROGRAM_ADDRESS} invoke [1]`,
			`Program log: Instruction: ${ixLabel}`,
			...encodedEvents.map((bytes) => `Program data: ${base64Decoder.decode(bytes)}`),
			`Program ${OPAL_PROGRAM_ADDRESS} success`,
		]
		const tx: FakeTx = {
			signature,
			slot: this.slot,
			blockTime: this.clusterTime,
			err: null,
			logs,
			status: 'confirmed',
		}
		this.txBySig.set(signature, tx)
		for (const key of new Set(accountKeys)) {
			const list = this.txHistory.get(key) ?? []
			list.push(tx)
			this.txHistory.set(key, list)
		}
		return tx
	}

	private postAnswer(
		question: Question,
		questionAddr: Address,
		answer: Answer,
		decidedBy: Decider,
		now: bigint,
	): ReadonlyUint8Array {
		const finalAt =
			question.route.__kind === 'ReviewedPanel' ? now + question.route.review.reviewWindow : now
		const state =
			question.route.__kind === 'ReviewedPanel' ? QuestionState.Answered : QuestionState.Resolved
		question.answer = some(answer)
		question.decidedBy = some(decidedBy)
		question.postedAt = some(now)
		question.finalAt = some(finalAt)
		question.state = state
		if (isSome(question.attempts)) {
			question.attempts.value.requestedAt = none()
		}
		return answerPostedEncoder.encode({ question: questionAddr, answer, decidedBy })
	}

	private executeOpalInstructions(instructions: ReadonlyArray<Instruction>): Signature {
		let lastSig: Signature | null = null
		for (const ix of instructions) {
			if (ix.programAddress === ASSOCIATED_TOKEN_PROGRAM_ADDRESS) {
				const ownerMeta = ix.accounts?.[2]
				const ataMeta = ix.accounts?.[1]
				if (ownerMeta && ataMeta) {
					this.ataToOwner.set(ataMeta.address, ownerMeta.address)
					this.usdcAtas.add(ownerMeta.address)
				}
				continue
			}
			if (ix.programAddress !== OPAL_PROGRAM_ADDRESS) {
				continue
			}

			const parsed = parseOpalInstruction(ix as Instruction<typeof OPAL_PROGRAM_ADDRESS> & { data: ReadonlyUint8Array })
			const now = this.clusterTime

			switch (parsed.instructionType) {
				case OpalInstruction.CreateQuestion: {
					const creatorAddr = parsed.accounts.creator.address
					const payerAddr = parsed.accounts.payer.address
					const questionAddr = parsed.accounts.question.address
					const { id, specification, outcomeCount, askTime, deadline, route } = parsed.data

					if (askTime < now) {
						throw new SimulatedOpalFailure(OPAL_ERROR__ASK_TIME_IN_PAST, 'Ask time is in the past')
					}
					const resolvedRoute = cloneRouteConfig(route, this.config)
					const fee = this.routeFees[resolvedRoute.__kind]
					if (fee > 0n) {
						const payerBal = this.usdcBalances.get(payerAddr) ?? 0n
						if (payerBal < fee) {
							throw new SimulatedOpalFailure(1, 'Insufficient USDC balance for Route Fee')
						}
						this.usdcBalances.set(payerAddr, payerBal - fee)
						const treasuryBal = this.usdcBalances.get(this.treasurySigner.address) ?? 0n
						this.usdcBalances.set(this.treasurySigner.address, treasuryBal + fee)
					}

					const resolvedDeadline = isSome(deadline) ? deadline.value : askTime + DEFAULT_DEADLINE_AFTER_ASK_TIME
					const question: Question = {
						discriminator: new Uint8Array(8),
						creator: creatorAddr,
						state: QuestionState.Pending,
						route: resolvedRoute,
						id,
						specification,
						outcomeCount,
						askTime,
						deadline: resolvedDeadline,
						attempts:
							resolvedRoute.__kind === 'TrustedAttester'
								? none()
								: some({ counted: 0, requestNumber: 0, requestedAt: none(), lastCountedAt: none() }),
						answer: none(),
						decidedBy: none(),
						postedAt: none(),
						finalAt: none(),
						bump: 255,
					}
					this.questions.set(questionAddr, question)
					// Mirror real devnet behavior where createQuestion returns once askTime arrives.
					if (this.clusterTime < askTime) {
						this.clusterTime = askTime
					}
					lastSig = this.recordTx([questionAddr, creatorAddr, payerAddr], 'CreateQuestion', []).signature
					break
				}

				case OpalInstruction.RequestAttempt: {
					const questionAddr = parsed.accounts.question.address
					const question = this.questions.get(questionAddr)
					if (!question) {
						throw new SimulatedOpalFailure(OPAL_ERROR__QUESTION_NOT_PENDING, 'Question account not found')
					}
					if (question.route.__kind === 'TrustedAttester' || !isSome(question.attempts)) {
						throw new SimulatedOpalFailure(OPAL_ERROR__NO_PANEL_STEP, 'Question has no Panel Step')
					}
					if (now < question.askTime) {
						throw new SimulatedOpalFailure(OPAL_ERROR__BEFORE_ASK_TIME, 'Before Ask time')
					}
					if (now >= question.deadline) {
						throw new SimulatedOpalFailure(OPAL_ERROR__AT_OR_AFTER_DEADLINE, 'At or after Deadline')
					}
					if (question.state !== QuestionState.Pending) {
						throw new SimulatedOpalFailure(OPAL_ERROR__QUESTION_NOT_PENDING, 'Question is not Pending')
					}

					const attempts = question.attempts.value
					if (isSome(attempts.requestedAt)) {
						const renewableAt = attempts.requestedAt.value + RENEWAL_DELAY
						if (now < renewableAt) {
							throw new SimulatedOpalFailure(OPAL_ERROR__REQUEST_STILL_OPEN, 'Another Attempt request is still open')
						}
					}

					const encodedEvents: Array<ReadonlyUint8Array> = []
					if (attempts.requestNumber === MAX_ATTEMPT_REQUESTS) {
						encodedEvents.push(
							this.postAnswer(question, questionAddr, { __kind: 'Void' }, Decider.RequestsExceeded, now),
						)
					} else {
						const panel = isSome(question.route.panel) ? question.route.panel.value : null
						if (isSome(attempts.lastCountedAt) && panel) {
							const nextAttemptAt = attempts.lastCountedAt.value + panel.attemptInterval
							if (now < nextAttemptAt) {
								throw new SimulatedOpalFailure(
									OPAL_ERROR__ATTEMPT_INTERVAL_NOT_PASSED,
									'Attempt interval has not passed',
								)
							}
						}
						attempts.requestNumber += 1
						attempts.requestedAt = some(now)
						encodedEvents.push(
							attemptRequestedEncoder.encode({
								question: questionAddr,
								requestNumber: attempts.requestNumber,
							}),
						)
					}
					lastSig = this.recordTx([questionAddr], 'RequestAttempt', encodedEvents).signature
					break
				}

				case OpalInstruction.Veto: {
					const reviewerAddr = parsed.accounts.reviewer.address
					const questionAddr = parsed.accounts.question.address
					const question = this.questions.get(questionAddr)
					if (!question || question.route.__kind !== 'ReviewedPanel') {
						throw new SimulatedOpalFailure(OPAL_ERROR__NO_REVIEW_STEP, 'Question has no Review Step')
					}
					if (question.route.review.reviewer !== reviewerAddr) {
						throw new SimulatedOpalFailure(OPAL_ERROR__NOT_REVIEWER, 'Only the Question Reviewer can Veto or Overrule it')
					}
					if (isSome(question.finalAt) && now >= question.finalAt.value) {
						throw new SimulatedOpalFailure(OPAL_ERROR__ANSWER_FINAL, 'Answer is already final')
					}
					question.answer = some({ __kind: 'Void' })
					question.decidedBy = some(Decider.Reviewer)
					question.postedAt = some(now)
					question.finalAt = some(now)
					question.state = QuestionState.Resolved
					if (isSome(question.attempts)) {
						question.attempts.value.requestedAt = none()
					}
					lastSig = this.recordTx([questionAddr, reviewerAddr], 'Veto', [
						vetoedEncoder.encode({ question: questionAddr }),
					]).signature
					break
				}

				case OpalInstruction.Overrule: {
					const reviewerAddr = parsed.accounts.reviewer.address
					const questionAddr = parsed.accounts.question.address
					const { outcome } = parsed.data
					const question = this.questions.get(questionAddr)
					if (!question || question.route.__kind !== 'ReviewedPanel') {
						throw new SimulatedOpalFailure(OPAL_ERROR__NO_REVIEW_STEP, 'Question has no Review Step')
					}
					if (question.route.review.reviewer !== reviewerAddr) {
						throw new SimulatedOpalFailure(OPAL_ERROR__NOT_REVIEWER, 'Only the Question Reviewer can Veto or Overrule it')
					}
					if (isSome(question.finalAt) && now >= question.finalAt.value) {
						throw new SimulatedOpalFailure(OPAL_ERROR__ANSWER_FINAL, 'Answer is already final')
					}
					if (question.state !== QuestionState.Answered) {
						throw new SimulatedOpalFailure(OPAL_ERROR__QUESTION_NOT_ANSWERED, 'Question is not Answered')
					}
					if (!question.route.review.reviewerCanOverrule) {
						throw new SimulatedOpalFailure(OPAL_ERROR__OVERRULE_NOT_ALLOWED, 'Reviewer cannot Overrule')
					}
					if (outcome >= question.outcomeCount) {
						throw new SimulatedOpalFailure(OPAL_ERROR__INVALID_OUTCOME, 'Invalid Outcome index')
					}
					question.answer = some({ __kind: 'Outcome', fields: [outcome] })
					question.decidedBy = some(Decider.Reviewer)
					question.postedAt = some(now)
					question.finalAt = some(now)
					question.state = QuestionState.Resolved
					if (isSome(question.attempts)) {
						question.attempts.value.requestedAt = none()
					}
					lastSig = this.recordTx([questionAddr, reviewerAddr], 'Overrule', [
						overruledEncoder.encode({ question: questionAddr, outcome }),
					]).signature
					break
				}

				case OpalInstruction.Attest: {
					const attesterAddr = parsed.accounts.attester.address
					const questionAddr = parsed.accounts.question.address
					const { answer } = parsed.data
					const question = this.questions.get(questionAddr)
					if (!question || question.route.__kind !== 'TrustedAttester') {
						throw new SimulatedOpalFailure(OPAL_ERROR__NO_ATTEST_STEP, 'Question has no Attest Step')
					}
					if (question.route.attest.attester !== attesterAddr) {
						throw new SimulatedOpalFailure(OPAL_ERROR__NOT_ATTESTER, 'Only the Question Attester can post its Answer')
					}
					if (now < question.askTime) {
						throw new SimulatedOpalFailure(OPAL_ERROR__BEFORE_ASK_TIME, 'Before Ask time')
					}
					if (now >= question.deadline) {
						throw new SimulatedOpalFailure(OPAL_ERROR__AT_OR_AFTER_DEADLINE, 'At or after Deadline')
					}
					if (question.state !== QuestionState.Pending) {
						throw new SimulatedOpalFailure(OPAL_ERROR__QUESTION_NOT_PENDING, 'Question is not Pending')
					}
					if (answer.__kind === 'Outcome' && answer.fields[0] >= question.outcomeCount) {
						throw new SimulatedOpalFailure(OPAL_ERROR__INVALID_OUTCOME, 'Invalid Outcome index')
					}
					const eventBytes = this.postAnswer(question, questionAddr, answer, Decider.Attester, now)
					lastSig = this.recordTx([questionAddr, attesterAddr], 'Attest', [eventBytes]).signature
					break
				}

				case OpalInstruction.Finalize: {
					const questionAddr = parsed.accounts.question.address
					const question = this.questions.get(questionAddr)
					if (!question || question.state !== QuestionState.Answered) {
						throw new SimulatedOpalFailure(OPAL_ERROR__QUESTION_NOT_ANSWERED, 'Question is not Answered')
					}
					if (!isSome(question.finalAt) || now < question.finalAt.value) {
						throw new SimulatedOpalFailure(OPAL_ERROR__REVIEW_WINDOW_OPEN, 'Review window is still open')
					}
					question.state = QuestionState.Resolved
					lastSig = this.recordTx([questionAddr], 'Finalize', [
						finalizedEncoder.encode({ question: questionAddr }),
					]).signature
					break
				}

				case OpalInstruction.VoidAfterDeadline: {
					const questionAddr = parsed.accounts.question.address
					const question = this.questions.get(questionAddr)
					if (!question || question.state !== QuestionState.Pending) {
						throw new SimulatedOpalFailure(OPAL_ERROR__QUESTION_NOT_PENDING, 'Question is not Pending')
					}
					if (now < question.deadline) {
						throw new SimulatedOpalFailure(OPAL_ERROR__BEFORE_DEADLINE, 'Before Deadline')
					}
					const eventBytes = this.postAnswer(
						question,
						questionAddr,
						{ __kind: 'Void' },
						Decider.DeadlineExceeded,
						now,
					)
					lastSig = this.recordTx([questionAddr], 'VoidAfterDeadline', [eventBytes]).signature
					break
				}

				default:
					throw new OpalProgramError({ message: `Unsupported simulated instruction ${parsed.instructionType}` })
			}
		}
		if (!lastSig) {
			throw new OpalProgramError({ message: 'Transaction contained no Opal instructions' })
		}
		return lastSig
	}

	simulateReport(questionAddress: Address, report: ReportArgs): FakeTx {
		const question = this.questions.get(questionAddress)
		if (!question) {
			throw new Error(`No Question found at ${questionAddress}`)
		}
		if (question.state !== QuestionState.Pending) {
			throw new Error(`Question ${questionAddress} is not Pending (state=${question.state})`)
		}
		if (!isSome(question.attempts) || !isSome(question.attempts.value.requestedAt)) {
			throw new Error(`Question ${questionAddress} has no open Attempt request`)
		}
		const attempts = question.attempts.value
		if (report.requestNumber !== attempts.requestNumber) {
			throw new Error(
				`Report requestNumber ${report.requestNumber} does not match open request ${attempts.requestNumber}`,
			)
		}
		const now = this.clusterTime
		if (now >= question.deadline) {
			throw new Error(`Question ${questionAddress} is past its Deadline`)
		}

		type Decision = { kind: 'Uncounted' } | { kind: 'Answer'; outcome: number } | { kind: 'NoAnswer' }
		let decision: Decision

		if (report.__kind === 'UncountedRun') {
			decision = { kind: 'Uncounted' }
		} else if (report.__kind === 'SpecificationRejected') {
			decision = { kind: 'NoAnswer' }
		} else {
			if (question.route.__kind === 'TrustedAttester' || !isSome(question.route.panel)) {
				throw new Error(`Question ${questionAddress} has no Panel Step`)
			}
			const panel = question.route.panel.value
			const memberCount = countSelectedSlots(panel.members)
			if (report.picks.length !== memberCount) {
				throw new Error(`Expected ${memberCount} picks, received ${report.picks.length}`)
			}
			const votes = new Array<number>(question.outcomeCount).fill(0)
			let failedCount = 0
			let maxVotes = 0
			for (const pick of report.picks) {
				if (pick.__kind === 'Outcome') {
					if (pick.index >= question.outcomeCount) {
						throw new Error(`Pick outcome index ${pick.index} >= ${question.outcomeCount}`)
					}
					if (pick.confidence >= panel.minimumConfidence) {
						votes[pick.index] += 1
						maxVotes = Math.max(maxVotes, votes[pick.index])
					}
				} else if (pick.__kind === 'Failed') {
					failedCount += 1
				}
			}
			const winner = votes.findIndex((count) => count >= panel.threshold)
			if (winner !== -1) {
				decision = { kind: 'Answer', outcome: winner }
			} else if (maxVotes + failedCount >= panel.threshold) {
				decision = { kind: 'Uncounted' }
			} else {
				decision = { kind: 'NoAnswer' }
			}
		}

		const events: Array<ReadonlyUint8Array> = [
			reportAcceptedEncoder.encode({ question: questionAddress, report }),
		]

		if (decision.kind === 'Uncounted') {
			attempts.requestedAt = none()
		} else if (decision.kind === 'Answer') {
			attempts.counted += 1
			attempts.lastCountedAt = some(now)
			attempts.requestedAt = none()
			events.push(
				this.postAnswer(question, questionAddress, { __kind: 'Outcome', fields: [decision.outcome] }, Decider.Panel, now),
			)
		} else {
			attempts.counted += 1
			attempts.lastCountedAt = some(now)
			attempts.requestedAt = none()
			if (attempts.counted === MAX_COUNTED_ATTEMPTS) {
				events.push(
					this.postAnswer(question, questionAddress, { __kind: 'Void' }, Decider.AttemptsExceeded, now),
				)
			}
		}

		return this.recordTx([questionAddress], 'OnReport', events)
	}

	private getAccountInfoValue(pubkey: Address): {
		data: [string, 'base64']
		executable: boolean
		lamports: number
		owner: string
		rentEpoch: number
		space: number
	} | null {
		const encodeValue = (bytes: ReadonlyUint8Array, owner: Address) => ({
			data: [base64Decoder.decode(bytes), 'base64'] as [string, 'base64'],
			executable: false,
			lamports: 1_000_000,
			owner,
			rentEpoch: 0,
			space: bytes.length,
		})

		if (pubkey === SYSVAR_CLOCK_ADDRESS) {
			const bytes = sysvarClockEncoder.encode({
				slot: this.slot,
				epochStartTimestamp: unixTimestamp(this.clusterTime - 10_000n),
				epoch: 10n,
				leaderScheduleEpoch: 11n,
				unixTimestamp: unixTimestamp(this.clusterTime),
			})
			return encodeValue(bytes, SYSVAR_OWNER_ADDRESS)
		}
		if (pubkey === this.configPda) {
			return encodeValue(configEncoder.encode(this.config), OPAL_PROGRAM_ADDRESS)
		}
		for (const kind of ['IndependentPanel', 'ReviewedPanel', 'TrustedAttester'] as const) {
			if (pubkey === this.routeSettingsPdas[kind]) {
				const bytes = routeSettingsEncoder.encode({
					route: Route[kind],
					params: { fee: this.routeFees[kind] },
					bump: 255,
					reserved: new Uint8Array(64),
				})
				return encodeValue(bytes, OPAL_PROGRAM_ADDRESS)
			}
		}
		const question = this.questions.get(pubkey)
		if (question) {
			return encodeValue(questionEncoder.encode(question), OPAL_PROGRAM_ADDRESS)
		}
		const owner = this.ataToOwner.get(pubkey)
		if (owner && this.usdcAtas.has(owner)) {
			const bytes = tokenEncoder.encode({
				mint: DEVNET_USDC_MINT,
				owner,
				amount: this.usdcBalances.get(owner) ?? 0n,
				delegate: null,
				state: 1,
				isNative: null,
				delegatedAmount: 0n,
				closeAuthority: null,
			})
			return encodeValue(bytes, TOKEN_PROGRAM_ADDRESS)
		}
		return null
	}

	private handleSingleRpc(req: { id?: unknown; method: string; params?: unknown[] }): Record<string, unknown> {
		const id = req.id ?? null
		const params = Array.isArray(req.params) ? req.params : []
		const slot = Number(this.slot)

		switch (req.method) {
			case 'getAccountInfo': {
				const pubkey = address(String(params[0]))
				return { jsonrpc: '2.0', id, result: { context: { slot }, value: this.getAccountInfoValue(pubkey) } }
			}
			case 'getMultipleAccounts': {
				const pubkeys = (Array.isArray(params[0]) ? params[0] : []).map((k) => address(String(k)))
				return {
					jsonrpc: '2.0',
					id,
					result: { context: { slot }, value: pubkeys.map((pk) => this.getAccountInfoValue(pk)) },
				}
			}
			case 'getBalance': {
				const pubkey = address(String(params[0]))
				return {
					jsonrpc: '2.0',
					id,
					result: { context: { slot }, value: Number(this.solBalances.get(pubkey) ?? 0n) },
				}
			}
			case 'getTokenAccountBalance': {
				const ata = address(String(params[0]))
				const owner = this.ataToOwner.get(ata)
				const amount = owner ? this.usdcBalances.get(owner) ?? 0n : 0n
				return {
					jsonrpc: '2.0',
					id,
					result: {
						context: { slot },
						value: {
							amount: amount.toString(),
							decimals: 6,
							uiAmount: Number(amount) / 1e6,
							uiAmountString: formatUsdc(amount),
						},
					},
				}
			}
			case 'getLatestBlockhash':
				return {
					jsonrpc: '2.0',
					id,
					result: {
						context: { slot },
						value: { blockhash: LATEST_BLOCKHASH, lastValidBlockHeight: slot + 150 },
					},
				}
			case 'getSignatureStatuses': {
				const sigs = (Array.isArray(params[0]) ? params[0] : []) as Signature[]
				const value = sigs.map((sig) => {
					const tx = this.txBySig.get(sig)
					if (!tx) return null
					return {
						slot: Number(tx.slot),
						confirmations: 1,
						err: tx.err,
						confirmationStatus: 'confirmed',
					}
				})
				return { jsonrpc: '2.0', id, result: { context: { slot }, value } }
			}
			case 'getSignaturesForAddress': {
				const addr = address(String(params[0]))
				const opts = (params[1] ?? {}) as { limit?: number }
				const entries = [...(this.txHistory.get(addr) ?? [])].reverse()
				const limited = typeof opts.limit === 'number' ? entries.slice(0, opts.limit) : entries
				const result = limited.map((tx) => ({
					signature: tx.signature,
					slot: Number(tx.slot),
					err: tx.err,
					memo: null,
					blockTime: Number(tx.blockTime),
					confirmationStatus: 'confirmed',
				}))
				return { jsonrpc: '2.0', id, result }
			}
			case 'getTransaction': {
				const sig = params[0] as Signature
				const tx = this.txBySig.get(sig)
				if (!tx) {
					return { jsonrpc: '2.0', id, result: null }
				}
				return {
					jsonrpc: '2.0',
					id,
					result: {
						slot: Number(tx.slot),
						blockTime: Number(tx.blockTime),
						meta: { err: tx.err, logMessages: [...tx.logs] },
						transaction: {
							message: {
								accountKeys: [],
								header: {
									numReadonlySignedAccounts: 0,
									numReadonlyUnsignedAccounts: 0,
									numRequiredSignatures: 1,
								},
								instructions: [],
								recentBlockhash: LATEST_BLOCKHASH,
							},
							signatures: [tx.signature],
						},
					},
				}
			}
			case 'getSlot':
				return { jsonrpc: '2.0', id, result: slot }
			case 'getBlockTime':
				return { jsonrpc: '2.0', id, result: Number(this.clusterTime) }
			case 'isBlockhashValid':
				return { jsonrpc: '2.0', id, result: { context: { slot }, value: true } }
			case 'getFeeForMessage':
				return { jsonrpc: '2.0', id, result: { context: { slot }, value: 5000 } }
			case 'getMinimumBalanceForRentExemption':
				return { jsonrpc: '2.0', id, result: 1_500_000 }
			case 'simulateTransaction':
				return { jsonrpc: '2.0', id, result: { context: { slot }, value: { err: null, logs: [], unitsConsumed: 50_000 } } }
			case 'sendTransaction': {
				const wireBase64 = String(params[0])
				const wireBytes = base64Encoder.encode(wireBase64)
				const decodedTx = transactionDecoder.decode(wireBytes)
				const compiledMsg = compiledMsgDecoder.decode(decodedTx.messageBytes)
				const decompiled = decompileTransactionMessage(compiledMsg)
				try {
					const signature = this.executeOpalInstructions(decompiled.instructions)
					return { jsonrpc: '2.0', id, result: signature }
				} catch (thrown) {
					if (thrown instanceof SimulatedOpalFailure) {
						return {
							jsonrpc: '2.0',
							id,
							error: {
								code: -32002,
								message: `Transaction simulation failed: Error processing Instruction 0: custom program error: 0x${thrown.code.toString(16)}`,
								data: {
									err: { InstructionError: [0, { Custom: thrown.code }] },
									logs: [thrown.message],
								},
							},
						}
					}
					return {
						jsonrpc: '2.0',
						id,
						error: {
							code: -32002,
							message: thrown instanceof Error ? thrown.message : String(thrown),
						},
					}
				}
			}
			default:
				return {
					jsonrpc: '2.0',
					id,
					error: { code: -32601, message: `Unsupported RPC method: ${req.method}` },
				}
		}
	}

	makeWorkerLayer(): Layer.Layer<WorkerServices> {
		const env: Env = {
			DEVNET_RPC_URL: 'https://fake-rpc.local',
			DEMO_PAYER_PRIVATE_KEY: base58Decoder.decode(this.sponsorKeypairBytes),
			ARWEAVE_GATEWAYS: `${PRIMARY_ARWEAVE_GATEWAY},${SECONDARY_ARWEAVE_GATEWAY}`,
			MAX_QUESTIONS_PER_HOUR: '100',
			MAX_ATTEMPTS_PER_HOUR: '100',
			MAX_QUESTIONS_PER_DAY: '500',
		}

		return Layer.mergeAll(
			Layer.succeed(WorkerEnv, env),
			makeInMemoryRateLimitStoreLayer(this.rateLimitStore),
			Layer.succeed(TurnstileService, {
				verify: () => {
					if (this.turnstileFailureMessage) {
						return Effect.fail(new TurnstileFailedError({ message: this.turnstileFailureMessage }))
					}
					return Effect.void
				},
			}),
			Layer.succeed(ArweaveService, {
				uploadDataItem: (raw, fallbackId) =>
					Effect.sync(() => {
						const payloadBytes = Uint8Array.from(new DataItem(Buffer.from(raw)).rawData)
						const txId = ARWEAVE_TX_ID_REGEX.test(fallbackId)
							? fallbackId
							: `${fallbackId}${'A'.repeat(43)}`.slice(0, 43)
						this.arweaveStore.set(txId, {
							bytes: payloadBytes,
							readyAfterChecks: this.customGatewayDelayChecks,
							checks: 0,
						})
						return txId
					}),
				fetchRaw: (gateway, txId) =>
					Effect.sync(() => {
						const entry = this.arweaveStore.get(txId)
						if (!entry) return null
						if (gateway === PRIMARY_ARWEAVE_GATEWAY) {
							entry.checks += 1
						}
						if (entry.checks < entry.readyAfterChecks) {
							return null
						}
						return entry.bytes
					}),
			}),
			Layer.succeed(SolanaSponsorService, {
				getSponsorSigner: () =>
					Effect.succeed({
						signer: this.sponsorSigner,
						keypairBytes: this.sponsorKeypairBytes,
					}),
				getClusterTime: () => Effect.sync(() => this.clusterTime),
				getSponsorBalances: (owner) =>
					Effect.sync(() => ({
						solLamports: this.solBalances.get(owner) ?? 0n,
						usdcMinorUnits: this.usdcBalances.get(owner) ?? 0n,
						usdcAtaExists: this.usdcAtas.has(owner),
					})),
				fetchHealthAccounts: () => {
					if (this.healthFailureMessage !== null) {
						return Effect.fail(new InternalWorkerError({ message: this.healthFailureMessage }))
					}
					return Effect.succeed({
						config: this.config,
						routeFees: { ...this.routeFees },
						clusterTime: this.clusterTime,
					})
				},
				fetchQuestion: (questionAddress) => {
					const question = this.questions.get(questionAddress)
					if (!question) {
						return Effect.fail(
							new InternalWorkerError({ message: `Question account not found: ${questionAddress}` }),
						)
					}
					return Effect.succeed(question)
				},
				sendTransaction: (_payer, instructions) => {
					if (this.nextSponsorError !== null) {
						const err = this.nextSponsorError
						this.nextSponsorError = null
						return Effect.fail(err)
					}
					try {
						const sig = this.executeOpalInstructions(instructions)
						return Effect.succeed(sig)
					} catch (thrown) {
						if (thrown instanceof SimulatedOpalFailure) {
							if (thrown.code === OPAL_ERROR__ASK_TIME_IN_PAST) {
								return Effect.fail(new AskTimeInPastError({ message: thrown.message }))
							}
							if (thrown.code === OPAL_ERROR__NOT_REVIEWER) {
								return Effect.fail(new NotReviewerError({ message: thrown.message }))
							}
							if (thrown.code === OPAL_ERROR__NOT_ATTESTER) {
								return Effect.fail(new NotAttesterError({ message: thrown.message }))
							}
							return Effect.fail(new OpalProgramError({ message: thrown.message }))
						}
						return Effect.fail(
							new InternalWorkerError({
								message: thrown instanceof Error ? thrown.message : String(thrown),
							}),
						)
					}
				},
				getSignatureStatus: (signature) =>
					Effect.sync(() => {
						const tx = this.txBySig.get(signature)
						return tx ? tx.status : 'confirmed'
					}),
				getTransactionLogs: (signature) =>
					Effect.sync(() => this.txBySig.get(signature)?.logs ?? []),
				proxyRpc: (payload) =>
					Effect.sync(() => {
						const result = Array.isArray(payload)
							? payload.map((item) => this.handleSingleRpc(item as { id?: unknown; method: string; params?: unknown[] }))
							: this.handleSingleRpc(payload as { id?: unknown; method: string; params?: unknown[] })
						return {
							status: 200,
							body: JSON.stringify(result),
						}
					}),
			}),
		)
	}
}

export const installFetchShim = (world: FakeDevnetWorld): (() => void) => {
	const originalFetch = globalThis.fetch
	const layer = world.makeWorkerLayer()

	globalThis.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
		const rawUrl =
			typeof input === 'string'
				? input
				: input instanceof URL
					? input.toString()
					: input.url
		const url = new URL(rawUrl, 'http://localhost:3000')
		if (url.pathname.startsWith('/api/')) {
			const request =
				input instanceof Request
					? new Request(url.toString(), {
							method: input.method,
							headers: input.headers,
							body: input.method === 'GET' || input.method === 'HEAD' ? undefined : await input.clone().arrayBuffer(),
						})
					: new Request(url.toString(), {
							method: init?.method,
							headers: init?.headers,
							body: init?.body,
						})
			return handleRequestWithLayer(request, layer)
		}
		return originalFetch(input, init)
	}

	return () => {
		globalThis.fetch = originalFetch
	}
}

export const encodeSignedWireTx = async (
	unsignedWireBytes: Uint8Array,
	signer: KeyPairSigner,
): Promise<{ signatureBytes: Uint8Array }> => {
	const decodedTx = transactionDecoder.decode(unsignedWireBytes)
	const compiledMsg = compiledMsgDecoder.decode(decodedTx.messageBytes)
	const decompiled = decompileTransactionMessage(compiledMsg)
	// Keep the compiled transaction intact; sign messageBytes with WebCrypto keypair if needed,
	// or return the first signature slot after sending via /api/rpc.
	const compiled = compileTransaction(decompiled)
	const wireBase64 = base64Decoder.decode(unsignedWireBytes)
	void signer
	void compiled
	const res = await fetch('/api/rpc', {
		method: 'POST',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify({
			jsonrpc: '2.0',
			id: 1,
			method: 'sendTransaction',
			params: [wireBase64, { encoding: 'base64', preflightCommitment: 'confirmed' }],
		}),
	})
	const json = (await res.json()) as { result?: string; error?: { message: string } }
	if (json.error || !json.result) {
		throw new Error(json.error?.message ?? 'Mock wallet sendTransaction failed')
	}
	return { signatureBytes: Uint8Array.from(base58Encoder.encode(json.result)) }
}
