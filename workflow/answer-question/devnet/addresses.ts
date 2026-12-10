// Derives every address that depends on Opal's program ID, and names the
// mock forwarder program that one of them is derived under. The workflow can't
// derive them itself, since `@solana/addresses` derives PDAs with
// `crypto.subtle`, which CRE's QuickJS runtime lacks, so its config holds the
// ones it needs and the devnet tools check them against these.
import { type Address, address, getAddressEncoder, getProgramDerivedAddress } from '@solana/kit'
import { FORWARDER_AUTHORITY_SEED, findConfigPda, OPAL_PROGRAM_ADDRESS } from '../opal-client'

// Every target in workflow.yaml delivers reports through Chainlink's mock
// forwarder, and `initialize-config` has Opal's Config trust it.
export const MOCK_FORWARDER_PROGRAM = address('7kuEAA3mSC1Tz8gQjnvH7bKFda9xSPRRin9SZbH49cNK')

const BPF_LOADER_UPGRADEABLE = address('BPFLoaderUpgradeab1e11111111111111111111111')

/** The account holding Opal's deployed program, which names its upgrade authority. */
export const findProgramDataPda = async () => {
	const [programData] = await getProgramDerivedAddress({
		programAddress: BPF_LOADER_UPGRADEABLE,
		seeds: [getAddressEncoder().encode(OPAL_PROGRAM_ADDRESS)],
	})
	return programData
}

/**
 * The addresses the workflow config names that depend on Opal's program ID:
 * the Config, and the mock forwarder's authority for Opal, which signs every
 * report the forwarder state `forwarderState` delivers to Opal.
 */
export const deriveWorkflowAddresses = async (forwarderState: Address) => {
	const [opalConfig] = await findConfigPda()
	const [forwarderAuthority] = await getProgramDerivedAddress({
		programAddress: MOCK_FORWARDER_PROGRAM,
		seeds: [
			FORWARDER_AUTHORITY_SEED,
			getAddressEncoder().encode(forwarderState),
			getAddressEncoder().encode(OPAL_PROGRAM_ADDRESS),
		],
	})
	return { opalConfig, forwarderAuthority }
}
