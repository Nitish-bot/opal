// The tests' chain: LiteSVM running the Opal and test caller programs that
// `anchor build` compiled, and Chainlink's mock forwarder with its devnet
// state, with Opal's Config and every Route's account initialized through
// Opal's own instructions.
import { CryptoHasher } from 'bun'
import { AccountState, getTokenDecoder, getTokenEncoder, getTokenSize, TOKEN_PROGRAM_ADDRESS } from '@solana-program/token'
import {
	AccountRole,
	type Address,
	address,
	appendTransactionMessageInstructions,
	compileTransaction,
	createNoopSigner,
	createTransactionMessage,
	type Decoder,
	downgradeRoleToNonSigner,
	getAddressDecoder,
	getAddressEncoder,
	getBase64Encoder,
	getProgramDerivedAddress,
	getU32Encoder,
	type Instruction,
	isSome,
	lamports,
	pipe,
	type ReadonlyUint8Array,
	setTransactionMessageFeePayer,
	type Transaction,
	type TransactionSigner,
} from '@solana/kit'
import { FailedTransactionMetadata, LiteSVM, type TransactionMetadata } from 'litesvm'
import {
	type Answer,
	type AnswerArgs,
	type ConfigParamsArgs,
	DEFAULT_ATTEMPT_INTERVAL,
	DEFAULT_MINIMUM_CONFIDENCE,
	findConfigPda,
	FORWARDER_AUTHORITY_SEED,
	getAddPanelMemberInstructionAsync,
	getAnswerDecoder,
	getAnswerEncoder,
	getAnswerPostedEventDecoder,
	getAttemptRequestedEventDecoder,
	getConfigDecoder,
	getCreateQuestionInstructionAsync,
	getFinalizedEventDecoder,
	getInitializeConfigInstructionAsync,
	getInitializeRouteSettingsInstructionAsync,
	getOverruledEventDecoder,
	getQuestionDecoder,
	getReportAcceptedEventDecoder,
	getReportEncoder,
	getRequestAttemptInstruction,
	getSetDefaultPanelMembersInstructionAsync,
	getSetPanelMemberOpenInstructionAsync,
	getVetoedEventDecoder,
	identifyOpalEvent,
	type MemberPickArgs,
	OPAL_PROGRAM_ADDRESS,
	OpalEvent,
	PANEL_MEMBER_NAME_LENGTH,
	type PanelConfig,
	type PanelConfigArgs,
	parseCreateQuestionInstruction,
	RENEWAL_DELAY,
	type ReportArgs,
	type ReviewConfigArgs,
	Route,
	type RouteConfigArgs,
	ROUTE_SEED,
	type SpecificationArgs,
} from '../opal-client'
import testCaller from '../../../anchor/target/idl/opal_test_caller.json'
import forwarderStateFixture from './fixtures/devnet-mock-forwarder-state.json'
import usdcMintFixture from './fixtures/devnet-usdc-mint.json'
import wrappedSolMintFixture from './fixtures/devnet-wrapped-sol-mint.json'

export const ASK_TIME = 1_800_000_000n
const HOUR = 3600n
const DAY = 24n * HOUR
// Opal's default Deadline, a week after the Ask time. The IDL doesn't carry it.
export const DEFAULT_DEADLINE = ASK_TIME + 7n * DAY
export const REVIEW_WINDOW = DAY

export const SPECIFICATION = {
	version: 1,
	title: 'Who wins the 2028 US presidential election?',
	outcomes: [{ name: 'Alice' }, { name: 'Bob' }, { name: 'Carol' }, { name: 'Other', description: 'Any candidate not listed above' }],
	rules: 'The winner is the candidate certified by Congress.',
}
export const OUTCOME_COUNT = SPECIFICATION.outcomes.length

export type RouteKind = RouteConfigArgs['__kind']
export type Step = 'Panel' | 'Review' | 'Attest'

