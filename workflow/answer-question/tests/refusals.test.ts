// Every refusal and security check, on each Route it applies to: who may sign
// or report, which Step an instruction needs, both sides of every time
// boundary, the limits on a Question's configuration, the accounts each
// instruction takes, and the state a Question must be in.
import { describe, expect, test } from 'bun:test'
import { TOKEN_PROGRAM_ADDRESS } from '@solana-program/token'
import { AccountRole, type Address, createNoopSigner, type Instruction, type TransactionSigner } from '@solana/kit'
import {
	answer,
	DEFAULT_ATTEMPT_INTERVAL,
	DEFAULT_MINIMUM_CONFIDENCE,
	getAddPanelMemberInstructionAsync,
	getAttestInstruction,
	getFinalizeInstruction,
	getOnReportInstructionAsync,
	getOverruleInstruction,
	getReportEncoder,
	getRequestAttemptInstruction,
	getSetDefaultPanelMembersInstructionAsync,
	getSetPanelMemberOpenInstructionAsync,
	getUpdateConfigInstructionAsync,
	getUpdateRouteSettingsInstructionAsync,
	getVetoInstruction,
	getVoidAfterDeadlineInstruction,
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
	OPAL_ERROR__ANSWER_FINAL,
	OPAL_ERROR__ASK_TIME_IN_PAST,
	OPAL_ERROR__AT_OR_AFTER_DEADLINE,
	OPAL_ERROR__ATTEMPT_INTERVAL_NOT_PASSED,
	OPAL_ERROR__BEFORE_ASK_TIME,
	OPAL_ERROR__BEFORE_DEADLINE,
	OPAL_ERROR__DUPLICATE_PANEL_MEMBER_NAME,
	OPAL_ERROR__INVALID_ATTEMPT_INTERVAL,
	OPAL_ERROR__INVALID_DEADLINE,
	OPAL_ERROR__INVALID_MINIMUM_CONFIDENCE,
	OPAL_ERROR__INVALID_OUTCOME,
	OPAL_ERROR__INVALID_OUTCOME_COUNT,
	OPAL_ERROR__INVALID_PANEL_MEMBER_NAME,
	OPAL_ERROR__INVALID_PANEL_MEMBERS,
	OPAL_ERROR__INVALID_REPORT,
	OPAL_ERROR__INVALID_REVIEW_WINDOW,
	OPAL_ERROR__INVALID_SPECIFICATION_LENGTH,
	OPAL_ERROR__INVALID_THRESHOLD,
	OPAL_ERROR__NO_ATTEST_STEP,
	OPAL_ERROR__NO_PANEL_STEP,
	OPAL_ERROR__NO_REVIEW_STEP,
	OPAL_ERROR__NOT_ADMIN,
	OPAL_ERROR__NOT_ATTESTER,
	OPAL_ERROR__NOT_REVIEWER,
	OPAL_ERROR__NOT_UPGRADE_AUTHORITY,
	OPAL_ERROR__OVERRULE_NOT_ALLOWED,
	OPAL_ERROR__PANEL_MEMBER_IN_DEFAULTS,
	OPAL_ERROR__PANEL_MEMBER_SLOTS_FULL,
	OPAL_ERROR__QUESTION_NOT_ANSWERED,
	OPAL_ERROR__QUESTION_NOT_PENDING,
	OPAL_ERROR__REQUEST_STILL_OPEN,
	OPAL_ERROR__REVIEW_WINDOW_OPEN,
	OPAL_ERROR__UNUSED_PANEL_MEMBER_SLOT,
	OPAL_ERROR__WRONG_FORWARDER_AUTHORITY,
	OPAL_ERROR__WRONG_FORWARDER_STATE,
	OPAL_ERROR__WRONG_ROUTE_SETTINGS,
	OPAL_ERROR__WRONG_WORKFLOW_NAME,
	OPAL_ERROR__WRONG_WORKFLOW_OWNER,
	PANEL_MEMBER_NAME_LENGTH,
	PANEL_MEMBER_SLOTS,
	type PanelConfigArgs,
	type ReportArgs,
	RENEWAL_DELAY,
} from '../opal-client'
import {
	ASK_TIME,
	type Chain,
	concatBytes,
	createChain,
	DEFAULT_DEADLINE,
	encodePanelMemberName,
	FAILED_PICK,
	FORWARDER_STATE,
	getForwarderAuthority,
	getRoutes,
	hasStep,
	OUTCOME_COUNT,
	outcomePick,
	PANEL_MEMBERS,
	type QuestionOptions,
	REVIEW_WINDOW,
	ROUTE_ACCOUNTS,
	ROUTE_KINDS,
	type RouteKind,
	type Step,
	TOKEN_EXTENSIONS_PROGRAM,
	UNKNOWN_PICK,
	USDC,
	WORKFLOW,
	WRAPPED_SOL,
} from './chain'

// Anchor's own error codes, from its `ErrorCode`, which the Kit client doesn't carry.
const ANCHOR_ERROR__CONSTRAINT_ADDRESS = 2012
const ANCHOR_ERROR__CONSTRAINT_TOKEN_MINT = 2014
const ANCHOR_ERROR__ACCOUNT_OWNED_BY_WRONG_PROGRAM = 3007
const ANCHOR_ERROR__INVALID_PROGRAM_ID = 3008
const ANCHOR_ERROR__ACCOUNT_NOT_SIGNER = 3010
const ANCHOR_ERROR__ACCOUNT_NOT_INITIALIZED = 3012

const BOB = 1
const CAROL = 2

