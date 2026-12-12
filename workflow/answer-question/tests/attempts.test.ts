// Attempt requests and the reports that answer them, on every Route with a
// Panel Step: what each request and report records, which reports Opal
// accepts and which it ignores, and the limit on requests.
import { expect, test } from 'bun:test'
import { type Address, none, some } from '@solana/kit'
import {
	answer,
	Decider,
	DEFAULT_ATTEMPT_INTERVAL,
	DEFAULT_MINIMUM_CONFIDENCE,
	getVetoInstruction,
	getVoidAfterDeadlineInstruction,
	MAX_ATTEMPT_REQUESTS,
	MAX_OUTCOME_COUNT,
	NO_ANSWER,
	OPAL_ERROR__REQUEST_STILL_OPEN,
	QuestionState,
	type ReportArgs,
	RENEWAL_DELAY,
	getRequestAttemptInstruction,
} from '../opal-client'
import {
	ASK_TIME,
	type Chain,
	createChain,
	DEFAULT_DEADLINE,
	getEvents,
	getRoutes,
	REVIEWED_PANEL_ROUTES,
	OUTCOME_COUNT,
	type RouteKind,
} from './chain'

const BOB = 1
const PANEL_ROUTES = getRoutes('Panel')

const getAttemptResult = (requestNumber: number, answer = BOB): ReportArgs => ({
	__kind: 'AttemptResult',
	requestNumber,
	answer,
})

for (const route of PANEL_ROUTES) {
	test(`${route}: a request opens the next Attempt request, and the Panel's Answer counts the Attempt and closes it`, async () => {
		const chain = await createChain()
		const question = await chain.ask({ route })
		const requested = chain.requestAttempt(question)
		expect(getEvents(requested)).toEqual([{ name: 'AttemptRequested', question, requestNumber: 1 }])
		expect(chain.getAttempts(question)).toEqual({
			counted: 0,
			requestNumber: 1,
			requestedAt: some(ASK_TIME),
			lastCountedAt: none(),
		})

		chain.setTime(ASK_TIME + 1n)
		const report = getAttemptResult(1)
		const reported = await chain.sendReport(question, report)
		expect(getEvents(reported)).toEqual([
			{ name: 'ReportAccepted', question, report },
			{ name: 'AnswerPosted', question, answer: answer('Outcome', [BOB]), decidedBy: Decider.Panel },
		])
		expect(chain.getAttempts(question)).toEqual({
			counted: 1,
			requestNumber: 1,
			requestedAt: none(),
			lastCountedAt: some(ASK_TIME + 1n),
		})
	})

	test(`${route}: a run with no Answer, or with an index the Question has no Outcome at, counts the Attempt and leaves the Question Pending`, async () => {
		const chain = await createChain()
		for (const index of [NO_ANSWER, OUTCOME_COUNT, MAX_OUTCOME_COUNT, NO_ANSWER - 1]) {
			const question = await chain.ask({ route })
			await chain.countAttempt(question, index)
			expect(chain.readQuestion(question)).toMatchObject({ state: QuestionState.Pending, answer: none() })
			expect(chain.getAttempts(question)).toMatchObject({ counted: 1, requestedAt: none() })
		}
	})

	test(`${route}: Uncounted runs and renewals count no Attempt, so the Attempt interval runs from the last counted one`, async () => {
		const chain = await createChain()
		const question = await chain.ask({ route })
		await chain.countAttempt(question, NO_ANSWER)
		chain.setTime(ASK_TIME + DEFAULT_ATTEMPT_INTERVAL)
		chain.requestAttempt(question)
		const report: ReportArgs = { __kind: 'UncountedRun', requestNumber: 2 }
		const uncounted = await chain.sendReport(question, report)
		expect(getEvents(uncounted)).toEqual([{ name: 'ReportAccepted', question, report }])
		// The request is closed, so the next can follow at once.
		chain.requestAttempt(question)
		chain.setTime(chain.now() + RENEWAL_DELAY)
		chain.requestAttempt(question)
		expect(chain.getAttempts(question)).toEqual({
			counted: 1,
			requestNumber: 4,
			requestedAt: some(chain.now()),
			lastCountedAt: some(ASK_TIME),
		})
	})

	test(`${route}: with a zero Attempt interval, a request can follow a counted Attempt at once`, async () => {
		const chain = await createChain()
		const panel = { attemptInterval: 0n, minimumConfidence: DEFAULT_MINIMUM_CONFIDENCE }
		const question = await chain.ask({ route, panel })
		await chain.countAttempt(question, NO_ANSWER)
		chain.requestAttempt(question)
	})

	test(`${route}: the last Attempt request's run reports until the request can be renewed, and the request after it posts a Void at once`, async () => {
		const chain = await createChain()
		const question = await chain.ask({ route })
		chain.makeAttemptRequests(question, MAX_ATTEMPT_REQUESTS)
		chain.setTime(chain.now() + RENEWAL_DELAY - 1n)
		expect(chain.getRefusal([getRequestAttemptInstruction({ question })])).toBe(OPAL_ERROR__REQUEST_STILL_OPEN)
		await chain.sendReport(question, getAttemptResult(MAX_ATTEMPT_REQUESTS, NO_ANSWER))
		// The Attempt interval since that counted Attempt hasn't passed.
		const posted = chain.requestAttempt(question)
		expect(getEvents(posted)).toEqual([
			{ name: 'AnswerPosted', question, answer: answer('Void'), decidedBy: Decider.RequestsExceeded },
		])
		expect(chain.getAttempts(question)).toMatchObject({ counted: 1, requestNumber: MAX_ATTEMPT_REQUESTS })
	})

	test(`${route}: a Void at the Deadline closes the open request`, async () => {
		const chain = await createChain()
		const question = await chain.ask({ route })
		chain.setTime(DEFAULT_DEADLINE - 1n)
		chain.requestAttempt(question)
		chain.setTime(DEFAULT_DEADLINE)
		chain.send([getVoidAfterDeadlineInstruction({ question })])
		expect(chain.getAttempts(question).requestedAt).toEqual(none())
	})
}