/** The configuration of each Step a Question can have. A Route takes those of its own Steps. */
type StepConfigs = { panel: PanelConfigArgs | null; review: ReviewConfigArgs; attest: { attester: Address } }

/**
 * Every Route, with its Steps and a Fee in USDC minor units: nonzero and
 * different on each Route, so a test can tell which Fee was charged. Keyed by
 * every Route the IDL has, so a new Route fails to typecheck until it is
 * here, and every test that runs over the Routes covers it.
 */
export const ROUTES = {
	IndependentPanel: {
		steps: ['Panel'],
		fee: 1_250_000n,
		getConfig: ({ panel }) => ({ __kind: 'IndependentPanel', panel }),
	},
	ReviewedPanel: {
		steps: ['Panel', 'Review'],
		fee: 2_000_000n,
		getConfig: ({ panel, review }) => ({ __kind: 'ReviewedPanel', panel, review }),
	},
	TrustedAttester: {
		steps: ['Attest'],
		fee: 500_000n,
		getConfig: ({ attest }) => ({ __kind: 'TrustedAttester', attest }),
	},
} satisfies Record<
	RouteKind,
	{ steps: ReadonlyArray<Step>; fee: bigint; getConfig: (configs: StepConfigs) => RouteConfigArgs }
>

export const ROUTE_KINDS = Object.keys(ROUTES) as Array<RouteKind>

export const hasStep = (route: RouteKind, step: Step) => (ROUTES[route].steps as ReadonlyArray<Step>).includes(step)

/** The Routes with `step`, or without it. */
export const getRoutes = (step: Step, withStep = true) => ROUTE_KINDS.filter((route) => hasStep(route, step) === withStep)

export const REVIEWED_PANEL_ROUTES = getRoutes('Review').filter((route) => hasStep(route, 'Panel'))

/** Panel members registered in the test chain: slots 0..4 open, slot 5 closed. */
export const PANEL_MEMBERS = [
	'parallel-decisions',
	'exa-decisions',
	'member-2',
	'member-3',
	'member-4',
	'closed-member',
] as const

export const DEFAULT_PANEL_CONFIG: PanelConfig = {
	attemptInterval: DEFAULT_ATTEMPT_INTERVAL,
	minimumConfidence: DEFAULT_MINIMUM_CONFIDENCE,
	members: 0b1,
	threshold: 1,
}

/** Encodes a Panel member name as a zero-padded 32-byte array. */
export const encodePanelMemberName = (name: string): Uint8Array => {
	const encoded = new TextEncoder().encode(name)
	if (encoded.length > PANEL_MEMBER_NAME_LENGTH) {
		throw new Error(`Panel member name "${name}" exceeds ${PANEL_MEMBER_NAME_LENGTH} bytes`)
	}
	const bytes = new Uint8Array(PANEL_MEMBER_NAME_LENGTH)
	bytes.set(encoded)
	return bytes
}

export const outcomePick = (index: number, confidence = 9_000): MemberPickArgs => ({
	__kind: 'Outcome',
	index,
	confidence,
})
export const UNKNOWN_PICK: MemberPickArgs = { __kind: 'Unknown' }
export const FAILED_PICK: MemberPickArgs = { __kind: 'Failed' }

/** Every optional creation field set, which makes the creation instruction largest. */
export const LARGEST = {
	panel: { attemptInterval: HOUR, minimumConfidence: 9_000, members: 0b11111, threshold: 5 },
	deadline: ASK_TIME + DAY,
}

const MOCK_FORWARDER_PROGRAM = address('7kuEAA3mSC1Tz8gQjnvH7bKFda9xSPRRin9SZbH49cNK')
export const FORWARDER_STATE = address(forwarderStateFixture.pubkey)
export const USDC = address(usdcMintFixture.pubkey)
export const WRAPPED_SOL = address(wrappedSolMintFixture.pubkey)
export const TOKEN_EXTENSIONS_PROGRAM = address('TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb')
// Stands in for an Integrator's program; see anchor/programs/opal-test-caller.
const TEST_CALLER_PROGRAM = address(testCaller.address)
const BPF_LOADER_UPGRADEABLE = address('BPFLoaderUpgradeab1e11111111111111111111111')
const SYSTEM_PROGRAM = address('11111111111111111111111111111111')
// The test caller's own error.
export const TEST_CALLER_ERROR__ANSWER_NOT_FINAL = testCaller.errors.find(({ name }) => name === 'AnswerNotFinal')!.code