/** `instruction` with the account at `original` replaced by `substitute`, in the role given or the same role. */
const replaceAccount = (instruction: Instruction, original: Address, substitute: Address, role?: AccountRole) => ({
	...instruction,
	accounts: instruction.accounts?.map((account) =>
		account.address === original ? { address: substitute, role: role ?? account.role } : account,
	),
})

describe('who may sign', () => {
	test('only the upgrade authority initializes the Config', async () => {
		const chain = await createChain({ config: false, routeAccounts: false })
		expect(chain.getRefusal([await chain.getInitializeConfigInstruction(chain.createSigner())])).toBe(
			OPAL_ERROR__NOT_UPGRADE_AUTHORITY,
		)
	})

	test('only the Admin updates the Config, and an Admin who hands it over no longer can', async () => {
		const chain = await createChain()
		const newAdmin = chain.createSigner()
		const params = { ...chain.configParams, admin: newAdmin.address }
		const update = (admin: TransactionSigner) => getUpdateConfigInstructionAsync({ admin, treasury: params.treasury, params })
		expect(chain.getRefusal([await update(newAdmin)])).toBe(OPAL_ERROR__NOT_ADMIN)
		chain.send([await update(chain.admin)])
		expect(chain.getRefusal([await update(chain.admin)])).toBe(OPAL_ERROR__NOT_ADMIN)
		chain.send([await update(newAdmin)])
	})

	test('only the Admin manages Panel members and default Panel members', async () => {
		const chain = await createChain()
		const impostor = chain.createSigner()
		const adminInstructions: Array<[string, Instruction]> = [
			[
				'add_panel_member',
				await getAddPanelMemberInstructionAsync({ admin: impostor, name: encodePanelMemberName('impostor-member') }),
			],
			['set_panel_member_open', await getSetPanelMemberOpenInstructionAsync({ admin: impostor, slot: 1, open: false })],
			[
				'set_default_panel_members',
				await getSetDefaultPanelMembersInstructionAsync({ admin: impostor, defaultPanelMembers: 0b1 }),
			],
		]
		for (const [, instruction] of adminInstructions) {
			expect(chain.getRefusal([instruction])).toBe(OPAL_ERROR__NOT_ADMIN)
		}
	})

	for (const route of ROUTE_KINDS) {
		test(`only the Admin initializes or updates the account of ${route}`, async () => {
			const chain = await createChain({ routeAccounts: false })
			const impostor = chain.createSigner()
			expect(chain.getRefusal([await chain.getInitializeRouteAccountInstruction(route, impostor)])).toBe(OPAL_ERROR__NOT_ADMIN)
			chain.send([await chain.getInitializeRouteAccountInstruction(route)])
			const update = await getUpdateRouteSettingsInstructionAsync({
				admin: impostor,
				routeSettings: ROUTE_ACCOUNTS[route],
				params: { fee: 0n },
			})
			expect(chain.getRefusal([update])).toBe(OPAL_ERROR__NOT_ADMIN)
		})
	}

	/** Each instruction only a Step's own signer sends, signed by whoever a test chooses. */
	const STEP_INSTRUCTIONS: Array<{
		name: string
		step: Step
		withoutStep: number
		wrongSigner: number
		build: (signer: TransactionSigner, question: Address) => Instruction
	}> = [
		{
			name: 'a Veto',
			step: 'Review',
			withoutStep: OPAL_ERROR__NO_REVIEW_STEP,
			wrongSigner: OPAL_ERROR__NOT_REVIEWER,
			build: (reviewer, question) => getVetoInstruction({ reviewer, question }),
		},
		{
			name: 'an Overrule',
			step: 'Review',
			withoutStep: OPAL_ERROR__NO_REVIEW_STEP,
			wrongSigner: OPAL_ERROR__NOT_REVIEWER,
			build: (reviewer, question) => getOverruleInstruction({ reviewer, question, outcome: BOB }),
		},
		{
			name: 'an Attest',
			step: 'Attest',
			withoutStep: OPAL_ERROR__NO_ATTEST_STEP,
			wrongSigner: OPAL_ERROR__NOT_ATTESTER,
			build: (attester, question) => getAttestInstruction({ attester, question, answer: answer('Outcome', [BOB]) }),
		},
	]
	for (const { name, step, withoutStep, wrongSigner, build } of STEP_INSTRUCTIONS) {
		for (const route of getRoutes(step)) {
			test(`${name} signed by anyone but the Question's own signer is refused on ${route}`, async () => {
				const chain = await createChain()
				const question = await chain.ask({ route })
				expect(chain.getRefusal([build(chain.anyone, question)])).toBe(wrongSigner)
			})
		}
		for (const route of getRoutes(step, false)) {
			test(`${name} is refused on ${route}, which has no ${step} Step`, async () => {
				const chain = await createChain()
				const question = await chain.ask({ route })
				expect(chain.getRefusal([build(chain.anyone, question)])).toBe(withoutStep)
			})
		}
	}
	for (const route of getRoutes('Panel', false)) {
		test(`an Attempt request is refused on ${route}, which has no Panel Step`, async () => {
			const chain = await createChain()
			const question = await chain.ask({ route })
			expect(chain.getRefusal([getRequestAttemptInstruction({ question })])).toBe(OPAL_ERROR__NO_PANEL_STEP)
		})
	}
})

