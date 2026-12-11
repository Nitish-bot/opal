// Prints where each Question given stands on devnet: its Route and Step
// configurations, the Attester included, its state, its Answer, who decided
// it, when it is final, and its Attempts. Run it from workflow/answer-question
// with
// `bun run show-question <question>...`.
import { parseArgs } from 'node:util'
import { address, createSolanaRpc, isSome, type Option, unwrapOption } from '@solana/kit'
import {
	type Answer,
	type AttestConfig,
	Decider,
	fetchQuestion,
	type PanelConfig,
	QuestionState,
	type ReviewConfig,
	Route,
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
		? 'none'
		: `attempt interval ${config.attemptInterval} s, minimum confidence ${config.minimumConfidence}%`
}

const formatReviewConfig = (reviewConfig: Option<ReviewConfig>) => {
	const config = unwrapOption(reviewConfig)
	if (config === null) {
		return 'none'
	}
	const overrule = config.reviewerCanOverrule ? 'can' : "can't"
	return `Reviewer ${config.reviewer}, who ${overrule} Overrule, Review window ${config.reviewWindow} s`
}

const formatAttestConfig = (attestConfig: Option<AttestConfig>) => {
	const config = unwrapOption(attestConfig)
	return config === null ? 'none' : `Attester ${config.attester}`
}

const rpc = createSolanaRpc(options.rpc)
for (const question of positionals) {
	const { data } = await fetchQuestion(rpc, address(question), { commitment: 'confirmed' })
	const decider = unwrapOption(data.decidedBy)
	console.log(
		[
			`Question ${question}`,
			`  route: ${Route[data.route]}`,
			`  panel config: ${formatPanelConfig(data.panelConfig)}`,
			`  review config: ${formatReviewConfig(data.reviewConfig)}`,
			`  attest config: ${formatAttestConfig(data.attestConfig)}`,
			`  state: ${QuestionState[data.state]}`,
			`  answer: ${formatAnswer(data.answer)}, decided by ${decider === null ? 'nobody' : Decider[decider]}, posted ${formatTime(data.postedAt)}, final at ${formatTime(data.finalAt)}`,
			`  attempts: ${data.attempts.counted} counted, request ${data.attempts.requestNumber} open since ${formatTime(data.attempts.requestedAt)}`,
			`  ask time ${formatTime(data.askTime)}, deadline ${formatTime(data.deadline)}`,
		].join('\n'),
	)
}
