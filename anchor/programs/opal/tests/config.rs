mod common;

use {
    anchor_lang::{
        prelude::Pubkey,
        solana_program::{bpf_loader_upgradeable, instruction::Instruction, system_program},
        InstructionData, ToAccountMetas,
    },
    common::{error_code, TestEnv, DEVNET_USDC},
    opal::{error::OpalError, state::Config, ConfigSettings},
    solana_keypair::Keypair,
    solana_signer::Signer,
};

const MOCK_FORWARDER: Pubkey = anchor_lang::pubkey!("7kuEAA3mSC1Tz8gQjnvH7bKFda9xSPRRin9SZbH49cNK");
const MOCK_FORWARDER_STATE: Pubkey =
    anchor_lang::pubkey!("5Tipz3yhTBdVsDbaBxZkrp7Gjf3brGq5SKkxReefPMP7");

fn config_address() -> Pubkey {
    Pubkey::find_program_address(&[opal::CONFIG_SEED], &opal::ID).0
}

fn program_data_address() -> Pubkey {
    Pubkey::find_program_address(&[opal::ID.as_ref()], &bpf_loader_upgradeable::ID).0
}

fn settings(admin: Pubkey) -> ConfigSettings {
    ConfigSettings {
        admin,
        fee_amount: 1_000_000,
        forwarder_program: MOCK_FORWARDER,
        forwarder_state: MOCK_FORWARDER_STATE,
        workflow_owner: [0xaa; 20],
        workflow_name: *b"0123456789",
    }
}

fn initialize_config(
    signer: &Pubkey,
    fee_mint: Pubkey,
    treasury: Pubkey,
    settings: ConfigSettings,
) -> Instruction {
    Instruction::new_with_bytes(
        opal::ID,
        &opal::instruction::InitializeConfig { settings }.data(),
        opal::accounts::InitializeConfig {
            upgrade_authority: *signer,
            config: config_address(),
            program: opal::ID,
            program_data: program_data_address(),
            fee_mint,
            treasury,
            system_program: system_program::ID,
        }
        .to_account_metas(None),
    )
}

#[test]
fn upgrade_authority_initializes_the_config_naming_the_admin() {
    let mut env = TestEnv::new();
    let admin = Keypair::new().pubkey();
    let treasury_owner = Keypair::new().pubkey();
    let treasury = env.create_token_account(&DEVNET_USDC, &treasury_owner);
    let authority = env.upgrade_authority.insecure_clone();

    env.send(
        &[initialize_config(
            &authority.pubkey(),
            DEVNET_USDC,
            treasury,
            settings(admin),
        )],
        &[&authority],
    )
    .unwrap();

    let config: Config = env.read(&config_address());
    assert_eq!(config.admin, admin);
    assert_eq!(config.fee_mint, DEVNET_USDC);
    assert_eq!(config.fee_amount, 1_000_000);
    assert_eq!(config.treasury, treasury);
    assert_eq!(config.forwarder_program, MOCK_FORWARDER);
    assert_eq!(config.forwarder_state, MOCK_FORWARDER_STATE);
    assert_eq!(config.workflow_owner, [0xaa; 20]);
    assert_eq!(config.workflow_name, *b"0123456789");
}

#[test]
fn only_the_upgrade_authority_can_initialize_the_config() {
    let mut env = TestEnv::new();
    let treasury = env.create_token_account(&DEVNET_USDC, &Keypair::new().pubkey());
    let impostor = env.funded_keypair();

    let result = env.send(
        &[initialize_config(
            &impostor.pubkey(),
            DEVNET_USDC,
            treasury,
            settings(impostor.pubkey()),
        )],
        &[&impostor],
    );

    assert_eq!(
        error_code(result),
        u32::from(OpalError::NotUpgradeAuthority)
    );
    assert!(env.svm.get_account(&config_address()).is_none());
}