describe('who may report', () => {
	const REPORT: ReportArgs = { __kind: 'AttemptResult', requestNumber: 1, picks: [outcomePick(BOB)] }

	/** A Question on the Independent panel with Attempt request 1 open. */
	const askAndRequest = async (panel: PanelConfigArgs | null = null) => {
		const chain = await createChain()
		const question = await chain.ask({ route: 'IndependentPanel', panel })
		chain.requestAttempt(question)
		return { chain, question }
	}

	test('a report through another forwarder state, or from another workflow owner or name, is refused', async () => {
		const { chain, question } = await askAndRequest()
		// Anyone can initialize a forwarder state under the forwarder. This one is devnet's, copied to another address.
		const otherForwarderState = chain.createSigner().address
		const forwarderState = chain.svm.getAccount(FORWARDER_STATE)
		if (forwarderState.exists) {
			chain.svm.setAccount({ ...forwarderState, address: otherForwarderState })
		}
		const refusals: Array<[Parameters<Chain['getReportInstruction']>[2], number]> = [
			[{ forwarderState: otherForwarderState }, OPAL_ERROR__WRONG_FORWARDER_STATE],
			[{ workflow: { ...WORKFLOW, owner: new Uint8Array(20).fill(0xbb) } }, OPAL_ERROR__WRONG_WORKFLOW_OWNER],
			[{ workflow: { ...WORKFLOW, name: new TextEncoder().encode('0f1e2d3c4b') } }, OPAL_ERROR__WRONG_WORKFLOW_NAME],
		]
		for (const [options, error] of refusals) {
			expect(chain.getRefusal([await chain.getReportInstruction(question, REPORT, options)])).toBe(error)
		}
		chain.send([await chain.getReportInstruction(question, REPORT)])
	})

	test('a report that the forwarder, signing as its authority for Opal, does not deliver is refused', async () => {
		const { chain, question } = await askAndRequest()
		const forwarderAuthority = await getForwarderAuthority(FORWARDER_STATE)
		const callOpal = (authority: TransactionSigner) =>
			getOnReportInstructionAsync({
				forwarderState: FORWARDER_STATE,
				forwarderAuthority: authority,
				question,
				metadata: concatBytes(new Uint8Array(32), WORKFLOW.name, WORKFLOW.owner, new Uint8Array(2)),
				report: getReportEncoder().encode(REPORT),
			})
		expect(chain.getRefusal([await callOpal(chain.createSigner())])).toBe(OPAL_ERROR__WRONG_FORWARDER_AUTHORITY)
		// Only the forwarder can sign for its authority, a PDA, so a call naming it doesn't carry its signature.
		const unsigned = replaceAccount(
			await callOpal(createNoopSigner(forwarderAuthority)),
			forwarderAuthority,
			forwarderAuthority,
			AccountRole.READONLY,
		)
		expect(chain.getRefusal([unsigned])).toBe(ANCHOR_ERROR__ACCOUNT_NOT_SIGNER)
	})

	test("a payload that isn't a Report is refused", async () => {
		const { chain, question } = await askAndRequest()
		const attemptResult = getReportEncoder().encode(REPORT)
		const specificationRejected = getReportEncoder().encode({ __kind: 'SpecificationRejected', requestNumber: 1 })
		const uncountedRun = getReportEncoder().encode({ __kind: 'UncountedRun', requestNumber: 1 })
		// A Report's first byte is its kind's index, and there are three kinds.
		const unknownKind = concatBytes(new Uint8Array([3]), uncountedRun.subarray(1))
		const trailingByte = new Uint8Array([0])
		for (const payload of [
			attemptResult.subarray(0, -1),
			concatBytes(attemptResult, trailingByte),
			concatBytes(specificationRejected, trailingByte),
			concatBytes(uncountedRun, trailingByte),
			unknownKind,
		]) {
			expect(chain.getRefusal([await chain.getReportInstruction(question, payload)])).toBe(OPAL_ERROR__INVALID_REPORT)
		}
	})

	test('a Report with wrong pick count, invalid Outcome or confidence over 10,000 is refused and leaves the request open', async () => {
		const panel: PanelConfigArgs = {
			attemptInterval: DEFAULT_ATTEMPT_INTERVAL,
			minimumConfidence: DEFAULT_MINIMUM_CONFIDENCE,
			members: 0b11,
			threshold: 2,
		}
		const { chain, question } = await askAndRequest(panel)
		const badReports: Array<ReportArgs> = [
			{ __kind: 'AttemptResult', requestNumber: 1, picks: [outcomePick(BOB)] },
			{ __kind: 'AttemptResult', requestNumber: 1, picks: [outcomePick(BOB), outcomePick(BOB), UNKNOWN_PICK] },
			{ __kind: 'AttemptResult', requestNumber: 1, picks: [outcomePick(OUTCOME_COUNT), outcomePick(BOB)] },
			{ __kind: 'AttemptResult', requestNumber: 1, picks: [outcomePick(BOB), outcomePick(BOB, MAX_MINIMUM_CONFIDENCE + 1)] },
		]
		for (const badReport of badReports) {
			expect(chain.getRefusal([await chain.getReportInstruction(question, badReport)])).toBe(OPAL_ERROR__INVALID_REPORT)
			expect(chain.getAttempts(question).requestedAt).toEqual({ __option: 'Some', value: ASK_TIME })
		}
		// Valid picks still succeed on the open request.
		await chain.sendReport(question, {
			__kind: 'AttemptResult',
			requestNumber: 1,
			picks: [outcomePick(BOB), outcomePick(BOB)],
		})
	})
})

