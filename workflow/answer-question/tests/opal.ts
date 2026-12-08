// Acts as Opal's Admin and as an Integrator on the Surfpool validator, through
// the Solana Kit client generated from Opal's IDL.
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
	getAddressEncoder,
	getProgramDerivedAddress,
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
import {
	findQuestionPda,
	getCreateQuestionInstructionAsync,
	getInitializeConfigInstructionAsync,
	getRequestAttemptInstruction,
	OPAL_PROGRAM_ADDRESS,
	type SpecificationArgs,
} from './opal-client'
import devnetConfig from '../config.devnet.json'

const DEVNET_USDC = address('4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU')

const MOCK_FORWARDER_PROGRAM = address('7kuEAA3mSC1Tz8gQjnvH7bKFda9xSPRRin9SZbH49cNK')

const BPF_LOADER_UPGRADEABLE = address('BPFLoaderUpgradeab1e11111111111111111111111')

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
 * Initializes Opal's Config with a Fee of zero, trusting the mock forwarder
 * and the simulator's reports for the named workflow.
 */
export const initializeConfig = async (
	solana: Solana,
	upgradeAuthority: KeyPairSigner,
	workflowName: string,
) => {
	const [programData] = await getProgramDerivedAddress({
		programAddress: BPF_LOADER_UPGRADEABLE,
		seeds: [getAddressEncoder().encode(OPAL_PROGRAM_ADDRESS)],
	})
	const treasury = await createUsdcAccount(solana, upgradeAuthority, (await generateKeyPairSigner()).address)
	await solana.sendTransaction(upgradeAuthority, [
		await getInitializeConfigInstructionAsync({
			upgradeAuthority,
			programData,
			treasury,
			settings: {
				admin: upgradeAuthority.address,
				feeMint: DEVNET_USDC,
				feeAmount: 0n,
				treasury,
				forwarderProgram: MOCK_FORWARDER_PROGRAM,
				forwarderState: address(devnetConfig.forwarderState),
				workflowOwner: SIMULATOR_WORKFLOW_OWNER,
				workflowName: encodeWorkflowName(workflowName),
			},
		}),
	])
	return treasury
}

export type QuestionInput = {
	specification: SpecificationArgs
	outcomeCount: number
	askTime: bigint
	minimumConfidence: number
	// Defaults to 7 days after the Ask time.
	deadline?: bigint
	reviewer?: Address
}

// Any Review window from 1 second to 10 days is valid.
const REVIEW_WINDOW = 86_400n

/** Creates a Question, as an Integrator paying its own zero Fee. */
export const createQuestion = async (
	solana: Solana,
	integrator: KeyPairSigner,
	treasury: Address,
	input: QuestionInput,
) => {
	const id = BigInt(Date.now())
	const [question] = await findQuestionPda({ creator: integrator.address, id })
	await solana.sendTransaction(integrator, [
		await getCreateQuestionInstructionAsync({
			creator: integrator,
			payer: integrator,
			feeMint: DEVNET_USDC,
			payerTokenAccount: await createUsdcAccount(solana, integrator, integrator.address),
			treasury,
			tokenProgram: TOKEN_PROGRAM_ADDRESS,
			id,
			specification: input.specification,
			outcomeCount: input.outcomeCount,
			askTime: input.askTime,
			deadline: input.deadline ?? null,
			attemptInterval: null,
			minimumConfidence: input.minimumConfidence,
			reviewer: input.reviewer ?? null,
			reviewerCanOverrule: false,
			reviewWindow: input.reviewer ? REVIEW_WINDOW : 0n,
		}),
	])
	return question
}

export const requestAttempt = (solana: Solana, requester: KeyPairSigner, question: Address) =>
	solana.sendTransaction(requester, [getRequestAttemptInstruction({ question })])
