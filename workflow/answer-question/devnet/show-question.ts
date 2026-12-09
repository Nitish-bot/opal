// Prints where each Question given stands on devnet: its Route and Step
// settings, its state, its Answer, who decided it, when it is final, and its
// Attempts. Run it from workflow/answer-question with
// `bun run show-question <question>...`.
import { parseArgs } from 'node:util'
import { address, createSolanaRpc, isSome, type Option, unwrapOption } from '@solana/kit'
import {
	Decider,
	fetchQuestion,
	type PanelSettings,
	QuestionState,
	type ReviewSettings,
	Route,
	VOID_ANSWER,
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

const formatAnswer = (answer: Option<number>) => {
	if (!isSome(answer)) {
		return 'none'
	}
	return answer.value === VOID_ANSWER ? 'Void' : `Outcome ${answer.value}`
}

const formatPanelSettings = (panelSettings: Option<PanelSettings>) => {
	const settings = unwrapOption(panelSettings)
	return settings === null
		? 'none'
		: `attempt interval ${settings.attemptInterval} s, minimum confidence ${settings.minimumConfidence}%`
}

const formatReviewSettings = (reviewSettings: Option<ReviewSettings>) => {
	const settings = unwrapOption(reviewSettings)
	if (settings === null) {
		return 'none'
	}
	const overrule = settings.reviewerCanOverrule ? 'can' : "can't"
	return `Reviewer ${settings.reviewer}, who ${overrule} Overrule, Review window ${settings.reviewWindow} s`
}

const rpc = createSolanaRpc(options.rpc)
for (const question of positionals) {
	const { data } = await fetchQuestion(rpc, address(question), { commitment: 'confirmed' })
	const decider = unwrapOption(data.decidedBy)
	console.log(
		[
			`Question ${question}`,
			`  route: ${Route[data.route]}`,
			`  panel settings: ${formatPanelSettings(data.panelSettings)}`,
			`  review settings: ${formatReviewSettings(data.reviewSettings)}`,
			`  state: ${QuestionState[data.state]}`,
			`  answer: ${formatAnswer(data.answer)}, decided by ${decider === null ? 'nobody' : Decider[decider]}, posted ${formatTime(data.postedAt)}, final at ${formatTime(data.finalAt)}`,
			`  attempts: ${data.countedAttempts} counted, request ${data.requestNumber} open since ${formatTime(data.requestedAt)}`,
			`  ask time ${formatTime(data.askTime)}, deadline ${formatTime(data.deadline)}`,
		].join('\n'),
	)
}
