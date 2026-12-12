// Every way an Answer is posted, on each Route it applies to, and what an
// Integrator relies on after it: the Answer and who decided it, when it is
// final, settling on it through the Integrator's program, and finalizing.
import { expect, test } from 'bun:test'
import { type Address, some } from '@solana/kit'
import type { TransactionMetadata } from 'litesvm'
import {
	type Answer,
	answer,
	Decider,
	DEFAULT_ATTEMPT_INTERVAL,
	getAttestInstruction,
	getFinalizeInstruction,
	getOverruleInstruction,
	getVetoInstruction,
	getVoidAfterDeadlineInstruction,
	MAX_ATTEMPT_REQUESTS,
	MAX_COUNTED_ATTEMPTS,
	NO_ANSWER,
	OPAL_ERROR__QUESTION_NOT_ANSWERED,
	QuestionState,
	RENEWAL_DELAY,
} from '../opal-client'
import {
	attestThroughTestCaller,
	type Chain,
	createChain,
	DEFAULT_DEADLINE,
	getEvents,
	getRoutes,
	hasStep,
	type QuestionOptions,
	REVIEW_WINDOW,
	REVIEWED_PANEL_ROUTES,
	ROUTE_KINDS,
	ROUTES,
	type RouteKind,
	TEST_CALLER_ATTESTER,
	TEST_CALLER_ERROR__ANSWER_NOT_FINAL,
} from './chain'

const BOB = 1
const CAROL = 2
const VOID = answer('Void')

const veto = (chain: Chain, question: Address) => chain.send([getVetoInstruction({ reviewer: chain.reviewer, question })])
const overrule = (chain: Chain, question: Address, outcome: number) =>
	chain.send([getOverruleInstruction({ reviewer: chain.reviewer, question, outcome })])
const voidAtDeadline = (chain: Chain, question: Address) => {
	chain.setTime(DEFAULT_DEADLINE)
	return chain.send([getVoidAfterDeadlineInstruction({ question })])
}
const attest = (chain: Chain, question: Address, posted: Answer) =>
	chain.send([getAttestInstruction({ attester: chain.attester, question, answer: posted })])

/** A way an Answer is posted: on which Routes, how, and the Answer and Decider it gives. */
type Way = {
	name: string
	routes: Array<RouteKind>
	options?: Partial<QuestionOptions>
	/** Posts the Answer, and returns the transaction that posted it. */
	post: (chain: Chain, question: Address) => TransactionMetadata | Promise<TransactionMetadata>
	answer: Answer
	decidedBy: Decider
}

const WAYS: Array<Way> = [
	{
		name: "a Panel's Answer",
		routes: getRoutes('Panel'),
		post: (chain, question) => chain.countAttempt(question, BOB),
		answer: answer('Outcome', [BOB]),
		decidedBy: Decider.Panel,
	},
	{
		name: "a Panel's Answer with a zero Review window",
		routes: REVIEWED_PANEL_ROUTES,
		options: { review: { reviewWindow: 0n } },
		post: (chain, question) => chain.countAttempt(question, BOB),
		answer: answer('Outcome', [BOB]),
		decidedBy: Decider.Panel,
	},
	{
		name: `a Void after ${MAX_COUNTED_ATTEMPTS} counted Attempts with no Answer`,
		routes: getRoutes('Panel'),
		post: async (chain, question) => {
			for (let attempt = 1; attempt < MAX_COUNTED_ATTEMPTS; attempt++) {
				await chain.countAttempt(question, NO_ANSWER)
				chain.setTime(chain.now() + DEFAULT_ATTEMPT_INTERVAL)
			}
			return chain.countAttempt(question, NO_ANSWER)
		},
		answer: VOID,
		decidedBy: Decider.AttemptsExceeded,
	},
	{
		name: `a Void once the Question has had ${MAX_ATTEMPT_REQUESTS} Attempt requests`,
		routes: getRoutes('Panel'),
		post: (chain, question) => {
			chain.makeAttemptRequests(question, MAX_ATTEMPT_REQUESTS)
			chain.setTime(chain.now() + RENEWAL_DELAY)
			return chain.requestAttempt(question)
		},
		answer: VOID,
		decidedBy: Decider.RequestsExceeded,
	},
	{
		name: 'a Void at the Deadline',
		routes: ROUTE_KINDS,
		post: voidAtDeadline,
		answer: VOID,
		decidedBy: Decider.DeadlineExceeded,
	},
	{
		name: "the Attester's Outcome",
		routes: getRoutes('Attest'),
		post: (chain, question) => attest(chain, question, answer('Outcome', [BOB])),
		answer: answer('Outcome', [BOB]),
		decidedBy: Decider.Attester,
	},
	{
		name: "the Attester's Void",
		routes: getRoutes('Attest'),
		post: (chain, question) => attest(chain, question, VOID),
		answer: VOID,
		decidedBy: Decider.Attester,
	},
	{
		name: "the Outcome from an Attester that is the Integrator's program",
		routes: getRoutes('Attest'),
		options: { attester: TEST_CALLER_ATTESTER },
		post: (chain, question) => chain.send([attestThroughTestCaller(question, answer('Outcome', [BOB]))]),
		answer: answer('Outcome', [BOB]),
		decidedBy: Decider.Attester,
	},
	{
		name: "the Reviewer's Veto of a Pending Question",
		routes: getRoutes('Review'),
		post: veto,
		answer: VOID,
		decidedBy: Decider.Reviewer,
	},
	{
		name: "the Reviewer's Veto of a Panel's Answer",
		routes: REVIEWED_PANEL_ROUTES,
		post: async (chain, question) => {
			await chain.countAttempt(question, BOB)
			return veto(chain, question)
		},
		answer: VOID,
		decidedBy: Decider.Reviewer,
	},
	{
		name: "the Reviewer's Overrule of a Panel's Answer",
		routes: REVIEWED_PANEL_ROUTES,
		post: async (chain, question) => {
			await chain.countAttempt(question, BOB)
			return overrule(chain, question, CAROL)
		},
		answer: answer('Outcome', [CAROL]),
		decidedBy: Decider.Reviewer,
	},
	{
		name: "the Reviewer's Overrule of a Void at the Deadline, just before its Review window ends",
		routes: getRoutes('Review'),
		post: (chain, question) => {
			voidAtDeadline(chain, question)
			chain.setTime(DEFAULT_DEADLINE + REVIEW_WINDOW - 1n)
			return overrule(chain, question, BOB)
		},
		answer: answer('Outcome', [BOB]),
		decidedBy: Decider.Reviewer,
	},
]

