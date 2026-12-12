// What creating a Question stores and charges on each Route, whether a signer
// or an Integrator's program creates it, and that creation leaves room in a
// legacy transaction for the Integrator's own instructions.
import { describe, expect, test } from 'bun:test'
import { TOKEN_ERROR__INSUFFICIENT_FUNDS } from '@solana-program/token'
import { createNoopSigner, getTransactionEncoder, none, some, unwrapOption } from '@solana/kit'
import {
	getUpdateRouteSettingsInstructionAsync,
	OPAL_ERROR__ASK_TIME_IN_PAST,
	parseCreateQuestionInstruction,
	QUESTION_DISCRIMINATOR,
	QuestionState,
	Route,
} from '../opal-client'
import {
	ASK_TIME,
	type Chain,
	createChain,
	DEFAULT_DEADLINE,
	forwardThroughTestCaller,
	hasStep,
	LARGEST,
	ROUTE_ACCOUNTS,
	ROUTE_KINDS,
	ROUTES,
	type RouteKind,
	TEST_CALLER_CREATOR,
} from './chain'

// Indexers filter Questions by Route at the first byte of the stored Route
// configuration, after the discriminator, the creator and the state.
const ROUTE_OFFSET = 8 + 32 + 1

type CreationInstruction = Awaited<ReturnType<Chain['getCreateQuestionInstruction']>>

/** Checks that the Question holds what its creation instruction passed, Pending with no Attempt requests. */
const expectCreated = (chain: Chain, route: RouteKind, instruction: CreationInstruction) => {
	const { accounts, data } = parseCreateQuestionInstruction(instruction)
	const address = accounts.question.address
	const question = chain.readQuestion(address)
	expect(question).toEqual({
		discriminator: QUESTION_DISCRIMINATOR,
		creator: accounts.creator.address,
		state: QuestionState.Pending,
		route: data.route,
		id: data.id,
		specification: data.specification,
		outcomeCount: data.outcomeCount,
		askTime: data.askTime,
		deadline: unwrapOption(data.deadline) ?? DEFAULT_DEADLINE,
		attempts: hasStep(route, 'Panel')
			? some({ counted: 0, requestNumber: 0, requestedAt: none(), lastCountedAt: none() })
			: none(),
		answer: none(),
		decidedBy: none(),
		postedAt: none(),
		finalAt: none(),
		bump: question.bump,
	})
	const account = chain.svm.getAccount(address)
	expect(account.exists && account.data[ROUTE_OFFSET]).toBe(Route[route])
}

for (const route of ROUTE_KINDS) {
	describe(route, () => {
		test("creation stores the Question, with Opal's defaults for the optional fields left out", async () => {
			const chain = await createChain()
			const instruction = await chain.getCreateQuestionInstruction({ route })
			chain.send([instruction], chain.integrator.signer.address)
			expectCreated(chain, route, instruction)
		})

		test("creation through an Integrator's program, signed by its PDA, stores every optional field", async () => {
			const chain = await createChain()
			const creator = createNoopSigner(TEST_CALLER_CREATOR)
			const instruction = await chain.getCreateQuestionInstruction({ route, creator, ...LARGEST })
			const forwarded = forwardThroughTestCaller(instruction)
			chain.setTime(ASK_TIME + 1n)
			expect(chain.getRefusal([forwarded], chain.integrator.signer.address)).toBe(OPAL_ERROR__ASK_TIME_IN_PAST)
			chain.setTime(ASK_TIME)
			chain.send([forwarded], chain.integrator.signer.address)
			expectCreated(chain, route, instruction)
		})

		// A zero Fee, as on devnet, needs no USDC from the payer.
		test("creation charges the Route's Fee as the Admin last set it, zero included", async () => {
			for (const fee of [ROUTES[route].fee + 1n, 0n]) {
				const chain = await createChain()
				const update = await getUpdateRouteSettingsInstructionAsync({
					admin: chain.admin,
					routeSettings: ROUTE_ACCOUNTS[route],
					params: { fee },
				})
				chain.send([update])
				const payer = chain.createPayer(fee)
				await chain.ask({ route, payer })
				expect(chain.getTokenBalance(payer.tokenAccount)).toBe(0n)
				expect(chain.getTokenBalance(chain.treasury)).toBe(fee)
			}
		})

		test("creation fails when the payer can't pay the Fee", async () => {
			const chain = await createChain()
			const payer = chain.createPayer(ROUTES[route].fee - 1n)
			const instruction = await chain.getCreateQuestionInstruction({ route, payer })
			expect(chain.getRefusal([instruction], payer.signer.address)).toBe(TOKEN_ERROR__INSUFFICIENT_FUNDS)
		})
	})
}

// The most an Integrator's creation transaction can take, leaving the rest of
// a 1,232-byte legacy transaction for its own instructions. AGENTS.md keeps
// every Route's creation within it.
const MAXIMUM_CREATION_TRANSACTION_SIZE = 700

test('creation on every Route fits in 700 bytes of a legacy transaction', async () => {
	const chain = await createChain()
	// A separate creator and payer, and every optional field set.
	const creator = chain.createSigner()
	const oversized: Array<[RouteKind, number]> = []
	for (const route of ROUTE_KINDS) {
		const instruction = await chain.getCreateQuestionInstruction({ route, creator, ...LARGEST })
		const transaction = chain.buildTransaction([instruction], chain.integrator.signer.address)
		const size = getTransactionEncoder().encode(transaction).length
		if (size > MAXIMUM_CREATION_TRANSACTION_SIZE) {
			oversized.push([route, size])
		}
		chain.send([instruction], chain.integrator.signer.address)
	}
	expect(oversized).toEqual([])
})
