// Prints where each Question given stands on devnet: its Route and Step
// configurations, the Attester included, its state, its Answer, who decided
// it, when it is final, and its Attempts. Run it from workflow/answer-question
// with
// `bun run show-question <question>...`.
import { parseArgs } from 'node:util'
import { address, createSolanaRpc, isSome, type Option, unwrapOption } from '@solana/kit'
import {
	type Answer,
	type Attempts,
	Decider,
	DEFAULT_ATTEMPT_INTERVAL,
	DEFAULT_MINIMUM_CONFIDENCE,
	fetchQuestion,
	type PanelConfig,
	QuestionState,
	type ReviewConfig,
	type RouteConfig,
} from '../opal-client'
import { CONNECTION_OPTIONS, exitWithError } from './cli'

const { values: options, positionals } = parseArgs({ allowPositionals: true, options: CONNECTION_OPTIONS })

if (positionals.length === 0) {
	exitWithError('Usage: bun run show-question <question>...')
}

const formatTime = (time: Option<bigint> | bigint) => {
	const seconds = typeof time === 'bigint' ? time : unwrapOption(time)
	return seconds === null ? 'none' : new Date(Number(seconds) * 1000).toISOString()
}

const formatAnswer = (answer: Option<Answer>) => {
	if (!isSome(answer)) {
		return 'none'
	}
	return answer.value.__kind === 'Void' ? 'Void' : `Outcome ${answer.value.fields[0]}`
}

const formatPanelConfig = (panelConfig: Option<PanelConfig>) => {
	const config = unwrapOption(panelConfig)
	return config === null
		? `Opal's defaults (attempt interval ${DEFAULT_ATTEMPT_INTERVAL} s, minimum confidence ${DEFAULT_MINIMUM_CONFIDENCE}%)`
		: `attempt interval ${config.attemptInterval} s, minimum confidence ${config.minimumConfidence}%`
}

const formatReviewConfig = (config: ReviewConfig) => {
	const overrule = config.reviewerCanOverrule ? 'can' : "can't"
	return `Reviewer ${config.reviewer}, who ${overrule} Overrule, Review window ${config.reviewWindow} s`
}

/** The Route's line, then a line for the configuration of each of its Steps. */
const formatRoute = (route: RouteConfig) => {
	const routeLine = `  route: ${route.__kind}`
	switch (route.__kind) {
		case 'IndependentPanel':
			return [routeLine, `  panel config: ${formatPanelConfig(route.panel)}`]
		case 'ReviewedPanel':
			return [
				routeLine,
				`  panel config: ${formatPanelConfig(route.panel)}`,
				`  review config: ${formatReviewConfig(route.review)}`,
			]
		case 'TrustedAttester':
			return [routeLine, `  attest config: Attester ${route.attest.attester}`]
	}
}

const formatAttempts = (storedAttempts: Option<Attempts>) => {
	const attempts = unwrapOption(storedAttempts)
	return attempts === null
		? 'none, as the Route has no Panel Step'
		: `${attempts.counted} counted, request ${attempts.requestNumber} open since ${formatTime(attempts.requestedAt)}`
}

const rpc = createSolanaRpc(options.rpc)
for (const question of positionals) {
	const { data } = await fetchQuestion(rpc, address(question), { commitment: 'confirmed' })
	const decider = unwrapOption(data.decidedBy)
	console.log(
		[
			`Question ${question}`,
			...formatRoute(data.route),
			`  state: ${QuestionState[data.state]}`,
			`  answer: ${formatAnswer(data.answer)}, decided by ${decider === null ? 'nobody' : Decider[decider]}, posted ${formatTime(data.postedAt)}, final at ${formatTime(data.finalAt)}`,
			`  attempts: ${formatAttempts(data.attempts)}`,
			`  ask time ${formatTime(data.askTime)}, deadline ${formatTime(data.deadline)}`,
		].join('\n'),
	)
}
