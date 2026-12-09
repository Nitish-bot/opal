//! Sends reports to Opal through Chainlink's mock forwarder, laid out as in
//! https://github.com/smartcontractkit/chainlink-solana/tree/develop/contracts/programs/mock-forwarder

use {
    super::{
        get_config_address, TestEnv, DEVNET_USDC, MOCK_FORWARDER_PROGRAM, MOCK_FORWARDER_STATE,
    },
    anchor_lang::{
        prelude::{borsh, AccountMeta, Pubkey},
        solana_program::{instruction::Instruction, system_program},
        AnchorSerialize,
    },
    opal::{ConfigParams, WORKFLOW_NAME_LENGTH, WORKFLOW_OWNER_LENGTH},
    solana_keypair::Keypair,
    solana_sha256_hasher::hash,
    solana_signer::Signer,
};

/// CRE's simulator always reports this workflow owner.
pub const WORKFLOW_OWNER: [u8; WORKFLOW_OWNER_LENGTH] = [0xaa; 20];

/// A workflow name as CRE encodes it: the first 10 hex characters of the
/// SHA-256 of the name, as ASCII.
pub const WORKFLOW_NAME: [u8; WORKFLOW_NAME_LENGTH] = *b"5e7a1c9d0b";

/// The metadata the forwarder keeps for itself before the 64 bytes it passes
/// on: a version byte, the workflow execution ID and 12 more bytes.
const FORWARDER_METADATA_LENGTH: usize = 45;

/// Signatures (none: the mock forwarder doesn't check them) are counted in one
/// leading byte, and the raw report is followed by a 96-byte report context.
const REPORT_CONTEXT_LENGTH: usize = 96;

/// The workflow a report claims to come from.
pub struct Workflow {
    pub owner: [u8; WORKFLOW_OWNER_LENGTH],
    pub name: [u8; WORKFLOW_NAME_LENGTH],
}

pub const CONFIGURED_WORKFLOW: Workflow = Workflow {
    owner: WORKFLOW_OWNER,
    name: WORKFLOW_NAME,
};

#[derive(AnchorSerialize)]
struct ForwarderReport {
    account_hash: [u8; 32],
    payload: Vec<u8>,
}

/// Config params that trust the mock forwarder and the configured workflow,
/// with devnet USDC as the Fee mint and a Fee of zero.
pub fn create_mock_forwarder_config_params(env: &mut TestEnv) -> ConfigParams {
    ConfigParams {
        admin: Pubkey::new_unique(),
        fee_mint: DEVNET_USDC,
        independent_panel_fee: 0,
        reviewed_panel_fee: 0,
        trusted_attester_fee: 0,
        treasury: env.create_token_account(&DEVNET_USDC, &Pubkey::new_unique()),
        forwarder_program: MOCK_FORWARDER_PROGRAM,
        forwarder_state: MOCK_FORWARDER_STATE,
        workflow_owner: CONFIGURED_WORKFLOW.owner,
        workflow_name: CONFIGURED_WORKFLOW.name,
    }
}

/// The forwarder's authority for Opal, which signs every report it delivers.
pub fn get_forwarder_authority(forwarder_state: &Pubkey) -> Pubkey {
    Pubkey::find_program_address(
        &[
            opal::FORWARDER_AUTHORITY_SEED,
            forwarder_state.as_ref(),
            opal::ID.as_ref(),
        ],
        &MOCK_FORWARDER_PROGRAM,
    )
    .0
}

fn get_instruction_discriminator(name: &str) -> [u8; 8] {
    hash(format!("global:{name}").as_bytes()).to_bytes()[..8]
        .try_into()
        .unwrap()
}

/// Creates another forwarder state account through the mock forwarder, as
/// anyone can.
pub fn create_forwarder_state(env: &mut TestEnv) -> Pubkey {
    let payer = env.create_funded_keypair();
    let state = Keypair::new();
    let instruction = Instruction::new_with_bytes(
        MOCK_FORWARDER_PROGRAM,
        &get_instruction_discriminator("initialize"),
        vec![
            AccountMeta::new(state.pubkey(), true),
            AccountMeta::new(payer.pubkey(), true),
            AccountMeta::new_readonly(system_program::ID, false),
        ],
    );
    env.send_transaction(&[instruction], &[&payer, &state])
        .unwrap();
    state.pubkey()
}

/// Builds the 64 bytes of metadata the forwarder passes to Opal: workflow CID,
/// workflow name, workflow owner, report ID.
pub fn build_report_metadata(workflow: &Workflow) -> Vec<u8> {
    let workflow_cid = [3; 32];
    let report_id = [0, 1];
    [
        workflow_cid.as_slice(),
        &workflow.name,
        &workflow.owner,
        &report_id,
    ]
    .concat()
}

/// Builds the payload Opal reads: the request number, then the Answer byte.
pub fn build_report_payload(request_number: u32, answer: u8) -> Vec<u8> {
    [request_number.to_le_bytes().as_slice(), &[answer]].concat()
}

/// Builds the mock forwarder's `report` instruction, which calls Opal's
/// `on_report` with the forwarder state, its authority for Opal, the Question
/// and the Config.
pub fn build_forwarder_report_instruction(
    transmitter: &Pubkey,
    forwarder_state: &Pubkey,
    question: &Pubkey,
    workflow: &Workflow,
    payload: Vec<u8>,
) -> Instruction {
    let forwarder_authority = get_forwarder_authority(forwarder_state);
    let config = get_config_address();
    let receiver_accounts = [*forwarder_state, forwarder_authority, *question, config];
    let account_hash =
        hash(&receiver_accounts.map(|address| address.to_bytes()).concat()).to_bytes();

    // The forwarder reads the workflow execution ID from bytes 1 to 33 of its
    // own metadata, to name the transmission.
    let mut forwarder_metadata = [0; FORWARDER_METADATA_LENGTH];
    forwarder_metadata[1..33].copy_from_slice(&Pubkey::new_unique().to_bytes());
    let forwarder_report = ForwarderReport {
        account_hash,
        payload,
    };
    let raw_report = [
        forwarder_metadata.as_slice(),
        &build_report_metadata(workflow),
        &borsh::to_vec(&forwarder_report).unwrap(),
    ]
    .concat();
    let signature_count = 0;
    let data = [
        [signature_count].as_slice(),
        &raw_report,
        &[0; REPORT_CONTEXT_LENGTH],
    ]
    .concat();

    let instruction_data = [
        get_instruction_discriminator("report").as_slice(),
        &borsh::to_vec(&data).unwrap(),
    ]
    .concat();
    Instruction::new_with_bytes(
        MOCK_FORWARDER_PROGRAM,
        &instruction_data,
        vec![
            AccountMeta::new_readonly(*forwarder_state, false),
            AccountMeta::new(*transmitter, true),
            AccountMeta::new_readonly(forwarder_authority, false),
            AccountMeta::new_readonly(opal::ID, false),
            AccountMeta::new_readonly(system_program::ID, false),
            AccountMeta::new(*question, false),
            AccountMeta::new_readonly(config, false),
        ],
    )
}
