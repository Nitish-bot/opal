// Exa Decisions API adapter (`exa-decisions`): sends a `/search` request with
// `decisions` and maps Exa's reply into a `MemberPick`.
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

export const EXA_DECISIONS_MEMBER = 'exa-decisions'

// Top 10 web search results Exa's decision layer evaluates per question.
const EXA_SEARCH_RESULTS = 10
const UNKNOWN_CRITERION =
	"The event has not concluded by today's date, or the evidence does not establish which Outcome happened."
const EXA_DECISION_RULES =
	`${GUARD_INSTRUCTIONS} Select ${DECISIONS_UNKNOWN_KEY} if the event has not concluded by today's date, or if the ` +
	'evidence is insufficient to settle which Outcome happened.'

const exaResponseSchema = z.object({
	results: z.array(z.object({ url: z.string() })).optional().default([]),
	warnings: z.array(z.object({ code: z.string(), path: z.string().optional() })).optional().default([]),
	decisions: z.object({
		answers: z.object({
			[DECISIONS_QUESTION_NAME]: decisionsAnswerSchema,
		}),
	}),
})

/**
 * Builds an Exa `/search` request with `decisions`: `query` holds the Title,
 * `decisionPrompt` sets `today`, `ask_time`, and the injection guard, and
 * `questions.outcome` holds the Title, rules, Outcomes, and `"unknown"`.
 * `contents` is omitted so responses stay small while Exa still judges the top
 * results' highlights server-side.
 */
export const buildExaRequest = (specification: Specification, question: QuestionView, now: Date) => ({
	query: specification.title,
	type: 'auto',
	numResults: EXA_SEARCH_RESULTS,
	decisions: {
		decisionPrompt: `Today is ${getIsoDate(now)}. Ask time: ${getAskTimeIso(question)}. ${EXA_DECISION_RULES}`,
		questions: {
			[DECISIONS_QUESTION_NAME]: {
				type: 'choice',
				instructions: formatQuestionText(specification),
				criteria: buildDecisionsCriteria(specification, UNKNOWN_CRITERION),
			},
		},
	},
})

const parseExa = (body: string) => {
	try {
		const parsed = exaResponseSchema.safeParse(JSON.parse(body))
		return parsed.success
			? {
					answer: parsed.data.decisions.answers[DECISIONS_QUESTION_NAME],
					results: parsed.data.results,
					decisionsUnavailable: parsed.data.warnings.some(
						(warning) => warning.code === 'DECISIONS_UNAVAILABLE' && warning.path === '/decisions',
					),
				}
			: undefined
	} catch {
		return undefined
	}
}

export const exaDecisionsAdapter: PanelMemberAdapter = {
	name: EXA_DECISIONS_MEMBER,
	buildRequest: buildExaRequest,
	parseReply: (body, outcomeCount, log): MemberPick => {
		const exa = parseExa(body)
		if (exa === undefined) {
			log(`${EXA_DECISIONS_MEMBER}'s reply isn't a Decisions answer`)
			return { __kind: 'Failed' }
		}
		if (exa.decisionsUnavailable) {
			log(`${EXA_DECISIONS_MEMBER}'s decision step failed (DECISIONS_UNAVAILABLE)`)
			return { __kind: 'Failed' }
		}
		for (const result of exa.results) {
			log(`Cited: ${result.url}`)
		}
		return pickFromDecisionsAnswer(EXA_DECISIONS_MEMBER, exa.answer, outcomeCount, log)
	},
}