describe('both sides of every time boundary', () => {
	/**
	 * Each time boundary: the instructions it applies to, on a Question set up
	 * for them, the time just on the side they are refused and the time just
	 * on the side they are accepted.
	 */
	const BOUNDARIES: Array<{
		name: string
		routes: Array<RouteKind>
		error: number
		setUp: (chain: Chain, route: RouteKind) => Promise<{ instructions: Array<Instruction>; refusedAt: bigint; acceptedAt: bigint }>
	}> = [
		{
			name: 'creation, once its Ask time has passed',
			routes: ROUTE_KINDS,
			error: OPAL_ERROR__ASK_TIME_IN_PAST,
			setUp: async (chain, route) => ({
				instructions: [await chain.getCreateQuestionInstruction({ route })],
				refusedAt: ASK_TIME + 1n,
				acceptedAt: ASK_TIME,
			}),
		},
		{
			name: 'an Attempt request, before the Ask time',
			routes: getRoutes('Panel'),
			error: OPAL_ERROR__BEFORE_ASK_TIME,
			setUp: async (chain, route) => ({
				instructions: [getRequestAttemptInstruction({ question: await chain.ask({ route }) })],
				refusedAt: ASK_TIME - 1n,
				acceptedAt: ASK_TIME,
			}),
		},
		{
			name: 'an Attempt request, at the Deadline',
			routes: getRoutes('Panel'),
			error: OPAL_ERROR__AT_OR_AFTER_DEADLINE,
			setUp: async (chain, route) => ({
				instructions: [getRequestAttemptInstruction({ question: await chain.ask({ route }) })],
				refusedAt: DEFAULT_DEADLINE,
				acceptedAt: DEFAULT_DEADLINE - 1n,
			}),
		},
		{
			name: 'an Attempt request, until the Attempt interval has passed since the last counted Attempt',
			routes: getRoutes('Panel'),
			error: OPAL_ERROR__ATTEMPT_INTERVAL_NOT_PASSED,
			setUp: async (chain, route) => {
				const question = await chain.ask({ route })
				await chain.countNoAnswer(question)
				return {
					instructions: [getRequestAttemptInstruction({ question })],
					refusedAt: ASK_TIME + DEFAULT_ATTEMPT_INTERVAL - 1n,
					acceptedAt: ASK_TIME + DEFAULT_ATTEMPT_INTERVAL,
				}
			},
		},
		{
			name: 'an Attempt request, while another is open until it can be renewed',
			routes: getRoutes('Panel'),
			error: OPAL_ERROR__REQUEST_STILL_OPEN,
			setUp: async (chain, route) => {
				const question = await chain.ask({ route })
				chain.requestAttempt(question)
				return {
					instructions: [getRequestAttemptInstruction({ question })],
					refusedAt: ASK_TIME + RENEWAL_DELAY - 1n,
					acceptedAt: ASK_TIME + RENEWAL_DELAY,
				}
			},
		},
		{
			name: 'an Attest, before the Ask time',
			routes: getRoutes('Attest'),
			error: OPAL_ERROR__BEFORE_ASK_TIME,
			setUp: async (chain, route) => ({
				instructions: [
					getAttestInstruction({ attester: chain.attester, question: await chain.ask({ route }), answer: answer('Void') }),
				],
				refusedAt: ASK_TIME - 1n,
				acceptedAt: ASK_TIME,
			}),
		},
		{
			name: 'an Attest, at the Deadline',
			routes: getRoutes('Attest'),
			error: OPAL_ERROR__AT_OR_AFTER_DEADLINE,
			setUp: async (chain, route) => ({
				instructions: [
					getAttestInstruction({ attester: chain.attester, question: await chain.ask({ route }), answer: answer('Void') }),
				],
				refusedAt: DEFAULT_DEADLINE,
				acceptedAt: DEFAULT_DEADLINE - 1n,
			}),
		},
		{
			name: 'voiding, before the Deadline',
			routes: ROUTE_KINDS,
			error: OPAL_ERROR__BEFORE_DEADLINE,
			setUp: async (chain, route) => ({
				instructions: [getVoidAfterDeadlineInstruction({ question: await chain.ask({ route }) })],
				refusedAt: DEFAULT_DEADLINE - 1n,
				acceptedAt: DEFAULT_DEADLINE,
			}),
		},
		{
			name: "a Veto, once a Panel Answer's Review window has ended",
			routes: getRoutes('Review'),
			error: OPAL_ERROR__ANSWER_FINAL,
			setUp: async (chain, route) => {
				const question = await chain.ask({ route })
				await chain.countAttempt(question, [outcomePick(BOB)])
				return {
					instructions: [getVetoInstruction({ reviewer: chain.reviewer, question })],
					refusedAt: ASK_TIME + REVIEW_WINDOW,
					acceptedAt: ASK_TIME + REVIEW_WINDOW - 1n,
				}
			},
		},
		{
			name: "an Overrule, once a Panel Answer's Review window has ended",
			routes: getRoutes('Review'),
			error: OPAL_ERROR__ANSWER_FINAL,
			setUp: async (chain, route) => {
				const question = await chain.ask({ route })
				await chain.countAttempt(question, [outcomePick(BOB)])
				return {
					instructions: [getOverruleInstruction({ reviewer: chain.reviewer, question, outcome: CAROL })],
					refusedAt: ASK_TIME + REVIEW_WINDOW,
					acceptedAt: ASK_TIME + REVIEW_WINDOW - 1n,
				}
			},
		},
		{
			name: "finalizing, before a Panel Answer's Review window has ended",
			routes: getRoutes('Review'),
			error: OPAL_ERROR__REVIEW_WINDOW_OPEN,
			setUp: async (chain, route) => {
				const question = await chain.ask({ route })
				await chain.countAttempt(question, [outcomePick(BOB)])
				return {
					instructions: [getFinalizeInstruction({ question })],
					refusedAt: ASK_TIME + REVIEW_WINDOW - 1n,
					acceptedAt: ASK_TIME + REVIEW_WINDOW,
				}
			},
		},
	]
	for (const { name, routes, error, setUp } of BOUNDARIES) {
		for (const route of routes) {
			test(`${route}: ${name} is refused, and accepted a second away`, async () => {
				const chain = await createChain()
				const { instructions, refusedAt, acceptedAt } = await setUp(chain, route)
				chain.setTime(refusedAt)
				expect(chain.getRefusal(instructions)).toBe(error)
				chain.setTime(acceptedAt)
				chain.send(instructions)
			})
		}
	}
})

