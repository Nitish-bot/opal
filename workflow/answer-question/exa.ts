// Exa Decisions API adapter (`exa-decisions`): sends a `/search` request with
// `decisions` and maps Exa's reply into a `MemberPick`.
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

export const EXA_DECISIONS_MEMBER = 'exa-decisions'

const QUESTION_NAME = 'outcome'
const UNKNOWN = 'unknown'
const UNKNOWN_CRITERION =
	"The event has not concluded by today's date, or the evidence does not establish which Outcome happened."
const EXA_DECISION_RULES =
	`${GUARD_INSTRUCTIONS} Select ${UNKNOWN} if the event has not concluded by today's date, or if the ` +
	'evidence is insufficient to settle which Outcome happened.'

const exaResponseSchema = z.object({
	results: z.array(z.object({ url: z.string() })).optional().default([]),
	warnings: z.array(z.object({ code: z.string(), path: z.string().optional() })).optional().default([]),
	decisions: z.object({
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
	}),
})

/**
 * Builds an Exa `/search` request with `decisions`: `query` holds the Title,
 * `decisionPrompt` sets `today`, `ask_time`, and the injection guard, and
 * `questions.outcome` holds the Title, rules, Outcomes, and `"unknown"`.
 * `contents` is omitted so responses stay small while Exa still judges the top
 * results' highlights server-side.
 */
export const buildExaRequest = (specification: Specification, question: QuestionView, now: Date) => {
	const outcomeCriteria = Object.fromEntries(
		specification.outcomes.map((outcome, index) => [String(index), describeOutcome(outcome)]),
	)
	return {
		query: specification.title,
		type: 'auto',
		numResults: 10,
		decisions: {
			decisionPrompt: `Today is ${getIsoDate(now)}. Ask time: ${getAskTimeIso(question)}. ${EXA_DECISION_RULES}`,
			questions: {
				[QUESTION_NAME]: {
					type: 'choice',
					instructions: formatQuestionText(specification),
					criteria: { ...outcomeCriteria, [UNKNOWN]: UNKNOWN_CRITERION },
				},
			},
		},
	}
}

export type ExaRequest = ReturnType<typeof buildExaRequest>

const parseExa = (body: string) => {
	try {
		const parsed = exaResponseSchema.safeParse(JSON.parse(body))
		return parsed.success
			? {
					answer: parsed.data.decisions.answers[QUESTION_NAME],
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
		log(`${EXA_DECISIONS_MEMBER} answered ${JSON.stringify(exa.answer)}`)
		const { answer } = exa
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
