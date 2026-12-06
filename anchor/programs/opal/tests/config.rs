mod common;

use {
    anchor_lang::{
        error::ErrorCode,
        prelude::Pubkey,
        solana_program::{
            bpf_loader_upgradeable::get_program_data_address, instruction::Instruction,
            system_program,
        },
        InstructionData, ToAccountMetas,
    },
    common::{error_code, TestEnv, DEVNET_USDC},
    opal::{error::OpalError, Config},
    solana_keypair::Keypair,
    solana_signer::Signer,
};

fn config_address() -> Pubkey {
    Pubkey::find_program_address(&[opal::CONFIG_SEED], &opal::ID).0
}

fn usdc_config(env: &mut TestEnv, admin: Pubkey) -> Config {
    Config {
        admin,
        fee_mint: DEVNET_USDC,
        fee_amount: 1_000_000,
        treasury: env.create_token_account(&DEVNET_USDC, &Pubkey::new_unique()),
        forwarder_program: Pubkey::new_unique(),
        forwarder_state: Pubkey::new_unique(),
        workflow_owner: [0xaa; 20],
        workflow_name: *b"0123456789",
    }
}

fn initialize_config(signer: &Keypair, settings: Config) -> Instruction {
    let accounts = opal::accounts::InitializeConfig {
        upgrade_authority: signer.pubkey(),
        config: config_address(),
        program: opal::ID,
        program_data: get_program_data_address(&opal::ID),
        treasury: settings.treasury,
        system_program: system_program::ID,
    };
    let data = opal::instruction::InitializeConfig { settings }.data();
    Instruction::new_with_bytes(opal::ID, &data, accounts.to_account_metas(None))
}

fn update_config(signer: &Keypair, settings: Config) -> Instruction {
    let accounts = opal::accounts::UpdateConfig {
        admin: signer.pubkey(),
        config: config_address(),
        treasury: settings.treasury,
    };
    let data = opal::instruction::UpdateConfig { settings }.data();
    Instruction::new_with_bytes(opal::ID, &data, accounts.to_account_metas(None))
}

#[test]
fn upgrade_authority_initializes_the_config() {
    let mut env = TestEnv::new();
    let authority = env.upgrade_authority.insecure_clone();
    let settings = usdc_config(&mut env, Pubkey::new_unique());

    env.send(
        &[initialize_config(&authority, settings.clone())],
        &[&authority],
    )
    .unwrap();

    assert_eq!(env.read::<Config>(&config_address()), settings);
}

#[test]
fn only_the_upgrade_authority_can_initialize_the_config() {
    let mut env = TestEnv::new();
    let impostor = env.funded_keypair();
    let settings = usdc_config(&mut env, impostor.pubkey());

    let result = env.send(&[initialize_config(&impostor, settings)], &[&impostor]);

    assert_eq!(
        error_code(result),
        u32::from(OpalError::NotUpgradeAuthority)
    );
}

#[test]
fn only_the_admin_can_update_the_config() {
    let mut env = TestEnv::new();
    let authority = env.upgrade_authority.insecure_clone();
    let admin = env.funded_keypair();
    let impostor = env.funded_keypair();
    let settings = usdc_config(&mut env, admin.pubkey());
    env.send(&[initialize_config(&authority, settings)], &[&authority])
        .unwrap();
    let new_settings = usdc_config(&mut env, impostor.pubkey());

    let result = env.send(
        &[update_config(&impostor, new_settings.clone())],
        &[&impostor],
    );
    assert_eq!(error_code(result), u32::from(OpalError::NotAdmin));

    env.send(&[update_config(&admin, new_settings.clone())], &[&admin])
        .unwrap();
    assert_eq!(env.read::<Config>(&config_address()), new_settings);
}

#[test]
fn the_treasury_must_hold_the_fee_mint() {
    let mut env = TestEnv::new();
    let authority = env.upgrade_authority.insecure_clone();
    let settings = Config {
        fee_mint: Pubkey::new_unique(),
        ..usdc_config(&mut env, Pubkey::new_unique())
    };

    let result = env.send(&[initialize_config(&authority, settings)], &[&authority]);

    assert_eq!(
        error_code(result),
        u32::from(ErrorCode::ConstraintTokenMint)
    );
}