const testCallerDiscriminator = (instruction: string) =>
	new Uint8Array(testCaller.instructions.find(({ name }) => name === instruction)!.discriminator)

const DEPLOY = new URL('../../../anchor/target/deploy/', import.meta.url).pathname
const FIXTURES = new URL('fixtures/', import.meta.url).pathname

const addressEncoder = getAddressEncoder()
const addressDecoder = getAddressDecoder()

const randomBytes = (length: number) => crypto.getRandomValues(new Uint8Array(length))
const randomAddress = () => addressDecoder.decode(randomBytes(32))
const sha256 = (bytes: Uint8Array | string) => new CryptoHasher('sha256').update(bytes).digest()
export const concatBytes = (...parts: Array<ReadonlyUint8Array>) => new Uint8Array(parts.flatMap((part) => [...part]))
/** Bytes as Borsh encodes a `Vec<u8>`: a u32 length, then the bytes. */
const encodeVector = (bytes: ReadonlyUint8Array) => concatBytes(getU32Encoder().encode(bytes.length), bytes)
const getAnchorDiscriminator = (instruction: string) => sha256(`global:${instruction}`).subarray(0, 8)

/** The workflow owner and name the Config trusts. CRE encodes a name as the first 10 hex characters of its SHA-256. */
export const WORKFLOW = {
	owner: new Uint8Array(20).fill(0xaa),
	name: new TextEncoder().encode(new CryptoHasher('sha256').update('answer-question').digest('hex').slice(0, 10)),
}

const specificationFiles = new Map<string, Uint8Array>()

/** Stands in for storing a Specification file on Arweave, and returns what a Question records about it. */
export const storeSpecification = (file: Uint8Array): SpecificationArgs => {
	const arweaveTransactionId = randomBytes(32)
	specificationFiles.set(Buffer.from(arweaveTransactionId).toString('base64url'), file)
	return { arweaveTransactionId, length: file.length, sha256: sha256(file) }
}

/** A file stored with `storeSpecification`, by its Arweave transaction ID in base64url. */
export const getStoredFile = (transactionId: string) => specificationFiles.get(transactionId)

export const encodeSpecification = (specification: unknown) => new TextEncoder().encode(JSON.stringify(specification))

const STORED_SPECIFICATION = storeSpecification(encodeSpecification(SPECIFICATION))

const [CONFIG] = await findConfigPda()
const [PROGRAM_DATA] = await getProgramDerivedAddress({
	programAddress: BPF_LOADER_UPGRADEABLE,
	seeds: [addressEncoder.encode(OPAL_PROGRAM_ADDRESS)],
})
const findRouteAccount = async (route: RouteKind) =>
	(await getProgramDerivedAddress({ programAddress: OPAL_PROGRAM_ADDRESS, seeds: [ROUTE_SEED, new Uint8Array([Route[route]])] }))[0]
export const ROUTE_ACCOUNTS = Object.fromEntries(
	await Promise.all(ROUTE_KINDS.map(async (route) => [route, await findRouteAccount(route)])),
) as Record<RouteKind, Address>
const findTestCallerPda = async (seed: string) =>
	(await getProgramDerivedAddress({ programAddress: TEST_CALLER_PROGRAM, seeds: [seed] }))[0]
export const TEST_CALLER_CREATOR = await findTestCallerPda('creator')
export const TEST_CALLER_ATTESTER = await findTestCallerPda('attester')

