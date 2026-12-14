// Parallel's Decisions API adapter (`parallel-decisions`): builds a `choice`
// request and maps Parallel's reply into a `MemberPick`.
import { z } from 'zod'
import type { QuestionView } from './opal'
import type { MemberPick } from './opal-client/types/memberPick'
import {
	describeOutcome,
	formatQuestionText,
	getAskTimeIso,
	getIsoDate,
	getOutcomeIndex,
	GUARD_INSTRUCTIONS,
	type PanelMemberAdapter,
	toBasisPoints,
} from './panel'
import type { Specification } from './specification'

export const PARALLEL_DECISIONS_MEMBER = 'parallel-decisions'

const QUESTION_NAME = 'outcome'
const UNKNOWN = 'unknown'
const UNKNOWN_CRITERION =
	'The event has not concluded by `today` in the state, or the evidence does not establish which Outcome happened.'
const PARALLEL_INSTRUCTIONS_SUFFIX =
	`${GUARD_INSTRUCTIONS} Select ${UNKNOWN} if the event has not concluded by \`today\` in the state, or if the ` +
	'evidence is insufficient to settle which Outcome happened.'

const decisionsResponseSchema = z.object({
	answers: z.object({
		[QUESTION_NAME]: z.discriminatedUnion('type', [
			z.object({
				type: z.literal('choice'),
				choice: z.string(),
				probabilities: z.record(z.string(), z.number().min(0).max(1)),
			}),
			z.object({ type: z.literal('refusal') }),
		]),
	}),
	citations: z.array(z.object({ url: z.string() })),
})

/**
 * Builds the Decisions request: one `choice` question whose options are the
 * Outcome indexes and "unknown". Parallel searches the web from the question's
 * own text, starting at its beginning, so the instructions open with the Title,
 * then the rules, and each criterion carries its Outcome's name and
 * description. `state` holds only the dates. Under CRE, every node builds the
 * same bytes, from the same Specification and DON time.
 */
export const buildDecisionsRequest = (specification: Specification, question: QuestionView, now: Date) => {
	const outcomeCriteria = Object.fromEntries(
		specification.outcomes.map((outcome, index) => [String(index), describeOutcome(outcome)]),
	)
	return {
		state: {
			today: getIsoDate(now),
			ask_time: getAskTimeIso(question),
		},
		questions: {
			[QUESTION_NAME]: {
				type: 'choice',
				instructions: `${formatQuestionText(specification)}\n\n${PARALLEL_INSTRUCTIONS_SUFFIX}`,
				criteria: { ...outcomeCriteria, [UNKNOWN]: UNKNOWN_CRITERION },
			},
		},
		advanced_settings: { include_excerpts: false },
	}
}

export type DecisionsRequest = ReturnType<typeof buildDecisionsRequest>

/**
 * Parses a reply body as a Decisions answer to the `outcome` question, with
 * the sources Parallel cites, or returns `undefined` if it isn't one.
 */
export const parseDecisions = (body: string) => {
	try {
		const parsed = decisionsResponseSchema.safeParse(JSON.parse(body))
		return parsed.success
			? { answer: parsed.data.answers[QUESTION_NAME], citations: parsed.data.citations }
			: undefined
	} catch {
		// JSON.parse throws on a body that isn't JSON.
		return undefined
	}
}

export const parallelDecisionsAdapter: PanelMemberAdapter = {
	name: PARALLEL_DECISIONS_MEMBER,
	buildRequest: buildDecisionsRequest,
	parseReply: (body, outcomeCount, log): MemberPick => {
		const decisions = parseDecisions(body)
		if (decisions === undefined) {
			log(`${PARALLEL_DECISIONS_MEMBER}'s reply isn't a Decisions answer`)
			return { __kind: 'Failed' }
		}
		for (const citation of decisions.citations) {
			log(`Cited: ${citation.url}`)
		}
		log(`${PARALLEL_DECISIONS_MEMBER} answered ${JSON.stringify(decisions.answer)}`)
		const { answer } = decisions
		if (answer.type !== 'choice' || answer.choice === UNKNOWN) {
			return { __kind: 'Unknown' }
		}
		const index = getOutcomeIndex(answer.choice, outcomeCount)
		if (index === undefined) {
			return { __kind: 'Unknown' }
		}
		const probability = answer.probabilities[answer.choice] ?? 0
		return { __kind: 'Outcome', index, confidence: toBasisPoints(probability) }
	},
}
