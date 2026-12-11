// Acts as Opal's Admin, as an Integrator and as an Attester, on devnet or on the tests' Surfpool
// fork of it, through the Solana Kit client generated from Opal's IDL.
import { CryptoHasher } from 'bun'
import { getCreateAssociatedTokenIdempotentInstructionAsync, findAssociatedTokenPda, TOKEN_PROGRAM_ADDRESS } from '@solana-program/token'
import {
	type Address,
	address,
	airdropFactory,
	appendTransactionMessageInstructions,
	assertIsTransactionWithBlockhashLifetime,
	createSolanaRpc,
	createSolanaRpcSubscriptions,
	createTransactionMessage,
	generateKeyPairSigner,
	getSignatureFromTransaction,
	type Instruction,
	type KeyPairSigner,
	lamports,
	pipe,
	sendAndConfirmTransactionFactory,
	setTransactionMessageFeePayerSigner,
	setTransactionMessageLifetimeUsingBlockhash,
	type Signature,
	signTransactionMessageWithSigners,
} from '@solana/kit'
import { fetchSysvarClock } from '@solana/sysvars'
import {
	type AnswerArgs,
	type AttestConfigArgs,
	findQuestionPda,
	getCreateIndependentPanelQuestionInstructionAsync,
	getCreateReviewedPanelQuestionInstructionAsync,
	getCreateTrustedAttesterQuestionInstructionAsync,
	getAttestInstruction,
	getInitializeConfigInstructionAsync,
	getInitializeRouteSettingsInstructionAsync,
	getRequestAttemptInstruction,
	isOpalError,
	MAX_DEADLINE_AFTER_ASK_TIME,
	MIN_DEADLINE_AFTER_ASK_TIME,
	OPAL_ERROR__ASK_TIME_IN_PAST,
	type PanelConfigArgs,
	type ReviewConfigArgs,
	Route,
	type SpecificationArgs,
} from '../opal-client'
import { ensureError } from '../errors'
import { findProgramDataPda, findRouteSettingsPda, MOCK_FORWARDER_PROGRAM } from './addresses'

/** Every Route, in the order of its byte. */
const ROUTES = Object.values(Route).filter((route) => typeof route === 'number')

const DEVNET_USDC = address('4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU')

// CRE's simulator always reports this workflow owner.
export const SIMULATOR_WORKFLOW_OWNER = new Uint8Array(20).fill(0xaa)

// Enough for every transaction the tests send, and for the simulator's report.
const AIRDROP_AMOUNT = lamports(10_000_000_000n)

export type Solana = ReturnType<typeof connectToSolana>

export const connectToSolana = (rpcUrl: string, rpcSubscriptionsUrl: string) => {
	const rpc = createSolanaRpc(rpcUrl)
	const rpcSubscriptions = createSolanaRpcSubscriptions(rpcSubscriptionsUrl)
	const sendAndConfirmTransaction = sendAndConfirmTransactionFactory({ rpc, rpcSubscriptions })
	const airdrop = airdropFactory({ rpc, rpcSubscriptions })

	const sendTransaction = async (
		feePayer: KeyPairSigner,
		instructions: Array<Instruction>,
	): Promise<Signature> => {
		const { value: latestBlockhash } = await rpc.getLatestBlockhash().send()
		const transaction = await signTransactionMessageWithSigners(
			pipe(
				createTransactionMessage({ version: 'legacy' }),
				(message) => setTransactionMessageFeePayerSigner(feePayer, message),
				(message) => setTransactionMessageLifetimeUsingBlockhash(latestBlockhash, message),
				(message) => appendTransactionMessageInstructions(instructions, message),
			),
		)
		assertIsTransactionWithBlockhashLifetime(transaction)
		await sendAndConfirmTransaction(transaction, { commitment: 'confirmed' })
		return getSignatureFromTransaction(transaction)
	}

	const fund = (recipientAddress: Address) =>
		airdrop({ recipientAddress, lamports: AIRDROP_AMOUNT, commitment: 'confirmed' })

	const createFundedSigner = async () => {
		const signer = await generateKeyPairSigner()
		await fund(signer.address)
		return signer
	}

	return { rpc, sendTransaction, fund, createFundedSigner }
}