/** The mock forwarder's authority for Opal under a forwarder state, which signs every report it delivers. */
export const getForwarderAuthority = async (forwarderState: Address) =>
	(
		await getProgramDerivedAddress({
			programAddress: MOCK_FORWARDER_PROGRAM,
			seeds: [FORWARDER_AUTHORITY_SEED, addressEncoder.encode(forwarderState), addressEncoder.encode(OPAL_PROGRAM_ADDRESS)],
		})
	)[0]

// The forwarder keeps 45 bytes of metadata for itself, of which bytes 1 to 33
// are the workflow execution ID that names the transmission.
const FORWARDER_METADATA_LENGTH = 45
// The report ID, after the workflow CID, name and owner in the 64 bytes of
// metadata the forwarder passes Opal.
const REPORT_ID = new Uint8Array([0, 1])
const REPORT_CONTEXT_LENGTH = 96

/**
 * The mock forwarder's `report` instruction, laid out as in
 * https://github.com/smartcontractkit/chainlink-solana/tree/develop/contracts/programs/mock-forwarder.
 * `receiverReport` is what Opal's `on_report` gets after the metadata: the
 * hash of the receiver's accounts, then the payload's length and the payload.
 */
export const getForwarderReportInstruction = ({
	transmitter,
	receiverAccounts: [forwarderState, forwarderAuthority, ...opalAccounts],
	workflow = WORKFLOW,
	receiverReport,
}: {
	transmitter: Address
	receiverAccounts: Array<{ address: Address; role: AccountRole }>
	workflow?: typeof WORKFLOW
	receiverReport: ReadonlyUint8Array
}): Instruction => {
	const forwarderMetadata = new Uint8Array(FORWARDER_METADATA_LENGTH)
	forwarderMetadata.set(randomBytes(32), 1)
	const workflowCid = randomBytes(32)
	// No signatures, which the mock forwarder doesn't check.
	const signatureCount = new Uint8Array([0])
	const data = concatBytes(
		signatureCount,
		forwarderMetadata,
		workflowCid,
		workflow.name,
		workflow.owner,
		REPORT_ID,
		receiverReport,
		new Uint8Array(REPORT_CONTEXT_LENGTH),
	)
	return {
		programAddress: MOCK_FORWARDER_PROGRAM,
		accounts: [
			{ address: forwarderState.address, role: AccountRole.READONLY },
			{ address: transmitter, role: AccountRole.WRITABLE_SIGNER },
			{ address: forwarderAuthority.address, role: AccountRole.READONLY },
			{ address: OPAL_PROGRAM_ADDRESS, role: AccountRole.READONLY },
			{ address: SYSTEM_PROGRAM, role: AccountRole.READONLY },
			...opalAccounts,
		],
		data: concatBytes(getAnchorDiscriminator('report'), encodeVector(data)),
	}
}

/**
 * The test caller's instruction forwarding Opal's creation instruction, whose
 * creator is the test caller's PDA, which signs the CPI.
 */
export const forwardThroughTestCaller = ({ accounts, data }: Instruction): Instruction => ({
	programAddress: TEST_CALLER_PROGRAM,
	accounts: [
		...(accounts ?? []).map(({ address, role }) => ({
			address,
			role: address === TEST_CALLER_CREATOR ? downgradeRoleToNonSigner(role) : role,
		})),
		{ address: OPAL_PROGRAM_ADDRESS, role: AccountRole.READONLY },
	],
	data: concatBytes(testCallerDiscriminator('create_question'), encodeVector(data ?? new Uint8Array())),
})

/** The test caller's instruction posting an Answer, with its PDA signing as the Attester. */
export const attestThroughTestCaller = (question: Address, answer: AnswerArgs): Instruction => ({
	programAddress: TEST_CALLER_PROGRAM,
	accounts: [
		{ address: TEST_CALLER_ATTESTER, role: AccountRole.READONLY },
		{ address: question, role: AccountRole.WRITABLE },
		{ address: OPAL_PROGRAM_ADDRESS, role: AccountRole.READONLY },
	],
	data: concatBytes(testCallerDiscriminator('attest'), getAnswerEncoder().encode(answer)),
})

