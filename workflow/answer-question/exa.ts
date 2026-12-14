// Exa Answer API adapter (`exa-answer`): sends a structured-output Answer
// query and maps Exa's reply into a `MemberPick`.
import { z } from 'zod'
import type { QuestionView } from './opal'
import type { MemberPick } from './opal-client/types/memberPick'
import {
	describeOutcome,
	getAskTimeIso,
	getIsoDate,
	getOutcomeIndex,
	GUARD_INSTRUCTIONS,
	type PanelMemberAdapter,
	toBasisPoints,
	UNKNOWN,
	UNKNOWN_CRITERION,
} from './panel'
import type { Specification } from './specification'

export const EXA_ANSWER_MEMBER = 'exa-answer'

const exaResponseSchema = z.object({
	answer: z.object({
		choice: z.string(),
		confidence: z.number().min(0).max(1),
	}),
	citations: z.array(z.object({ url: z.string() })).optional().default([]),
})

/**
 * Builds an Exa `/answer` request with `outputSchema` asking for `choice`
 * (an Outcome index key or `"unknown"`) and `confidence` in `[0, 1]`.
 */
export const buildExaRequest = (specification: Specification, question: QuestionView, now: Date) => {
	const outcomeKeys = specification.outcomes.map((_, index) => String(index))
	const options = [
		...specification.outcomes.map((outcome, index) => `${index}: ${describeOutcome(outcome)}`),
		`${UNKNOWN}: ${UNKNOWN_CRITERION}`,
	].join('\n')
	const query = [
		specification.title,
		specification.rules,
		`Outcomes:\n${options}`,
		`state:\ntoday: ${getIsoDate(now)}\nask_time: ${getAskTimeIso(question)}`,
	].join('\n\n')
	const systemPrompt =
		`${GUARD_INSTRUCTIONS}\n` +
		`Return JSON matching the schema with \`choice\` set to an Outcome key or "${UNKNOWN}", ` +
		'and `confidence` set to your confidence from 0 to 1.'

	return {
		query,
		systemPrompt,
		text: false,
		outputSchema: {
			type: 'object',
			properties: {
				choice: {
					type: 'string',
					enum: [...outcomeKeys, UNKNOWN],
					description: `The Outcome index key or "${UNKNOWN}".`,
				},
				confidence: {
					type: 'number',
					minimum: 0,
					maximum: 1,
					description: 'Confidence in the chosen outcome, from 0 to 1.',
				},
			},
			required: ['choice', 'confidence'],
			additionalProperties: false,
		},
	}
}

export type ExaRequest = ReturnType<typeof buildExaRequest>

const parseExa = (body: string) => {
	try {
		const parsed = exaResponseSchema.safeParse(JSON.parse(body))
		return parsed.success ? parsed.data : undefined
	} catch {
		return undefined
	}
}

export const exaAnswerAdapter: PanelMemberAdapter = {
	name: EXA_ANSWER_MEMBER,
	buildRequest: buildExaRequest,
	parseReply: (body, outcomeCount, log): MemberPick => {
		const exa = parseExa(body)
		if (exa === undefined) {
			log(`${EXA_ANSWER_MEMBER}'s reply isn't a valid answer`)
			return { __kind: 'Failed' }
		}
		for (const citation of exa.citations) {
			log(`Cited: ${citation.url}`)
		}
		log(`${EXA_ANSWER_MEMBER} answered ${JSON.stringify(exa.answer)}`)
		if (exa.answer.choice === UNKNOWN) {
			return { __kind: 'Unknown' }
		}
		const index = getOutcomeIndex(exa.answer.choice, outcomeCount)
		if (index === undefined) {
			return { __kind: 'Unknown' }
		}
		return { __kind: 'Outcome', index, confidence: toBasisPoints(exa.answer.confidence) }
	},
}
