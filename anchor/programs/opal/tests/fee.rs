mod common;

use {
    anchor_lang::{error::ErrorCode, prelude::Pubkey, solana_program::instruction::Instruction},
    anchor_spl::token::spl_token::{self, error::TokenError, native_mint},
    common::{
        get_error_code,
        question::{
            build_create_question_instruction, create_payer, create_yes_no_settings,
            get_question_address, set_up_with_fee, Payer,
        },
        TestEnv, DEVNET_USDC,
    },
    litesvm::types::TransactionResult,
    solana_signer::Signer,
};

/// 1.25 USDC, in minor units.
const FEE: u64 = 1_250_000;

/// Builds `create_question` with the payer as the creator.
fn build_instruction(env: &TestEnv, payer: &Payer) -> Instruction {
    let creator = payer.keypair.pubkey();
    build_create_question_instruction(env, &creator, payer, 1, create_yes_no_settings())
}

#[allow(clippy::result_large_err)]
fn create_question(env: &mut TestEnv, payer: &Payer) -> TransactionResult {
    let instruction = build_instruction(env, payer);
    env.send_transaction(&[instruction], &[&payer.keypair])
}

#[test]
fn creation_moves_exactly_the_fee_to_the_treasury() {
    let mut env = set_up_with_fee(FEE);
    let payer = create_payer(&mut env, 3 * FEE);

    create_question(&mut env, &payer).unwrap();

    assert_eq!(env.get_token_balance(&payer.token_account), 2 * FEE);
    assert_eq!(env.get_token_balance(&env.read_config().treasury), FEE);
}

#[test]
fn creation_fails_when_the_payer_cannot_pay_the_fee() {
    let mut env = set_up_with_fee(FEE);
    let payer = create_payer(&mut env, FEE - 1);

    let result = create_question(&mut env, &payer);

    assert_eq!(get_error_code(result), TokenError::InsufficientFunds as u32);
    let question = get_question_address(&payer.keypair.pubkey(), 1);
    assert!(env.svm.get_account(&question).is_none());
}

#[test]
fn creation_with_a_fee_of_zero_makes_no_transfer() {
    let mut env = set_up_with_fee(0);
    let payer = create_payer(&mut env, 0);

    let transaction = create_question(&mut env, &payer).unwrap();

    let token_program_invocation = format!("Program {} invoke", spl_token::ID);
    assert!(!transaction
        .logs
        .iter()
        .any(|log| log.starts_with(&token_program_invocation)));
}

#[test]
fn creation_refuses_fee_accounts_other_than_the_configs() {
    let mut env = set_up_with_fee(FEE);
    let payer = create_payer(&mut env, FEE);
    let config = env.read_config();
    let other_treasury = env.create_token_account(&DEVNET_USDC, &Pubkey::new_unique());
    let wrapped_sol_account = env.create_token_account(&native_mint::ID, &payer.keypair.pubkey());
    let substitutions = [
        (
            config.treasury,
            other_treasury,
            ErrorCode::ConstraintAddress,
        ),
        (
            config.fee_mint,
            native_mint::ID,
            ErrorCode::ConstraintAddress,
        ),
        (
            payer.token_account,
            wrapped_sol_account,
            ErrorCode::ConstraintTokenMint,
        ),
    ];

    for (expected, substitute, error) in substitutions {
        let mut instruction = build_instruction(&env, &payer);
        instruction
            .accounts
            .iter_mut()
            .find(|account| account.pubkey == expected)
            .unwrap()
            .pubkey = substitute;
        let result = env.send_transaction(&[instruction], &[&payer.keypair]);
        assert_eq!(get_error_code(result), u32::from(error), "{substitute}");
    }
}