const EVENT_DECODERS = {
	AnswerPosted: getAnswerPostedEventDecoder(),
	AttemptRequested: getAttemptRequestedEventDecoder(),
	Finalized: getFinalizedEventDecoder(),
	Overruled: getOverruledEventDecoder(),
	ReportAccepted: getReportAcceptedEventDecoder(),
	Vetoed: getVetoedEventDecoder(),
} satisfies Record<keyof typeof OpalEvent, Decoder<object>>

const PROGRAM_DATA_LOG = 'Program data: '
// The runtime's logs of a program starting, which its logs follow, and ending.
const PROGRAM_START_OR_END_LOG = /^Program ([1-9A-HJ-NP-Za-km-z]{32,44}) (invoke \[\d+\]|success|failed)/

/**
 * The data of each event Opal emitted in a transaction. The mock forwarder
 * logs data of its own, so only data logged while Opal runs counts.
 */
export const getEventData = (transaction: TransactionMetadata) => {
	const runningPrograms: Array<string> = []
	const events: Array<ReadonlyUint8Array> = []
	for (const log of transaction.logs()) {
		const [, program, startOrEnd] = log.match(PROGRAM_START_OR_END_LOG) ?? []
		if (startOrEnd?.startsWith('invoke')) {
			runningPrograms.push(program)
		} else if (startOrEnd) {
			runningPrograms.pop()
		} else if (log.startsWith(PROGRAM_DATA_LOG) && runningPrograms.at(-1) === OPAL_PROGRAM_ADDRESS) {
			events.push(getBase64Encoder().encode(log.slice(PROGRAM_DATA_LOG.length)))
		}
	}
	return events
}

/** The events Opal emitted in a transaction, each with its name. */
export const getEvents = (transaction: TransactionMetadata): Array<{ name: string; [field: string]: unknown }> =>
	getEventData(transaction).map((data) => {
		const name = OpalEvent[identifyOpalEvent(data)] as keyof typeof OpalEvent
		return { name, ...EVENT_DECODERS[name].decode(data) }
	})

type TransactionResult = TransactionMetadata | FailedTransactionMetadata

const describeFailure = (result: FailedTransactionMetadata) => `${result.toString()}\n${result.meta().prettyLogs()}`

/** The program error code a transaction failed with. */
const getErrorCode = (result: TransactionResult) => {
	if (!(result instanceof FailedTransactionMetadata)) {
		throw new Error('The transaction succeeded')
	}
	const error = result.err()
	const instructionError = typeof error === 'object' && 'err' in error ? error.err() : undefined
	if (typeof instructionError !== 'object' || !('code' in instructionError)) {
		throw new Error(`The transaction failed without a program error: ${describeFailure(result)}`)
	}
	return instructionError.code
}

/** A signer that pays for Questions from its own USDC account. */
type Payer = { signer: TransactionSigner; tokenAccount: Address }

export type QuestionOptions = {
	route: RouteKind
	creator?: TransactionSigner
	payer?: Payer
	id?: bigint
	specification?: SpecificationArgs
	outcomeCount?: number
	askTime?: bigint
	deadline?: bigint | null
	panel?: PanelConfigArgs | null
	review?: Partial<ReviewConfigArgs>
	attester?: Address
}

/**
 * Starts a chain with Opal's Config and every Route's account, whose Admin is
 * the upgrade authority, and whose clock reads the Ask time.
 */
