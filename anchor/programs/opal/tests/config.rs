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
    anchor_spl::token::spl_token::native_mint,
    common::{get_error_code, TestEnv, DEVNET_USDC},
    opal::{error::OpalError, Config, ConfigSettings},
    solana_keypair::Keypair,
    solana_signer::Signer,
};

fn get_config_address() -> Pubkey {
    Pubkey::find_program_address(&[opal::CONFIG_SEED], &opal::ID).0
}

fn create_usdc_settings(env: &mut TestEnv, admin: Pubkey) -> ConfigSettings {
    ConfigSettings {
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

fn build_initialize_config_instruction(signer: &Keypair, settings: ConfigSettings) -> Instruction {
    let accounts = opal::accounts::InitializeConfigAccountConstraints {
        upgrade_authority: signer.pubkey(),
        config: get_config_address(),
        program: opal::ID,
        program_data: get_program_data_address(&opal::ID),
        treasury: settings.treasury,
        system_program: system_program::ID,
    };
    let data = opal::instruction::InitializeConfig { settings }.data();
    Instruction::new_with_bytes(opal::ID, &data, accounts.to_account_metas(None))
}

fn build_update_config_instruction(signer: &Keypair, settings: ConfigSettings) -> Instruction {
    let accounts = opal::accounts::UpdateConfigAccountConstraints {
        admin: signer.pubkey(),
        config: get_config_address(),
        treasury: settings.treasury,
    };
    let data = opal::instruction::UpdateConfig { settings }.data();
    Instruction::new_with_bytes(opal::ID, &data, accounts.to_account_metas(None))
}

#[test]
fn upgrade_authority_initializes_the_config() {
    let mut env = TestEnv::new();
    let upgrade_authority = env.upgrade_authority.insecure_clone();
    let settings = create_usdc_settings(&mut env, Pubkey::new_unique());

    let instruction = build_initialize_config_instruction(&upgrade_authority, settings.clone());
    env.send_transaction(&[instruction], &[&upgrade_authority])
        .unwrap();

    assert_eq!(
        env.read_account::<Config>(&get_config_address()).settings,
        settings
    );
}

#[test]
fn only_the_upgrade_authority_can_initialize_the_config() {
    let mut env = TestEnv::new();
    let impostor = env.create_funded_keypair();
    let settings = create_usdc_settings(&mut env, impostor.pubkey());

    let instruction = build_initialize_config_instruction(&impostor, settings);
    let result = env.send_transaction(&[instruction], &[&impostor]);

    assert_eq!(
        get_error_code(result),
        u32::from(OpalError::NotUpgradeAuthority)
    );
}

#[test]
fn only_the_admin_can_update_the_config() {
    let mut env = TestEnv::new();
    let upgrade_authority = env.upgrade_authority.insecure_clone();
    let admin = env.create_funded_keypair();
    let impostor = env.create_funded_keypair();
    let settings = create_usdc_settings(&mut env, admin.pubkey());
    let instruction = build_initialize_config_instruction(&upgrade_authority, settings);
    env.send_transaction(&[instruction], &[&upgrade_authority])
        .unwrap();
    let new_settings = ConfigSettings {
        fee_amount: 2_000_000,
        workflow_owner: [0xbb; 20],
        workflow_name: *b"9876543210",
        ..create_usdc_settings(&mut env, impostor.pubkey())
    };

    let instruction = build_update_config_instruction(&impostor, new_settings.clone());
    let result = env.send_transaction(&[instruction], &[&impostor]);
    assert_eq!(get_error_code(result), u32::from(OpalError::NotAdmin));

    let instruction = build_update_config_instruction(&admin, new_settings.clone());
    env.send_transaction(&[instruction], &[&admin]).unwrap();
    assert_eq!(
        env.read_account::<Config>(&get_config_address()).settings,
        new_settings
    );
}

#[test]
fn the_treasury_must_hold_the_fee_mint() {
    let mut env = TestEnv::new();
    let upgrade_authority = env.upgrade_authority.insecure_clone();
    let admin = env.create_funded_keypair();
    let settings = create_usdc_settings(&mut env, admin.pubkey());
    let settings_with_wrapped_sol_treasury = ConfigSettings {
        treasury: env.create_token_account(&native_mint::ID, &Pubkey::new_unique()),
        ..settings.clone()
    };

    let instruction = build_initialize_config_instruction(
        &upgrade_authority,
        settings_with_wrapped_sol_treasury.clone(),
    );
    let result = env.send_transaction(&[instruction], &[&upgrade_authority]);
    assert_eq!(
        get_error_code(result),
        u32::from(ErrorCode::ConstraintTokenMint)
    );

    let instruction = build_initialize_config_instruction(&upgrade_authority, settings);
    env.send_transaction(&[instruction], &[&upgrade_authority])
        .unwrap();
    let instruction = build_update_config_instruction(&admin, settings_with_wrapped_sol_treasury);
    let result = env.send_transaction(&[instruction], &[&admin]);
    assert_eq!(
        get_error_code(result),
        u32::from(ErrorCode::ConstraintTokenMint)
    );
}
