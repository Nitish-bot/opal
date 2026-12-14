// The Attempt run: what the workflow decides for one Attempt request. It calls
// no CRE function and avoids `node:crypto`, `crypto.subtle` and `Buffer`, as
// CRE's QuickJS runtime requires: its host, main.ts, hands it the means of
// reaching the outside world.
import type { Address } from '@solana/addresses'
import { type Fetched, fetchSpecificationFile } from './arweave'
import { PARALLEL_DECISIONS_MEMBER, parallelDecisionsAdapter } from './decisions'
import { EXA_DECISIONS_MEMBER, exaDecisionsAdapter } from './exa'
import type { Report } from './opal-client/types/report'
import {
	getAttemptResult,
	getReasonToIgnore,
	getSpecificationRejected,
	getUncountedRun,
	type QuestionView,
} from './opal'
import { askPanelMembers, type PanelMemberAdapter, type PanelMemberRequest, type PanelReply } from './panel'
import { checkSpecification } from './specification'

export const PANEL_ADAPTERS: Readonly<Record<string, PanelMemberAdapter>> = {
	[PARALLEL_DECISIONS_MEMBER]: parallelDecisionsAdapter,
	[EXA_DECISIONS_MEMBER]: exaDecisionsAdapter,
}

/** The means of reaching the outside world that a host hands a run. */
export type AttemptRunMeans = {
	readQuestion: (question: Address) => Promise<QuestionView>
	now: () => Date
	fetchBytes: (url: string) => Promise<Fetched>
	askPanel: (requests: Array<PanelMemberRequest>) => Promise<Array<PanelReply>>
	log: (message: string) => void
}

/** An Attempt request, as its `AttemptRequested` event names it. */
export type AttemptRequest = { question: Address; requestNumber: number }

/**
 * Decides what to report for an Attempt request:
 * - nothing (`undefined`) when Opal would ignore the report;
 * - `UncountedRun` when no Arweave gateway answers;
 * - `SpecificationRejected` when the Specification fails its checks or every
 *   gateway that answered had no file or served other bytes;
 * - `AttemptResult` carrying each selected Panel member's pick in slot order.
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
		log(`Stopping without calling the Panel or reporting: ${reasonToIgnore}`)
		return undefined
	}
	const specificationFile = await fetchSpecificationFile(means, arweaveGateways, question.specification)
	if (specificationFile.status === 'unanswered') {
		log('Reporting an Uncounted run')
		return getUncountedRun(requestNumber)
	}
	if (specificationFile.status === 'notServed') {
		log(`${specificationFile.reason}; reporting Specification rejected`)
		return getSpecificationRejected(requestNumber)
	}
	const specificationCheck = checkSpecification(specificationFile.file, question)
	if (!specificationCheck.success) {
		log(`The Specification fails its ${specificationCheck.error}; reporting Specification rejected`)
		return getSpecificationRejected(requestNumber)
	}
	const picks = await askPanelMembers(
		question.members,
		PANEL_ADAPTERS,
		specificationCheck.specification,
		question,
		now,
		means.askPanel,
		log,
	)
	log(`Reporting Attempt result with ${picks.length} pick(s)`)
	return getAttemptResult(requestNumber, picks)
}