export const createChain = async ({ config = true, routeAccounts = true, panelMembers = true } = {}) => {
	// The workflow's report write must return synchronously, and Solana Kit
	// signs asynchronously, so LiteSVM doesn't check signatures: each signer is
	// a random address, and each transaction carries random bytes for its
	// signatures. Opal's signer checks still apply, as a transaction's message
	// marks its signers.
	const svm = new LiteSVM().withSigverify(false)
	svm.addProgramFromFile(OPAL_PROGRAM_ADDRESS, `${DEPLOY}opal.so`)
	svm.addProgramFromFile(TEST_CALLER_PROGRAM, `${DEPLOY}opal_test_caller.so`)
	svm.addProgramFromFile(MOCK_FORWARDER_PROGRAM, `${FIXTURES}mock-forwarder.so`)
	// Accounts saved with `solana account <address> --output json`.
	for (const { pubkey, account } of [forwarderStateFixture, usdcMintFixture, wrappedSolMintFixture]) {
		const data = getBase64Encoder().encode(account.data[0])
		svm.setAccount({
			address: address(pubkey),
			data,
			executable: account.executable,
			lamports: lamports(BigInt(account.lamports)),
			programAddress: address(account.owner),
			space: BigInt(data.length),
		})
	}

	const setTime = (unixTimestamp: bigint) => {
		const clock = svm.getClock()
		clock.unixTimestamp = unixTimestamp
		svm.setClock(clock)
	}
	const now = () => svm.getClock().unixTimestamp
	setTime(ASK_TIME)

	const createSigner = () => {
		const signer = createNoopSigner(randomAddress())
		svm.airdrop(signer.address, lamports(10_000_000_000n))
		return signer
	}
	const anyone = createSigner()

	const buildTransaction = (instructions: ReadonlyArray<Instruction>, feePayer = anyone.address): Transaction => {
		const transaction = compileTransaction(
			pipe(
				createTransactionMessage({ version: 'legacy' }),
				(message) => setTransactionMessageFeePayer(feePayer, message),
				(message) => svm.setTransactionMessageLifetimeUsingLatestBlockhash(message),
				(message) => appendTransactionMessageInstructions(instructions, message),
			),
		)
		const signatures = Object.fromEntries(Object.keys(transaction.signatures).map((signer) => [signer, randomBytes(64)]))
		return { ...transaction, signatures: signatures as Transaction['signatures'] }
	}
	const trySend = (instructions: ReadonlyArray<Instruction>, feePayer?: Address) =>
		svm.sendTransaction(buildTransaction(instructions, feePayer))
	const send = (instructions: ReadonlyArray<Instruction>, feePayer?: Address) => {
		const result = trySend(instructions, feePayer)
		if (result instanceof FailedTransactionMetadata) {
			throw new Error(describeFailure(result))
		}
		return result
	}
	/** The program error code Opal, or the program it calls, refused the instructions with. */
	const getRefusal = (instructions: ReadonlyArray<Instruction>, feePayer?: Address) =>
		getErrorCode(trySend(instructions, feePayer))

	// Token accounts are the Token Program's, so tests write them directly,
	// which also gives a payer devnet USDC, whose mint authority is Circle's.
	const tokenAccountSpace = BigInt(getTokenSize())
	const createTokenAccount = (owner: Address, amount = 0n, mint = USDC, programAddress: Address = TOKEN_PROGRAM_ADDRESS) => {
		const tokenAccount = randomAddress()
		svm.setAccount({
			address: tokenAccount,
			data: getTokenEncoder().encode({
				mint,
				owner,
				amount,
				delegate: null,
				state: AccountState.Initialized,
				isNative: null,
				delegatedAmount: 0,
				closeAuthority: null,
			}),
			executable: false,
			lamports: lamports(svm.minimumBalanceForRentExemption(tokenAccountSpace)),
			programAddress,
			space: tokenAccountSpace,
		})
		return tokenAccount
	}
	const getTokenBalance = (tokenAccount: Address) => {
		const account = svm.getAccount(tokenAccount)
		if (!account.exists) {
			throw new Error(`Token account ${tokenAccount} doesn't exist`)
		}
		return getTokenDecoder().decode(account.data).amount
	}
	const createPayer = (amount: bigint): Payer => {
		const signer = createSigner()
		return { signer, tokenAccount: createTokenAccount(signer.address, amount) }
	}

	// LiteSVM deploys Opal with no upgrade authority, so the Admin becomes it.
	// ProgramData is a 4-byte tag, an 8-byte slot, then an Option<Address>.
	const admin = createSigner()
	const programData = svm.getAccount(PROGRAM_DATA)
	if (!programData.exists) {
		throw new Error('LiteSVM made no ProgramData account for Opal')
	}
	const patchedProgramData = new Uint8Array(programData.data)
	patchedProgramData[12] = 1
	patchedProgramData.set(addressEncoder.encode(admin.address), 13)
	svm.setAccount({ ...programData, data: patchedProgramData })

	const treasury = createTokenAccount(randomAddress())
	const configParams: ConfigParamsArgs = {
		admin: admin.address,
		feeMint: USDC,
		treasury,
		forwarderProgram: MOCK_FORWARDER_PROGRAM,
		forwarderState: FORWARDER_STATE,
		workflowOwner: WORKFLOW.owner,
		workflowName: WORKFLOW.name,
	}
	const getInitializeConfigInstruction = (upgradeAuthority: TransactionSigner, params = configParams) =>
		getInitializeConfigInstructionAsync({ upgradeAuthority, programData: PROGRAM_DATA, treasury: params.treasury, params })
	const getInitializeRouteAccountInstruction = (route: RouteKind, signer = admin) =>
		getInitializeRouteSettingsInstructionAsync({
			admin: signer,
			routeSettings: ROUTE_ACCOUNTS[route],
			route: Route[route],
			params: { fee: ROUTES[route].fee },
		})
	if (config) {
		send([await getInitializeConfigInstruction(admin)], admin.address)
		if (panelMembers) {
			const instructions = await Promise.all([
				...PANEL_MEMBERS.map((name) =>
					getAddPanelMemberInstructionAsync({ admin, name: encodePanelMemberName(name) }),
				),
				getSetPanelMemberOpenInstructionAsync({ admin, slot: PANEL_MEMBERS.length - 1, open: false }),
				getSetDefaultPanelMembersInstructionAsync({ admin, defaultPanelMembers: 0b1 }),
			])
			send(instructions, admin.address)
		}
	}
	if (routeAccounts) {
		send(await Promise.all(ROUTE_KINDS.map((route) => getInitializeRouteAccountInstruction(route))), admin.address)
	}

	// The Integrator creates and pays for Questions unless a test says otherwise.
	const integrator = createPayer(1_000_000_000_000n)
	const reviewer = createSigner()
	const attester = createSigner()
	let nextId = 1n

	const getCreateQuestionInstruction = ({
		route,
		creator = integrator.signer,
		payer = integrator,
		id = nextId++,
		specification = STORED_SPECIFICATION,
		outcomeCount = OUTCOME_COUNT,
		askTime = ASK_TIME,
		deadline = null,
		panel = null,
		review,
		attester: attesterAddress = attester.address,
	}: QuestionOptions) =>
		getCreateQuestionInstructionAsync({
			creator,
			payer: payer.signer,
			routeSettings: ROUTE_ACCOUNTS[route],
			feeMint: USDC,
			payerTokenAccount: payer.tokenAccount,
			treasury,
			id,
			specification,
			outcomeCount,
			askTime,
			deadline,
			route: ROUTES[route].getConfig({
				panel,
				review: { reviewer: reviewer.address, reviewerCanOverrule: true, reviewWindow: REVIEW_WINDOW, ...review },
				attest: { attester: attesterAddress },
			}),
		})

	/** Creates a Question and returns its address. */
	const ask = async (options: QuestionOptions) => {
		const instruction = await getCreateQuestionInstruction(options)
		send([instruction], (options.payer ?? integrator).signer.address)
		return parseCreateQuestionInstruction(instruction).accounts.question.address
	}

	const readConfig = () => {
		const account = svm.getAccount(CONFIG)
		if (!account.exists) {
			throw new Error("Config doesn't exist")
		}
		return getConfigDecoder().decode(account.data)
	}

	const readQuestion = (question: Address) => {
		const account = svm.getAccount(question)
		if (!account.exists) {
			throw new Error(`Question ${question} doesn't exist`)
		}
		return getQuestionDecoder().decode(account.data)
	}

	/** The Attempts of a Question on a Route with a Panel Step. */
	const getAttempts = (question: Address) => {
		const { attempts } = readQuestion(question)
		if (!isSome(attempts)) {
			throw new Error(`Question ${question} has no Attempts`)
		}
		return attempts.value
	}

	const requestAttempt = (question: Address) => send([getRequestAttemptInstruction({ question })])

	/** Makes `count` Attempt requests, each renewing the one before as soon as it can be renewed. */
	const makeAttemptRequests = (question: Address, count: number) => {
		for (let request = 0; request < count; request++) {
			if (request > 0) {
				setTime(now() + RENEWAL_DELAY)
			}
			requestAttempt(question)
		}
	}

	/**
	 * The mock forwarder's instruction delivering `report`, a Report or any
	 * payload, from `workflow` through `forwarderState`, as a run sends it.
	 */
	const getReportInstruction = async (
		question: Address,
		report: ReportArgs | ReadonlyUint8Array,
		{ workflow = WORKFLOW, forwarderState = FORWARDER_STATE } = {},
	) => {
		const receiverAccounts = [
			{ address: forwarderState, role: AccountRole.READONLY },
			{ address: await getForwarderAuthority(forwarderState), role: AccountRole.READONLY },
			{ address: question, role: AccountRole.WRITABLE },
			{ address: CONFIG, role: AccountRole.READONLY },
		]
		const payload = 'requestNumber' in report ? getReportEncoder().encode(report) : report
		const accountHash = sha256(concatBytes(...receiverAccounts.map(({ address }) => addressEncoder.encode(address))))
		return getForwarderReportInstruction({
			transmitter: anyone.address,
			receiverAccounts,
			workflow,
			receiverReport: concatBytes(accountHash, encodeVector(payload)),
		})
	}

	/** Reports through the mock forwarder, which succeeds whether Opal accepts or ignores the report. */
	const sendReport = async (question: Address, report: ReportArgs) => send([await getReportInstruction(question, report)])

	/** Requests an Attempt and reports `picks` now, which counts the Attempt unless uncounted. */
	const countAttempt = async (question: Address, picks: Array<MemberPickArgs>) => {
		requestAttempt(question)
		const { requestNumber } = getAttempts(question)
		return sendReport(question, { __kind: 'AttemptResult', requestNumber, picks })
	}

	/** Requests an Attempt and reports `SpecificationRejected` now, which counts an Attempt with no Answer. */
	const countNoAnswer = async (question: Address) => {
		requestAttempt(question)
		const { requestNumber } = getAttempts(question)
		return sendReport(question, { __kind: 'SpecificationRejected', requestNumber })
	}

	/** Settles through the test caller: the final Answer, or the error code it refused with. */
	const settle = (question: Address): Answer | number => {
		const result = trySend([
			{
				programAddress: TEST_CALLER_PROGRAM,
				accounts: [{ address: question, role: AccountRole.READONLY }],
				data: testCallerDiscriminator('settle'),
			},
		])
		return result instanceof FailedTransactionMetadata
			? getErrorCode(result)
			: getAnswerDecoder().decode(result.returnData().data())
	}

	return {
		svm,
		admin,
		anyone,
		integrator,
		reviewer,
		attester,
		treasury,
		configParams,
		setTime,
		now,
		createSigner,
		createPayer,
		createTokenAccount,
		getTokenBalance,
		buildTransaction,
		trySend,
		send,
		getRefusal,
		getInitializeConfigInstruction,
		getInitializeRouteAccountInstruction,
		getCreateQuestionInstruction,
		ask,
		readConfig,
		readQuestion,
		getAttempts,
		requestAttempt,
		makeAttemptRequests,
		getReportInstruction,
		sendReport,
		countAttempt,
		countNoAnswer,
		settle,
	}
}

export type Chain = Awaited<ReturnType<typeof createChain>>