for (const route of REVIEWED_PANEL_ROUTES) {
	test(`${route}: a Veto closes the open request`, async () => {
		const chain = await createChain()
		const question = await chain.ask({ route })
		chain.requestAttempt(question)
		chain.send([getVetoInstruction({ reviewer: chain.reviewer, question })])
		expect(chain.getAttempts(question).requestedAt).toEqual(none())
	})
}

/** Each report Opal ignores: on which Routes, and a Question set up for it. */
const IGNORED_REPORTS: Array<{
	name: string
	routes: Array<RouteKind>
	setUp: (chain: Chain, question: Address) => Promise<ReportArgs> | ReportArgs
}> = [
	{
		name: 'for a request other than the open one',
		routes: PANEL_ROUTES,
		setUp: (chain, question) => {
			chain.requestAttempt(question)
			return getAttemptResult(2)
		},
	},
	{
		name: 'for a request since renewed',
		routes: PANEL_ROUTES,
		setUp: (chain, question) => {
			chain.makeAttemptRequests(question, 2)
			return getAttemptResult(1)
		},
	},
	{
		name: 'repeated',
		routes: PANEL_ROUTES,
		setUp: async (chain, question) => {
			await chain.countAttempt(question, NO_ANSWER)
			return getAttemptResult(1, NO_ANSWER)
		},
	},
	{
		name: "once the Question isn't Pending",
		routes: PANEL_ROUTES,
		setUp: async (chain, question) => {
			await chain.countAttempt(question, BOB)
			return getAttemptResult(1)
		},
	},
	{
		name: 'after a Veto',
		routes: REVIEWED_PANEL_ROUTES,
		setUp: (chain, question) => {
			chain.requestAttempt(question)
			chain.send([getVetoInstruction({ reviewer: chain.reviewer, question })])
			return getAttemptResult(1)
		},
	},
	{
		name: 'at the Deadline',
		routes: PANEL_ROUTES,
		setUp: (chain, question) => {
			chain.setTime(DEFAULT_DEADLINE - 1n)
			chain.requestAttempt(question)
			chain.setTime(DEFAULT_DEADLINE)
			return getAttemptResult(1)
		},
	},
	{
		name: 'on a Route without a Panel Step',
		routes: getRoutes('Panel', false),
		setUp: () => getAttemptResult(1),
	},
]

// The forwarder doesn't retry a report Opal ignores, as the transaction succeeds.
for (const { name, routes, setUp } of IGNORED_REPORTS) {
	for (const route of routes) {
		test(`${route}: a report ${name} succeeds and changes nothing`, async () => {
			const chain = await createChain()
			const question = await chain.ask({ route })
			const report = await setUp(chain, question)
			const before = chain.svm.getAccount(question)
			const uncounted: ReportArgs = { __kind: 'UncountedRun', requestNumber: report.requestNumber }
			for (const ignored of [report, uncounted]) {
				const transaction = await chain.sendReport(question, ignored)
				expect(getEvents(transaction)).toEqual([])
				expect(chain.svm.getAccount(question)).toEqual(before)
			}
		})
	}
}