describe("the limits on a Question's configuration", () => {
	const withSpecificationLength = (length: number): Partial<QuestionOptions> => ({
		specification: { arweaveTransactionId: new Uint8Array(32), length, sha256: new Uint8Array(32) },
	})
	const withPanelConfig = (changes: Partial<PanelConfigArgs>): Partial<QuestionOptions> => ({
		panel: {
			attemptInterval: DEFAULT_ATTEMPT_INTERVAL,
			minimumConfidence: DEFAULT_MINIMUM_CONFIDENCE,
			members: 0b1,
			threshold: 1,
			...changes,
		},
	})

	/**
	 * Each limit: the Step whose configuration it is in, if any, a value at
	 * it, and a value just beyond it with the error creation refuses it with.
	 * Zero is the least Attempt interval and Review window, and nothing a
	 * `u64` holds is less.
	 */
	const LIMITS: Array<{
		name: string
		step?: Step
		atLimit: Partial<QuestionOptions>
		beyond?: [Partial<QuestionOptions>, number]
	}> = [
		{
			name: 'the fewest Outcomes',
			atLimit: { outcomeCount: MIN_OUTCOME_COUNT },
			beyond: [{ outcomeCount: MIN_OUTCOME_COUNT - 1 }, OPAL_ERROR__INVALID_OUTCOME_COUNT],
		},
		{
			name: 'the most Outcomes',
			atLimit: { outcomeCount: MAX_OUTCOME_COUNT },
			beyond: [{ outcomeCount: MAX_OUTCOME_COUNT + 1 }, OPAL_ERROR__INVALID_OUTCOME_COUNT],
		},
		{
			name: 'the shortest Specification',
			atLimit: withSpecificationLength(MIN_SPECIFICATION_LENGTH),
			beyond: [withSpecificationLength(MIN_SPECIFICATION_LENGTH - 1), OPAL_ERROR__INVALID_SPECIFICATION_LENGTH],
		},
		{
			name: 'the longest Specification',
			atLimit: withSpecificationLength(MAX_SPECIFICATION_LENGTH),
			beyond: [withSpecificationLength(MAX_SPECIFICATION_LENGTH + 1), OPAL_ERROR__INVALID_SPECIFICATION_LENGTH],
		},
		{
			name: 'the earliest Deadline',
			atLimit: { deadline: ASK_TIME + MIN_DEADLINE_AFTER_ASK_TIME },
			beyond: [{ deadline: ASK_TIME + MIN_DEADLINE_AFTER_ASK_TIME - 1n }, OPAL_ERROR__INVALID_DEADLINE],
		},
		{
			name: 'the latest Deadline',
			atLimit: { deadline: ASK_TIME + MAX_DEADLINE_AFTER_ASK_TIME },
			beyond: [{ deadline: ASK_TIME + MAX_DEADLINE_AFTER_ASK_TIME + 1n }, OPAL_ERROR__INVALID_DEADLINE],
		},
		{
			name: 'the shortest Attempt interval',
			step: 'Panel',
			atLimit: withPanelConfig({ attemptInterval: MIN_ATTEMPT_INTERVAL }),
		},
		{
			name: 'the longest Attempt interval',
			step: 'Panel',
			atLimit: withPanelConfig({ attemptInterval: MAX_ATTEMPT_INTERVAL }),
			beyond: [withPanelConfig({ attemptInterval: MAX_ATTEMPT_INTERVAL + 1n }), OPAL_ERROR__INVALID_ATTEMPT_INTERVAL],
		},
		{
			name: 'the lowest minimum confidence',
			step: 'Panel',
			atLimit: withPanelConfig({ minimumConfidence: MIN_MINIMUM_CONFIDENCE }),
			beyond: [withPanelConfig({ minimumConfidence: MIN_MINIMUM_CONFIDENCE - 1 }), OPAL_ERROR__INVALID_MINIMUM_CONFIDENCE],
		},
		{
			name: 'the highest minimum confidence',
			step: 'Panel',
			atLimit: withPanelConfig({ minimumConfidence: MAX_MINIMUM_CONFIDENCE }),
			beyond: [withPanelConfig({ minimumConfidence: MAX_MINIMUM_CONFIDENCE + 1 }), OPAL_ERROR__INVALID_MINIMUM_CONFIDENCE],
		},
		{
			name: 'the fewest Panel members',
			step: 'Panel',
			atLimit: withPanelConfig({ members: 0b1, threshold: 1 }),
			beyond: [withPanelConfig({ members: 0, threshold: 1 }), OPAL_ERROR__INVALID_PANEL_MEMBERS],
		},
		{
			name: 'the most Panel members',
			step: 'Panel',
			atLimit: withPanelConfig({ members: (1 << MAX_PANEL_MEMBERS) - 1, threshold: 3 }),
			beyond: [withPanelConfig({ members: 0b111111, threshold: 4 }), OPAL_ERROR__INVALID_PANEL_MEMBERS],
		},
		{
			name: 'an unused Panel member slot',
			step: 'Panel',
			atLimit: withPanelConfig({ members: 0b1, threshold: 1 }),
			beyond: [withPanelConfig({ members: 1 << PANEL_MEMBERS.length, threshold: 1 }), OPAL_ERROR__INVALID_PANEL_MEMBERS],
		},
		{
			name: 'a closed Panel member slot',
			step: 'Panel',
			atLimit: withPanelConfig({ members: 0b1, threshold: 1 }),
			beyond: [withPanelConfig({ members: 1 << (PANEL_MEMBERS.length - 1), threshold: 1 }), OPAL_ERROR__INVALID_PANEL_MEMBERS],
		},
		{
			name: 'the lowest Threshold for 3 members',
			step: 'Panel',
			atLimit: withPanelConfig({ members: 0b111, threshold: 2 }),
			beyond: [withPanelConfig({ members: 0b111, threshold: 1 }), OPAL_ERROR__INVALID_THRESHOLD],
		},
		{
			name: 'the highest Threshold for 3 members',
			step: 'Panel',
			atLimit: withPanelConfig({ members: 0b111, threshold: 3 }),
			beyond: [withPanelConfig({ members: 0b111, threshold: 4 }), OPAL_ERROR__INVALID_THRESHOLD],
		},
		{
			name: 'the Threshold for 2 members',
			step: 'Panel',
			atLimit: withPanelConfig({ members: 0b11, threshold: 2 }),
			beyond: [withPanelConfig({ members: 0b11, threshold: 1 }), OPAL_ERROR__INVALID_THRESHOLD],
		},
		{
			name: 'the shortest Review window',
			step: 'Review',
			atLimit: { review: { reviewWindow: MIN_REVIEW_WINDOW } },
		},
		{
			name: 'the longest Review window',
			step: 'Review',
			atLimit: { review: { reviewWindow: MAX_REVIEW_WINDOW } },
			beyond: [{ review: { reviewWindow: MAX_REVIEW_WINDOW + 1n } }, OPAL_ERROR__INVALID_REVIEW_WINDOW],
		},
	]
	test('only the Admin manages Panel members and default Panel members', async () => {
		const chain = await createChain()
		const impostor = chain.createSigner()
		const adminInstructions: Array<[string, Instruction]> = [
			[
				'add_panel_member',
				await getAddPanelMemberInstructionAsync({ admin: impostor, name: encodePanelMemberName('impostor-member') }),
			],
			['set_panel_member_open', await getSetPanelMemberOpenInstructionAsync({ admin: impostor, slot: 1, open: false })],
			[
				'set_default_panel_members',
				await getSetDefaultPanelMembersInstructionAsync({ admin: impostor, defaultPanelMembers: 0b1 }),
			],
		]
		for (const [, instruction] of adminInstructions) {
			expect(chain.getRefusal([instruction])).toBe(OPAL_ERROR__NOT_ADMIN)
		}
	})

	for (const route of ROUTE_KINDS) {
		for (const { name, step, atLimit, beyond } of LIMITS.filter(({ step }) => !step || hasStep(route, step))) {
			test(`creation on ${route} accepts ${name}${beyond ? ' and refuses one beyond it' : ''}`, async () => {
				const chain = await createChain()
				if (beyond) {
					const [options, error] = beyond
					expect(chain.getRefusal([await chain.getCreateQuestionInstruction({ route, ...options })])).toBe(error)
				}
				await chain.ask({ route, ...atLimit })
			})
		}
	}

	for (const route of getRoutes('Panel')) {
		test(`creation on ${route} without Panel config is refused when Config defaults are empty`, async () => {
			const chain = await createChain({ panelMembers: false })
			expect(chain.getRefusal([await chain.getCreateQuestionInstruction({ route, panel: null })])).toBe(
				OPAL_ERROR__INVALID_PANEL_MEMBERS,
			)
		})
	}
})

