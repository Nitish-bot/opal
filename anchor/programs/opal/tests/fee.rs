mod common;

use {
    anchor_lang::{error::ErrorCode, prelude::Pubkey},
    anchor_spl::token::spl_token::{error::TokenError, native_mint},
    common::{
        get_error_code,
        question::{
            build_self_paid_create_question_instruction, create_payer, create_yes_no_arguments,
            get_question_address, set_up_with_fee, Payer, RouteWithPanel,
        },
        TestEnv, DEVNET_USDC,
    },
    litesvm::types::TransactionResult,
    opal::Question,
    solana_signer::Signer,
};

/// 1.25 USDC, in minor units.
const FEE: u64 = 1_250_000;

#[allow(clippy::result_large_err)]
fn create_question(env: &mut TestEnv, payer: &Payer) -> TransactionResult {
    let instruction = build_self_paid_create_question_instruction(
        env,
        payer,
        1,
        create_yes_no_arguments(RouteWithPanel::Independent),
    );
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
fn a_payer_without_usdc_creates_a_question_when_the_fee_is_zero() {
    let mut env = set_up_with_fee(0);
    let payer = create_payer(&mut env, 0);

    create_question(&mut env, &payer).unwrap();

    let question = get_question_address(&payer.keypair.pubkey(), 1);
    assert_eq!(
        env.read_account::<Question>(&question).creator,
        payer.keypair.pubkey()
    );
    assert_eq!(env.get_token_balance(&payer.token_account), 0);
    assert_eq!(env.get_token_balance(&env.read_config().treasury), 0);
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
        let mut instruction = build_self_paid_create_question_instruction(
            &env,
            &payer,
            1,
            create_yes_no_arguments(RouteWithPanel::Independent),
        );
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
