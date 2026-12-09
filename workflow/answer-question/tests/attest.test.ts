import { after, before, test } from 'node:test'
import assert from 'node:assert'
import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { type Address, generateKeyPairSigner, some, writeKeyPairSigner } from '@solana/kit'
import { fetchSysvarClock } from '@solana/sysvars'
import { Decider, fetchQuestion, QuestionState, Route, VOID_ANSWER } from '../opal-client'
import { createQuestion } from '../devnet/opal'
import { describeWithSurfpool, type Environment, startSurfpoolWithOpal } from './environment'

const ATTEST_PATH = new URL('../devnet/attest.ts', import.meta.url).pathname

// No Attempt runs on the Trusted attester, so nothing reads the Specification.
const SPECIFICATION = { arweaveTransactionId: new Uint8Array(32), length: 1, sha256: new Uint8Array(32) }

describeWithSurfpool('the devnet attest command, against Surfpool', () => {
	let environment: Environment
	let attester: Address
	let attesterKeypairPath: string

	before(async () => {
		environment = await startSurfpoolWithOpal()
		const signer = await generateKeyPairSigner(true)
		attester = signer.address
		attesterKeypairPath = join(await mkdtemp(join(tmpdir(), 'opal-attester-')), 'id.json')
		await writeKeyPairSigner(signer, attesterKeypairPath)
		await environment.solana.fund(attester)
	})

	after(() => environment?.surfpool.stop())

	/** Runs `attest` against Surfpool, signed by the Attester, and returns its exit code and error output. */
	const runAttest = async (question: Address, answer: string) => {
		const { surfpool } = environment
		const command = Bun.spawn(
			[
				'bun',
				ATTEST_PATH,
				question,
				answer,
				'--keypair',
				attesterKeypairPath,
				'--rpc',
				surfpool.url,
				'--rpc-subscriptions',
				surfpool.webSocketUrl,
			],
			{ stdout: 'pipe', stderr: 'pipe' },
		)
		const [stderr, exitCode] = await Promise.all([new Response(command.stderr).text(), command.exited])
		return { exitCode, stderr }
	}

	const createAttestedQuestion = async () => {
		const { solana, integrator, treasury } = environment
		const clock = await fetchSysvarClock(solana.rpc)
		return createQuestion(solana, integrator, treasury, {
			specification: SPECIFICATION,
			outcomeCount: 2,
			askTime: clock.unixTimestamp,
			route: Route.TrustedAttester,
			attestConfig: { attester },
		})
	}

	for (const [answer, stored] of [
		['1', 1],
		['void', VOID_ANSWER],
	] as const) {
		test(`posts ${answer} as the Answer, final at once`, async () => {
			const question = await createAttestedQuestion()

			const { exitCode, stderr } = await runAttest(question, answer)

			assert.equal(exitCode, 0, stderr)
			const { data } = await fetchQuestion(environment.solana.rpc, question, { commitment: 'confirmed' })
			assert.equal(data.state, QuestionState.Resolved)
			assert.deepEqual(data.answer, some(stored))
			assert.deepEqual(data.decidedBy, some(Decider.Attester))
			assert.deepEqual(data.finalAt, data.postedAt)
		})
	}

	test('refuses an Answer that is neither an Outcome index nor void, before sending anything', async () => {
		const question = await createAttestedQuestion()

		const { exitCode, stderr } = await runAttest(question, 'yes')

		assert.equal(exitCode, 1)
		assert.match(stderr, /The Answer must be an Outcome index from 0 to 254, or void/)
		const { data } = await fetchQuestion(environment.solana.rpc, question, { commitment: 'confirmed' })
		assert.equal(data.state, QuestionState.Pending)
	})
})