/** The bytes Opal's Config stores for a workflow name: the first 10 hex characters of its SHA-256. */
export const encodeWorkflowName = (workflowName: string) =>
	new TextEncoder().encode(new CryptoHasher('sha256').update(workflowName).digest('hex').slice(0, 10))

const createUsdcAccount = async (solana: Solana, payer: KeyPairSigner, owner: Address) => {
	await solana.sendTransaction(payer, [
		await getCreateAssociatedTokenIdempotentInstructionAsync({ payer, owner, mint: DEVNET_USDC }),
	])
	const [tokenAccount] = await findAssociatedTokenPda({
		owner,
		mint: DEVNET_USDC,
		tokenProgram: TOKEN_PROGRAM_ADDRESS,
	})
	return tokenAccount
}

/**
 * Initializes Opal's Config and every Route's account, with a Fee of zero on
 * each Route, naming the upgrade authority as the Admin and its USDC account
 * as the treasury. The Config trusts reports that the mock forwarder delivers
 * through the forwarder state `forwarderState`, when the simulator's workflow
 * owner and the named workflow sent them.
 */
export const initializeConfig = async (
	solana: Solana,
	upgradeAuthority: KeyPairSigner,
	workflowName: string,
	forwarderState: Address,
) => {
	const programData = await findProgramDataPda()
	const treasury = await createUsdcAccount(solana, upgradeAuthority, upgradeAuthority.address)
	const initializeRouteSettingsInstructions = await Promise.all(
		ROUTES.map(async (route) =>
			getInitializeRouteSettingsInstructionAsync({
				admin: upgradeAuthority,
				routeSettings: await findRouteSettingsPda(route),
				route,
				params: { fee: 0n },
			}),
		),
	)
	await solana.sendTransaction(upgradeAuthority, [
		await getInitializeConfigInstructionAsync({
			upgradeAuthority,
			programData,
			treasury,
			params: {
				admin: upgradeAuthority.address,
				feeMint: DEVNET_USDC,
				treasury,
				forwarderProgram: MOCK_FORWARDER_PROGRAM,
				forwarderState,
				workflowOwner: SIMULATOR_WORKFLOW_OWNER,
				workflowName: encodeWorkflowName(workflowName),
			},
		}),
		...initializeRouteSettingsInstructions,
	])
	return treasury
}

export type QuestionInput = {
	specification: SpecificationArgs
	outcomeCount: number
	// Asked now when it is left out.
	askTime?: bigint
	// Opal's default applies when it is left out.
	deadline?: bigint
} & RouteInput

// Opal's defaults apply to the Panel configuration when it is left out.
export type RouteInput =
	| { route: Route.IndependentPanel; panelConfig?: PanelConfigArgs }
	| { route: Route.ReviewedPanel; panelConfig?: PanelConfigArgs; reviewConfig: ReviewConfigArgs }
	| { route: Route.TrustedAttester; attestConfig: AttestConfigArgs }

// Opal refuses an Ask time in the past, and the cluster's clock moves on while
// a creation is sent, so a Question asked now takes an Ask time this many
// seconds after the clock reads just before sending: a few slots.
const ASK_NOW_MARGIN_SECONDS = 2n

// A slow send can still execute after that Ask time. Each try reads the clock
// again, so a second try only fails if the cluster is that slow twice more.
const ASK_NOW_TRIES = 3

const CLOCK_POLL_MILLISECONDS = 200

// Waiting for the Ask time reads the clock many times, and once the Question
// exists a failed read is retried this many times in a row before giving up.
const CLOCK_READ_TRIES = 3

const getClusterTime = async (solana: Solana) =>
	(await fetchSysvarClock(solana.rpc, { commitment: 'processed' })).unixTimestamp

const waitForClusterTime = async (solana: Solana, time: bigint) => {
	for (let failedReads = 0; ; ) {
		try {
			if ((await getClusterTime(solana)) >= time) {
				return
			}
			failedReads = 0
		} catch (thrownObject) {
			failedReads++
			if (failedReads === CLOCK_READ_TRIES) {
				throw thrownObject
			}
		}
		await Bun.sleep(CLOCK_POLL_MILLISECONDS)
	}
}