#[test]
fn initializing_with_a_treasury_for_another_mint_is_refused() {
    let mut env = TestEnv::new();
    let other_mint = env.create_mint();
    let treasury = env.create_token_account(&other_mint, &Keypair::new().pubkey());
    let authority = env.upgrade_authority.insecure_clone();

    let result = env.send(
        &[initialize_config(
            &authority.pubkey(),
            DEVNET_USDC,
            treasury,
            settings(Keypair::new().pubkey()),
        )],
        &[&authority],
    );

    assert_eq!(
        error_code(result),
        u32::from(OpalError::TreasuryMintMismatch)
    );
    assert!(env.svm.get_account(&config_address()).is_none());
}

fn update_config(
    signer: &Pubkey,
    fee_mint: Pubkey,
    treasury: Pubkey,
    settings: ConfigSettings,
) -> Instruction {
    Instruction::new_with_bytes(
        opal::ID,
        &opal::instruction::UpdateConfig { settings }.data(),
        opal::accounts::UpdateConfig {
            admin: *signer,
            config: config_address(),
            fee_mint,
            treasury,
        }
        .to_account_metas(None),
    )
}

/// Initializes the Config with devnet USDC and returns its Admin.
fn initialize_with_admin(env: &mut TestEnv) -> Keypair {
    let admin = env.funded_keypair();
    let treasury = env.create_token_account(&DEVNET_USDC, &Keypair::new().pubkey());
    let authority = env.upgrade_authority.insecure_clone();
    env.send(
        &[initialize_config(
            &authority.pubkey(),
            DEVNET_USDC,
            treasury,
            settings(admin.pubkey()),
        )],
        &[&authority],
    )
    .unwrap();
    admin
}

#[test]
fn admin_updates_every_config_field() {
    let mut env = TestEnv::new();
    let admin = initialize_with_admin(&mut env);
    // The only way to show the Fee mint can change is to move it off devnet USDC.
    let new_mint = env.create_mint();
    let new_treasury = env.create_token_account(&new_mint, &Keypair::new().pubkey());
    let new_admin = Keypair::new().pubkey();
    let new_forwarder = Keypair::new().pubkey();
    let new_forwarder_state = Keypair::new().pubkey();

    env.send(
        &[update_config(
            &admin.pubkey(),
            new_mint,
            new_treasury,
            ConfigSettings {
                admin: new_admin,
                fee_amount: 0,
                forwarder_program: new_forwarder,
                forwarder_state: new_forwarder_state,
                workflow_owner: [0x11; 20],
                workflow_name: *b"abcdefghij",
            },
        )],
        &[&admin],
    )
    .unwrap();

    let config: Config = env.read(&config_address());
    assert_eq!(config.admin, new_admin);
    assert_eq!(config.fee_mint, new_mint);
    assert_eq!(config.fee_amount, 0);
    assert_eq!(config.treasury, new_treasury);
    assert_eq!(config.forwarder_program, new_forwarder);
    assert_eq!(config.forwarder_state, new_forwarder_state);
    assert_eq!(config.workflow_owner, [0x11; 20]);
    assert_eq!(config.workflow_name, *b"abcdefghij");
}

#[test]
fn only_the_admin_can_update_the_config() {
    let mut env = TestEnv::new();
    initialize_with_admin(&mut env);
    let treasury = env.create_token_account(&DEVNET_USDC, &Keypair::new().pubkey());
    let impostor = env.funded_keypair();

    let result = env.send(
        &[update_config(
            &impostor.pubkey(),
            DEVNET_USDC,
            treasury,
            settings(impostor.pubkey()),
        )],
        &[&impostor],
    );

    assert_eq!(error_code(result), u32::from(OpalError::NotAdmin));
}

#[test]
fn updating_with_a_treasury_for_another_mint_is_refused() {
    let mut env = TestEnv::new();
    let admin = initialize_with_admin(&mut env);
    let other_mint = env.create_mint();
    let treasury = env.create_token_account(&other_mint, &Keypair::new().pubkey());

    let result = env.send(
        &[update_config(
            &admin.pubkey(),
            DEVNET_USDC,
            treasury,
            settings(admin.pubkey()),
        )],
        &[&admin],
    );

    assert_eq!(
        error_code(result),
        u32::from(OpalError::TreasuryMintMismatch)
    );
}