describe('Panel member management in the Config', () => {
	test('add_panel_member refuses empty, invalid-char, interior-zero, duplicate names and a 33rd member', async () => {
		const chain = await createChain({ panelMembers: false })
		const emptyName = new Uint8Array(PANEL_MEMBER_NAME_LENGTH)
		const uppercaseName = encodePanelMemberName('Parallel')
		const interiorZero = encodePanelMemberName('ab')
		interiorZero[5] = 97 // 'a' after zero padding
		for (const badName of [emptyName, uppercaseName, interiorZero]) {
			expect(chain.getRefusal([await getAddPanelMemberInstructionAsync({ admin: chain.admin, name: badName })])).toBe(
				OPAL_ERROR__INVALID_PANEL_MEMBER_NAME,
			)
		}
		for (let slot = 0; slot < PANEL_MEMBER_SLOTS; slot++) {
			chain.send([await getAddPanelMemberInstructionAsync({ admin: chain.admin, name: encodePanelMemberName(`m-${slot}`) })])
		}
		expect(
			chain.getRefusal([await getAddPanelMemberInstructionAsync({ admin: chain.admin, name: encodePanelMemberName('m-0') })]),
		).toBe(OPAL_ERROR__DUPLICATE_PANEL_MEMBER_NAME)
		expect(
			chain.getRefusal([await getAddPanelMemberInstructionAsync({ admin: chain.admin, name: encodePanelMemberName('m-32') })]),
		).toBe(OPAL_ERROR__PANEL_MEMBER_SLOTS_FULL)
	})

	test('set_panel_member_open refuses unused slots and closing a default member, and allows closing after updating defaults', async () => {
		const chain = await createChain()
		for (const slot of [PANEL_MEMBERS.length, PANEL_MEMBER_SLOTS]) {
			expect(
				chain.getRefusal([await getSetPanelMemberOpenInstructionAsync({ admin: chain.admin, slot, open: false })]),
			).toBe(OPAL_ERROR__UNUSED_PANEL_MEMBER_SLOT)
		}
		expect(
			chain.getRefusal([await getSetPanelMemberOpenInstructionAsync({ admin: chain.admin, slot: 0, open: false })]),
		).toBe(OPAL_ERROR__PANEL_MEMBER_IN_DEFAULTS)
		chain.send([
			await getSetDefaultPanelMembersInstructionAsync({ admin: chain.admin, defaultPanelMembers: 0b10 }),
			await getSetPanelMemberOpenInstructionAsync({ admin: chain.admin, slot: 0, open: false }),
		])
		expect(chain.readConfig().panelMembers[0].open).toBe(false)
	})

	test('set_default_panel_members refuses empty, >5, unused or closed masks', async () => {
		const chain = await createChain()
		for (const mask of [0, 0b111111, 1 << PANEL_MEMBERS.length, 1 << (PANEL_MEMBERS.length - 1)]) {
			expect(
				chain.getRefusal([await getSetDefaultPanelMembersInstructionAsync({ admin: chain.admin, defaultPanelMembers: mask })]),
			).toBe(OPAL_ERROR__INVALID_PANEL_MEMBERS)
		}
	})
})

