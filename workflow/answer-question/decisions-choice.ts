// Shared contract for Decisions-style `choice`/`refusal` Panel members.
import { z } from 'zod'
import type { MemberPick } from './opal-client/types/memberPick'
import { describeOutcome, getOutcomeIndex, toBasisPoints } from './panel'
import type { Specification } from './specification'

export const DECISIONS_QUESTION_NAME = 'outcome'
export const DECISIONS_UNKNOWN_KEY = 'unknown'

export const decisionsAnswerSchema = z.discriminatedUnion('type', [
	z.object({
		type: z.literal('choice'),
		choice: z.string(),
		probabilities: z.record(z.string(), z.number().min(0).max(1)),
	}),
	z.object({ type: z.literal('refusal') }),
])

export type DecisionsAnswer = z.infer<typeof decisionsAnswerSchema>

/** Builds the Decisions `criteria` map from the Question's Outcomes plus `"unknown"`. */
export const buildDecisionsCriteria = (
	specification: Specification,
	unknownCriterion: string,
): Record<string, string> => ({
	...Object.fromEntries(specification.outcomes.map((outcome, index) => [String(index), describeOutcome(outcome)])),
	[DECISIONS_UNKNOWN_KEY]: unknownCriterion,
})

/** Maps a validated Decisions `choice`/`refusal` answer into a `MemberPick`. */
export const pickFromDecisionsAnswer = (
	memberName: string,
	answer: DecisionsAnswer,
	outcomeCount: number,
	log: (message: string) => void,
): MemberPick => {
	log(`${memberName} answered ${JSON.stringify(answer)}`)
	if (answer.type !== 'choice' || answer.choice === DECISIONS_UNKNOWN_KEY) {
		return { __kind: 'Unknown' }
	}
	const index = getOutcomeIndex(answer.choice, outcomeCount)
	const probability =
		index !== undefined && Object.hasOwn(answer.probabilities, answer.choice)
			? answer.probabilities[answer.choice]
			: undefined
	if (index === undefined || probability === undefined) {
		log(`${memberName} returned an invalid choice or missing probability for "${answer.choice}"`)
		return { __kind: 'Failed' }
	}
	return { __kind: 'Outcome', index, confidence: toBasisPoints(probability) }
}
