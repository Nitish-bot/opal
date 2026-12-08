// Prints where each Question given stands on devnet: its state, Answer, who
// decided it and its Attempts. Run it from workflow/answer-question with
// `bun run show-question <question>...`.
import { parseArgs } from 'node:util'
import { address, createSolanaRpc, isSome, type Option, unwrapOption } from '@solana/kit'
import { Decider, fetchQuestion, QuestionState, VOID_ANSWER } from '../opal-client'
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

const rpc = createSolanaRpc(options.rpc)
for (const question of positionals) {
	const { data } = await fetchQuestion(rpc, address(question), { commitment: 'confirmed' })
	const decider = unwrapOption(data.decidedBy)
	console.log(
		[
			`Question ${question}`,
			`  state: ${QuestionState[data.state]}`,
			`  answer: ${formatAnswer(data.answer)}, decided by ${decider === null ? 'nobody' : Decider[decider]}, posted ${formatTime(data.postedAt)}`,
			`  attempts: ${data.countedAttempts} counted, request ${data.requestNumber} open since ${formatTime(data.requestedAt)}`,
			`  ask time ${formatTime(data.askTime)}, deadline ${formatTime(data.deadline)}`,
		].join('\n'),
	)
}