describe('the accounts an instruction takes', () => {
	/** Each account creation takes for the Fee, and what a test substitutes for it. */
	const FEE_ACCOUNT_SUBSTITUTIONS: Array<[string, (chain: Chain) => [Address, Address], number]> = [
		[
			"a treasury other than the Config's",
			(chain) => [chain.treasury, chain.createTokenAccount(chain.anyone.address)],
			ANCHOR_ERROR__CONSTRAINT_ADDRESS,
		],
		["a Fee mint other than the Config's", () => [USDC, WRAPPED_SOL], ANCHOR_ERROR__CONSTRAINT_ADDRESS],
		[
			"a payer's token account of another mint",
			(chain) => [chain.integrator.tokenAccount, chain.createTokenAccount(chain.integrator.signer.address, 0n, WRAPPED_SOL)],
			ANCHOR_ERROR__CONSTRAINT_TOKEN_MINT,
		],
		[
			'the Token Extensions Program in place of the Token Program',
			() => [TOKEN_PROGRAM_ADDRESS, TOKEN_EXTENSIONS_PROGRAM],
			ANCHOR_ERROR__INVALID_PROGRAM_ID,
		],
		[
			"a payer's token account of the Token Extensions Program",
			(chain) => [
				chain.integrator.tokenAccount,
				chain.createTokenAccount(chain.integrator.signer.address, 0n, USDC, TOKEN_EXTENSIONS_PROGRAM),
			],
			ANCHOR_ERROR__ACCOUNT_OWNED_BY_WRONG_PROGRAM,
		],
		[
			'a treasury of the Token Extensions Program',
			(chain) => [chain.treasury, chain.createTokenAccount(chain.anyone.address, 0n, USDC, TOKEN_EXTENSIONS_PROGRAM)],
			ANCHOR_ERROR__ACCOUNT_OWNED_BY_WRONG_PROGRAM,
		],
	]
	for (const [name, substitute, error] of FEE_ACCOUNT_SUBSTITUTIONS) {
		test(`creation refuses ${name}`, async () => {
			const chain = await createChain()
			const instruction = await chain.getCreateQuestionInstruction({ route: 'IndependentPanel' })
			expect(chain.getRefusal([replaceAccount(instruction, ...substitute(chain))])).toBe(error)
		})
	}

	for (const [index, route] of ROUTE_KINDS.entries()) {
		test(`creation on ${route} refuses another Route's account`, async () => {
			const chain = await createChain()
			const otherRoute = ROUTE_KINDS[(index + 1) % ROUTE_KINDS.length]
			const instruction = await chain.getCreateQuestionInstruction({ route })
			const substituted = replaceAccount(instruction, ROUTE_ACCOUNTS[route], ROUTE_ACCOUNTS[otherRoute])
			expect(chain.getRefusal([substituted])).toBe(OPAL_ERROR__WRONG_ROUTE_SETTINGS)
		})

		test(`creation on ${route} is refused until the Admin initializes its account`, async () => {
			const chain = await createChain({ routeAccounts: false })
			const instruction = await chain.getCreateQuestionInstruction({ route })
			expect(chain.getRefusal([instruction])).toBe(ANCHOR_ERROR__ACCOUNT_NOT_INITIALIZED)
			chain.send([await chain.getInitializeRouteAccountInstruction(route)])
			chain.send([instruction])
		})
	}

	const CONFIG_TREASURIES: Array<[string, (chain: Chain) => Address, number]> = [
		[
			'of another mint',
			(chain) => chain.createTokenAccount(chain.anyone.address, 0n, WRAPPED_SOL),
			ANCHOR_ERROR__CONSTRAINT_TOKEN_MINT,
		],
		[
			'of the Token Extensions Program',
			(chain) => chain.createTokenAccount(chain.anyone.address, 0n, USDC, TOKEN_EXTENSIONS_PROGRAM),
			ANCHOR_ERROR__ACCOUNT_OWNED_BY_WRONG_PROGRAM,
		],
	]
	for (const [name, createTreasury, error] of CONFIG_TREASURIES) {
		test(`the Config refuses a treasury ${name}, when initialized or updated`, async () => {
			const chain = await createChain({ config: false, routeAccounts: false })
			const params = { ...chain.configParams, treasury: createTreasury(chain) }
			expect(chain.getRefusal([await chain.getInitializeConfigInstruction(chain.admin, params)])).toBe(error)
			chain.send([await chain.getInitializeConfigInstruction(chain.admin)])
			const update = await getUpdateConfigInstructionAsync({ admin: chain.admin, treasury: params.treasury, params })
			expect(chain.getRefusal([update])).toBe(error)
		})
	}
})

