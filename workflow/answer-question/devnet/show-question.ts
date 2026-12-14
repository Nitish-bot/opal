// Prints where each Question given stands on devnet: its Route and the
// configuration of each of its Steps, as the table in devnet/routes.ts prints
// them, its state, its Answer, who decided it, when it is final, and its
// Attempts. Run it from workflow/answer-question with
// `bun run show-question <question>...`.
import { parseArgs } from 'node:util'
import { address, createSolanaRpc, isSome, type Option, unwrapOption } from '@solana/kit'
import { type Answer, type Attempts, Decider, fetchConfig, fetchQuestion, findConfigPda, QuestionState } from '../opal-client'
import { CONNECTION_OPTIONS, exitWithError } from './cli'
import { formatStepConfigs, ROUTES } from './routes'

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

const formatAttempts = (storedAttempts: Option<Attempts>) => {
	const attempts = unwrapOption(storedAttempts)
	return attempts === null
		? 'none, as the Route has no Panel Step'
		: `${attempts.counted} counted, request ${attempts.requestNumber} open since ${formatTime(attempts.requestedAt)}`
}

const rpc = createSolanaRpc(options.rpc)
const { data: config } = await fetchConfig(rpc, (await findConfigPda())[0], { commitment: 'confirmed' })
for (const question of positionals) {
	const { data } = await fetchQuestion(rpc, address(question), { commitment: 'confirmed' })
	const decider = unwrapOption(data.decidedBy)
	console.log(
		[
			`Question ${question}`,
			`  route: ${ROUTES[data.route.__kind].label}`,
			...formatStepConfigs(data.route, config).map((line) => `  ${line}`),
			`  state: ${QuestionState[data.state]}`,
			`  answer: ${formatAnswer(data.answer)}, decided by ${decider === null ? 'nobody' : Decider[decider]}, posted ${formatTime(data.postedAt)}, final at ${formatTime(data.finalAt)}`,
			`  attempts: ${formatAttempts(data.attempts)}`,
			`  ask time ${formatTime(data.askTime)}, deadline ${formatTime(data.deadline)}`,
		].join('\n'),
	)
}
