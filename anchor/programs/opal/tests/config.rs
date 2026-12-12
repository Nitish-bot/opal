mod common;

use {
    anchor_lang::{
        error::ErrorCode, prelude::Pubkey, solana_program::instruction::Instruction,
        InstructionData, ToAccountMetas,
    },
    anchor_spl::token::spl_token::native_mint,
    common::{
        build_initialize_config_instruction, get_config_address, get_error_code, TestEnv,
        DEVNET_USDC,
    },
    opal::{error::OpalError, Config, ConfigParams},
    solana_keypair::Keypair,
    solana_signer::Signer,
};

fn create_usdc_config_params(env: &mut TestEnv, admin: Pubkey) -> ConfigParams {
    ConfigParams {
        admin,
        fee_mint: DEVNET_USDC,
        treasury: env.create_token_account(&DEVNET_USDC, &Pubkey::new_unique()),
        forwarder_program: Pubkey::new_unique(),
        forwarder_state: Pubkey::new_unique(),
        workflow_owner: [0xaa; 20],
        workflow_name: *b"0123456789",
    }
}

fn build_update_config_instruction(signer: &Keypair, params: ConfigParams) -> Instruction {
    let accounts = opal::accounts::UpdateConfigAccountConstraints {
        admin: signer.pubkey(),
        config: get_config_address(),
        treasury: params.treasury,
    };
    let data = opal::instruction::UpdateConfig { params }.data();
    Instruction::new_with_bytes(opal::ID, &data, accounts.to_account_metas(None))
}

#[test]
fn upgrade_authority_initializes_the_config() {
    let mut env = TestEnv::new();
    let upgrade_authority = env.upgrade_authority.insecure_clone();
    let params = create_usdc_config_params(&mut env, Pubkey::new_unique());

    let instruction = build_initialize_config_instruction(&upgrade_authority, params.clone());
    env.send_transaction(&[instruction], &[&upgrade_authority])
        .unwrap();

    assert_eq!(
        env.read_account::<Config>(&get_config_address()).params,
        params
    );
}

#[test]
fn only_the_upgrade_authority_can_initialize_the_config() {
    let mut env = TestEnv::new();
    let impostor = env.create_funded_keypair();
    let params = create_usdc_config_params(&mut env, impostor.pubkey());

    let instruction = build_initialize_config_instruction(&impostor, params);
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
    let params = create_usdc_config_params(&mut env, admin.pubkey());
    let instruction = build_initialize_config_instruction(&upgrade_authority, params);
    env.send_transaction(&[instruction], &[&upgrade_authority])
        .unwrap();
    let new_params = ConfigParams {
        workflow_owner: [0xbb; 20],
        workflow_name: *b"9876543210",
        ..create_usdc_config_params(&mut env, impostor.pubkey())
    };

    let instruction = build_update_config_instruction(&impostor, new_params.clone());
    let result = env.send_transaction(&[instruction], &[&impostor]);
    assert_eq!(get_error_code(result), u32::from(OpalError::NotAdmin));

    let instruction = build_update_config_instruction(&admin, new_params.clone());
    env.send_transaction(&[instruction], &[&admin]).unwrap();
    assert_eq!(
        env.read_account::<Config>(&get_config_address()).params,
        new_params
    );
}

#[test]
fn the_treasury_must_hold_the_fee_mint() {
    let mut env = TestEnv::new();
    let upgrade_authority = env.upgrade_authority.insecure_clone();
    let admin = env.create_funded_keypair();
    let params = create_usdc_config_params(&mut env, admin.pubkey());
    let params_with_wrapped_sol_treasury = ConfigParams {
        treasury: env.create_token_account(&native_mint::ID, &Pubkey::new_unique()),
        ..params.clone()
    };

    let instruction = build_initialize_config_instruction(
        &upgrade_authority,
        params_with_wrapped_sol_treasury.clone(),
    );
    let result = env.send_transaction(&[instruction], &[&upgrade_authority]);
    assert_eq!(
        get_error_code(result),
        u32::from(ErrorCode::ConstraintTokenMint)
    );

    let instruction = build_initialize_config_instruction(&upgrade_authority, params);
    env.send_transaction(&[instruction], &[&upgrade_authority])
        .unwrap();
    let instruction = build_update_config_instruction(&admin, params_with_wrapped_sol_treasury);
    let result = env.send_transaction(&[instruction], &[&admin]);
    assert_eq!(
        get_error_code(result),
        u32::from(ErrorCode::ConstraintTokenMint)
    );
}

#[test]
fn the_config_refuses_a_token_extensions_treasury() {
    let mut env = TestEnv::new();
    let upgrade_authority = env.upgrade_authority.insecure_clone();
    let admin = env.create_funded_keypair();
    let params = create_usdc_config_params(&mut env, admin.pubkey());
    let token_extensions_mint = env.create_token_extensions_mint();
    let params_with_token_extensions_treasury = ConfigParams {
        fee_mint: token_extensions_mint,
        treasury: env
            .create_token_extensions_token_account(&token_extensions_mint, &Pubkey::new_unique()),
        ..params.clone()
    };

    let instruction = build_initialize_config_instruction(
        &upgrade_authority,
        params_with_token_extensions_treasury.clone(),
    );
    let result = env.send_transaction(&[instruction], &[&upgrade_authority]);
    assert_eq!(
        get_error_code(result),
        u32::from(ErrorCode::AccountOwnedByWrongProgram)
    );

    let instruction = build_initialize_config_instruction(&upgrade_authority, params);
    env.send_transaction(&[instruction], &[&upgrade_authority])
        .unwrap();
    let instruction =
        build_update_config_instruction(&admin, params_with_token_extensions_treasury);
    let result = env.send_transaction(&[instruction], &[&admin]);
    assert_eq!(
        get_error_code(result),
        u32::from(ErrorCode::AccountOwnedByWrongProgram)
    );
}