describe('the state a Question must be in', () => {
	for (const route of getRoutes('Panel')) {
		test(`an Attempt request is refused on ${route} once the Question isn't Pending`, async () => {
			const chain = await createChain()
			const question = await chain.ask({ route })
			await chain.countAttempt(question, [outcomePick(BOB)])
			chain.setTime(ASK_TIME + DEFAULT_ATTEMPT_INTERVAL)
			expect(chain.getRefusal([getRequestAttemptInstruction({ question })])).toBe(OPAL_ERROR__QUESTION_NOT_PENDING)
		})
	}

	for (const route of getRoutes('Attest')) {
		test(`an Attest is refused on ${route} once the Question isn't Pending, or for an Outcome it lacks`, async () => {
			const chain = await createChain()
			const question = await chain.ask({ route })
			const attest = (outcome: number) =>
				getAttestInstruction({ attester: chain.attester, question, answer: answer('Outcome', [outcome]) })
			expect(chain.getRefusal([attest(OUTCOME_COUNT)])).toBe(OPAL_ERROR__INVALID_OUTCOME)
			chain.send([attest(BOB)])
			expect(chain.getRefusal([attest(CAROL)])).toBe(OPAL_ERROR__QUESTION_NOT_PENDING)
		})
	}

	test('only the Admin manages Panel members and default Panel members', async () => {
		const chain = await createChain()
		const impostor = chain.createSigner()
		const adminInstructions: Array<[string, Instruction]> = [
			[
				'add_panel_member',
				await getAddPanelMemberInstructionAsync({ admin: impostor, name: encodePanelMemberName('impostor-member') }),
			],
			['set_panel_member_open', await getSetPanelMemberOpenInstructionAsync({ admin: impostor, slot: 1, open: false })],
			[
				'set_default_panel_members',
				await getSetDefaultPanelMembersInstructionAsync({ admin: impostor, defaultPanelMembers: 0b1 }),
			],
		]
		for (const [, instruction] of adminInstructions) {
			expect(chain.getRefusal([instruction])).toBe(OPAL_ERROR__NOT_ADMIN)
		}
	})

	for (const route of ROUTE_KINDS) {
		test(`voiding is refused on ${route} once the Question isn't Pending`, async () => {
			const chain = await createChain()
			const voidAfterDeadline = getVoidAfterDeadlineInstruction({ question: await chain.ask({ route }) })
			chain.setTime(DEFAULT_DEADLINE)
			chain.send([voidAfterDeadline])
			expect(chain.getRefusal([voidAfterDeadline])).toBe(OPAL_ERROR__QUESTION_NOT_PENDING)
		})
	}

	for (const route of getRoutes('Review')) {
		const overrule = (chain: Chain, question: Address, outcome = CAROL) =>
			getOverruleInstruction({ reviewer: chain.reviewer, question, outcome })

		test(`an Overrule, or finalizing, is refused on ${route} unless the Question is Answered`, async () => {
			const chain = await createChain()
			const question = await chain.ask({ route })
			expect(chain.getRefusal([overrule(chain, question)])).toBe(OPAL_ERROR__QUESTION_NOT_ANSWERED)
			expect(chain.getRefusal([getFinalizeInstruction({ question })])).toBe(OPAL_ERROR__QUESTION_NOT_ANSWERED)
		})

		test(`a Veto or Overrule is refused on ${route} once a Veto made the Answer final`, async () => {
			const chain = await createChain()
			const question = await chain.ask({ route })
			await chain.countAttempt(question, [outcomePick(BOB)])
			chain.send([getVetoInstruction({ reviewer: chain.reviewer, question })])
			expect(chain.getRefusal([getVetoInstruction({ reviewer: chain.reviewer, question })])).toBe(OPAL_ERROR__ANSWER_FINAL)
			expect(chain.getRefusal([overrule(chain, question)])).toBe(OPAL_ERROR__ANSWER_FINAL)
		})

		test(`an Overrule is refused on ${route} for an Outcome the Question lacks, or from a Reviewer who can't Overrule`, async () => {
			const chain = await createChain()
			const question = await chain.ask({ route })
			await chain.countAttempt(question, [outcomePick(BOB)])
			expect(chain.getRefusal([overrule(chain, question, OUTCOME_COUNT)])).toBe(OPAL_ERROR__INVALID_OUTCOME)
			const withoutOverrule = await chain.ask({ route, review: { reviewerCanOverrule: false } })
			await chain.countAttempt(withoutOverrule, [outcomePick(BOB)])
			expect(chain.getRefusal([overrule(chain, withoutOverrule)])).toBe(OPAL_ERROR__OVERRULE_NOT_ALLOWED)
		})
	}
})