/** The event the posting transaction ends with: the Reviewer's own, or AnswerPosted for every other Decider. */
const getPostingEvent = (question: Address, { answer: posted, decidedBy }: Way) => {
	if (decidedBy !== Decider.Reviewer) {
		return { name: 'AnswerPosted', question, answer: posted, decidedBy }
	}
	return posted.__kind === 'Void' ? { name: 'Vetoed', question } : { name: 'Overruled', question, outcome: posted.fields[0] }
}

for (const way of WAYS) {
	for (const route of way.routes) {
		test(`${route}: ${way.name} is final once any Review window ends, and the Integrator settles on it then`, async () => {
			const chain = await createChain()
			const question = await chain.ask({ route, ...way.options })
			expect(chain.settle(question)).toBe(TEST_CALLER_ERROR__ANSWER_NOT_FINAL)

			const transaction = await way.post(chain, question)
			const postedAt = chain.now()
			// The Reviewer's Answer is final at once. Any other waits out the
			// Review window on a Route with a Review Step.
			const inReview = way.decidedBy !== Decider.Reviewer && hasStep(route, 'Review')
			const finalAt = inReview ? postedAt + BigInt(way.options?.review?.reviewWindow ?? REVIEW_WINDOW) : postedAt
			const posted = {
				answer: some(way.answer),
				decidedBy: some(way.decidedBy),
				postedAt: some(postedAt),
				finalAt: some(finalAt),
			}
			expect(chain.readQuestion(question)).toMatchObject({
				state: inReview ? QuestionState.Answered : QuestionState.Resolved,
				...posted,
			})
			expect(getEvents(transaction).at(-1)).toEqual(getPostingEvent(question, way))

			if (finalAt > postedAt) {
				chain.setTime(finalAt - 1n)
				expect(chain.settle(question)).toBe(TEST_CALLER_ERROR__ANSWER_NOT_FINAL)
				chain.setTime(finalAt)
			}
			expect(chain.settle(question)).toEqual(way.answer)
			if (way.answer.__kind === 'Void') {
				expect(chain.getTokenBalance(chain.treasury)).toBe(ROUTES[route].fee)
			}
			if (inReview) {
				const finalized = chain.send([getFinalizeInstruction({ question })])
				expect(getEvents(finalized)).toEqual([{ name: 'Finalized', question }])
				expect(chain.readQuestion(question)).toMatchObject({ state: QuestionState.Resolved, ...posted })
			}
			expect(chain.getRefusal([getFinalizeInstruction({ question })])).toBe(OPAL_ERROR__QUESTION_NOT_ANSWERED)
		})
	}
}
