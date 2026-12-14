// Parallel's Decisions API adapter (`parallel-decisions`): builds a `choice`
// request and maps Parallel's reply into a `MemberPick`.
import { z } from 'zod'
import {
	buildDecisionsCriteria,
	DECISIONS_QUESTION_NAME,
	DECISIONS_UNKNOWN_KEY,
	decisionsAnswerSchema,
	pickFromDecisionsAnswer,
} from './decisions-choice'
import type { QuestionView } from './opal'
import type { MemberPick } from './opal-client/types/memberPick'
import { formatQuestionText, getAskTimeIso, getIsoDate, GUARD_INSTRUCTIONS, type PanelMemberAdapter } from './panel'
import type { Specification } from './specification'

export const PARALLEL_DECISIONS_MEMBER = 'parallel-decisions'

const UNKNOWN_CRITERION =
	'The event has not concluded by `today` in the state, or the evidence does not establish which Outcome happened.'
const PARALLEL_INSTRUCTIONS_SUFFIX =
	`${GUARD_INSTRUCTIONS} Select ${DECISIONS_UNKNOWN_KEY} if the event has not concluded by \`today\` in the state, or if the ` +
	'evidence is insufficient to settle which Outcome happened.'

const decisionsResponseSchema = z.object({
	answers: z.object({
		[DECISIONS_QUESTION_NAME]: decisionsAnswerSchema,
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
export const buildDecisionsRequest = (specification: Specification, question: QuestionView, now: Date) => ({
	state: {
		today: getIsoDate(now),
		ask_time: getAskTimeIso(question),
	},
	questions: {
		[DECISIONS_QUESTION_NAME]: {
			type: 'choice',
			instructions: `${formatQuestionText(specification)}\n\n${PARALLEL_INSTRUCTIONS_SUFFIX}`,
			criteria: buildDecisionsCriteria(specification, UNKNOWN_CRITERION),
		},
	},
	advanced_settings: { include_excerpts: false },
})

/**
 * Parses a reply body as a Decisions answer to the `outcome` question, with
 * the sources Parallel cites, or returns `undefined` if it isn't one.
 */
export const parseDecisions = (body: string) => {
	try {
		const parsed = decisionsResponseSchema.safeParse(JSON.parse(body))
		return parsed.success
			? { answer: parsed.data.answers[DECISIONS_QUESTION_NAME], citations: parsed.data.citations }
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
		return pickFromDecisionsAnswer(PARALLEL_DECISIONS_MEMBER, decisions.answer, outcomeCount, log)
	},
}
