// The Attempt run: what the workflow decides for one Attempt request. It calls
// no CRE function and avoids `node:crypto`, `crypto.subtle` and `Buffer`, as
// CRE's QuickJS runtime requires: its host hands it the means of reaching the
// outside world. main.ts hosts it in CRE, and tests/bun-host.ts in Bun for
// local tests.
import type { Address } from '@solana/addresses'
import { type Fetched, fetchSpecificationFile } from './arweave'
import { buildDecisionsRequest, type DecisionsRequest, getAnswerByte, parseDecisions } from './decisions'
import type { Report } from './opal-client/types/report'
import { getAttemptResult, getReasonToIgnore, getUncountedRun, NO_ANSWER, type QuestionView } from './opal'
import { checkSpecification } from './specification'

export type { Fetched }

/** What asking a Panel member gave: its reply's body, an error status, or no reply. */
export type PanelReply =
	| { kind: 'reply'; body: string }
	| { kind: 'status'; status: number }
	| { kind: 'timedOut' }
	| { kind: 'unreachable' }

/** The means of reaching the outside world that a host hands a run. */
export type AttemptRunMeans = {
	readQuestion: (question: Address) => Promise<QuestionView>
	now: () => Date
	fetchBytes: (url: string) => Promise<Fetched>
	askPanel: (request: DecisionsRequest) => Promise<PanelReply>
	log: (message: string) => void
}

/** An Attempt request, as its `AttemptRequested` event names it. */
export type AttemptRequest = { question: Address; requestNumber: number }

/**
 * Asks the Panel and returns its Decisions answer, or `undefined` if it failed
 * through its own fault: it timed out, couldn't be reached, replied with an
 * error status or sent a reply that isn't a Decisions answer.
 */
const askForDecisions = async ({ askPanel, log }: AttemptRunMeans, request: DecisionsRequest) => {
	const reply = await askPanel(request)
	if (reply.kind === 'timedOut') {
		log("Parallel didn't reply within the timeout")
		return undefined
	}
	if (reply.kind === 'unreachable') {
		log("Parallel couldn't be reached")
		return undefined
	}
	if (reply.kind === 'status') {
		log(`Parallel replied with status ${reply.status}`)
		return undefined
	}
	const decisions = parseDecisions(reply.body)
	if (decisions === undefined) {
		log("Parallel's reply isn't a Decisions answer")
		return undefined
	}
	for (const citation of decisions.citations) {
		log(`Cited: ${citation.url}`)
	}
	log(`Parallel answered ${JSON.stringify(decisions.answer)}`)
	return decisions.answer
}

/**
 * Decides what to report for an Attempt request: an Outcome, or no Answer,
 * when the run went in full and as intended, which counts an Attempt; an
 * Uncounted run, when no Arweave gateway answered or the Panel failed; or
 * nothing, returning `undefined`, when Opal would ignore the report.
 */
export const runAttempt = async (
	means: AttemptRunMeans,
	arweaveGateways: ReadonlyArray<string>,
	{ question: address, requestNumber }: AttemptRequest,
): Promise<Report | undefined> => {
	const { log } = means
	log(`Attempt request ${requestNumber} for Question ${address}`)
	const question = await means.readQuestion(address)
	const now = means.now()
	const reasonToIgnore = getReasonToIgnore(question, requestNumber, now)
	if (reasonToIgnore !== undefined) {
		log(`Stopping without calling Parallel or reporting: ${reasonToIgnore}`)
		return undefined
	}
	const uncountedRun = () => {
		log('Reporting an Uncounted run')
		return getUncountedRun(requestNumber)
	}
	const noAnswer = (reason: string) => {
		log(`${reason}; reporting no Answer`)
		return getAttemptResult(requestNumber, NO_ANSWER)
	}
	const specificationFile = await fetchSpecificationFile(means.fetchBytes, log, arweaveGateways, question.specification)
	if (specificationFile.status === 'unanswered') {
		return uncountedRun()
	}
	if (specificationFile.status === 'notServed') {
		return noAnswer(specificationFile.reason)
	}
	const specificationCheck = checkSpecification(specificationFile.file, question)
	if (!specificationCheck.success) {
		return noAnswer(`The Specification fails its ${specificationCheck.error}`)
	}
	const answer = await askForDecisions(means, buildDecisionsRequest(specificationCheck.specification, question, now))
	if (answer === undefined) {
		return uncountedRun()
	}
	const answerByte = getAnswerByte(answer, question)
	log(`Reporting Answer byte ${answerByte}`)
	return getAttemptResult(requestNumber, answerByte)
}