/** Returns why Opal would refuse `deadline` for a Question asked at `askTime`, or `undefined` if it wouldn't. */
export const getDeadlineRefusal = (askTime: bigint, deadline: bigint | undefined) => {
	if (deadline === undefined) {
		return undefined
	}
	const deadlineAfterAskTime = deadline - askTime
	if (deadlineAfterAskTime < MIN_DEADLINE_AFTER_ASK_TIME || deadlineAfterAskTime > MAX_DEADLINE_AFTER_ASK_TIME) {
		return `The Deadline must be from ${MIN_DEADLINE_AFTER_ASK_TIME} to ${MAX_DEADLINE_AFTER_ASK_TIME} seconds after the Ask time`
	}
	return undefined
}

// A preflight refusal wraps the program's error, and a refusal on execution is the program's error.
const isAskTimeInPast = (thrownObject: unknown, instruction: Instruction) =>
	[thrownObject, thrownObject instanceof Error ? thrownObject.cause : undefined].some((error) =>
		isOpalError(error, { instructions: [instruction] }, OPAL_ERROR__ASK_TIME_IN_PAST),
	)

/**
 * Creates a Question on the Route in `input`, as an Integrator paying the Fee
 * its Route's account holds from its own USDC account. A Question asked now is
 * returned once its Ask time has come, so Attempts can be requested at once.
 * Its Deadline is checked against the Ask time it is sent with.
 */
export const createQuestion = async (
	solana: Solana,
	integrator: KeyPairSigner,
	treasury: Address,
	input: QuestionInput,
) => {
	const id = BigInt(Date.now())
	const [question] = await findQuestionPda({ creator: integrator.address, id })
	const payerTokenAccount = await createUsdcAccount(solana, integrator, integrator.address)
	const routeSettings = await findRouteSettingsPda(input.route)
	const getInstruction = (askTime: bigint) => {
		const creation = {
			creator: integrator,
			payer: integrator,
			routeSettings,
			feeMint: DEVNET_USDC,
			payerTokenAccount,
			treasury,
			tokenProgram: TOKEN_PROGRAM_ADDRESS,
			id,
			questionConfig: {
				specification: input.specification,
				outcomeCount: input.outcomeCount,
				askTime,
				deadline: input.deadline ?? null,
			},
		}
		switch (input.route) {
			case Route.IndependentPanel:
				return getCreateIndependentPanelQuestionInstructionAsync({
					...creation,
					panelConfig: input.panelConfig ?? null,
				})
			case Route.ReviewedPanel:
				return getCreateReviewedPanelQuestionInstructionAsync({
					...creation,
					panelConfig: input.panelConfig ?? null,
					reviewConfig: input.reviewConfig,
				})
			case Route.TrustedAttester:
				return getCreateTrustedAttesterQuestionInstructionAsync({ ...creation, attestConfig: input.attestConfig })
		}
	}
	if (input.askTime !== undefined) {
		await solana.sendTransaction(integrator, [await getInstruction(input.askTime)])
		return question
	}
	for (let tries = 1; ; tries++) {
		const askTime = (await getClusterTime(solana)) + ASK_NOW_MARGIN_SECONDS
		const deadlineRefusal = getDeadlineRefusal(askTime, input.deadline)
		if (deadlineRefusal !== undefined) {
			throw new Error(deadlineRefusal)
		}
		const instruction = await getInstruction(askTime)
		try {
			await solana.sendTransaction(integrator, [instruction])
		} catch (thrownObject) {
			if (tries < ASK_NOW_TRIES && isAskTimeInPast(thrownObject, instruction)) {
				continue
			}
			throw thrownObject
		}
		try {
			await waitForClusterTime(solana, askTime)
		} catch (thrownObject) {
			throw new Error(
				`Created Question ${question}, but couldn't wait for its Ask time: ${ensureError(thrownObject).message}`,
			)
		}
		return question
	}
}

/** Requests an Attempt for each Question, in one transaction. */
export const requestAttempts = (solana: Solana, requester: KeyPairSigner, questions: Array<Address>) =>
	solana.sendTransaction(
		requester,
		questions.map((question) => getRequestAttemptInstruction({ question })),
	)

/** Posts the Attester's Answer for a Question on the Trusted attester: an Outcome, or Void. */
export const attest = (solana: Solana, attester: KeyPairSigner, question: Address, answer: AnswerArgs) =>
	solana.sendTransaction(attester, [getAttestInstruction({ attester, question, answer })])
