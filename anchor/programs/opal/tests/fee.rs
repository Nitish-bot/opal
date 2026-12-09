mod common;

use {
    anchor_lang::{error::ErrorCode, prelude::Pubkey},
    anchor_spl::token::spl_token::{error::TokenError, native_mint},
    common::{
        get_error_code,
        question::{
            build_self_paid_create_question_instruction, build_void_after_deadline_instruction,
            create_payer, create_yes_no_arguments, get_question_address, reviewed_panel,
            set_up_with_fees, trusted_attester, Payer, RouteArguments,
        },
        TestEnv, DEVNET_USDC,
    },
    litesvm::types::TransactionResult,
    opal::{Question, VOID_ANSWER},
    solana_signer::Signer,
};

/// 1.25 USDC, in minor units.
const INDEPENDENT_PANEL_FEE: u64 = 1_250_000;
const REVIEWED_PANEL_FEE: u64 = 2_000_000;
const TRUSTED_ATTESTER_FEE: u64 = 500_000;
const REVIEW_WINDOW: u64 = 60;

#[allow(clippy::result_large_err)]
fn create_question(
    env: &mut TestEnv,
    payer: &Payer,
    id: u64,
    route: RouteArguments,
) -> TransactionResult {
    let instruction =
        build_self_paid_create_question_instruction(env, payer, id, create_yes_no_arguments(route));
    env.send_transaction(&[instruction], &[&payer.keypair])
}

fn set_up_with_every_fee() -> TestEnv {
    set_up_with_fees(
        INDEPENDENT_PANEL_FEE,
        REVIEWED_PANEL_FEE,
        TRUSTED_ATTESTER_FEE,
    )
}

#[test]
fn creation_moves_exactly_each_routes_fee_to_the_treasury() {
    let mut env = set_up_with_every_fee();
    let total = INDEPENDENT_PANEL_FEE + REVIEWED_PANEL_FEE + TRUSTED_ATTESTER_FEE;
    let payer = create_payer(&mut env, total);
    let treasury = env.read_config().treasury;
    let mut charged = 0;

    for (id, route, fee) in [
        (1, RouteArguments::Independent, INDEPENDENT_PANEL_FEE),
        (2, reviewed_panel(REVIEW_WINDOW), REVIEWED_PANEL_FEE),
        (
            3,
            trusted_attester(Pubkey::new_unique()),
            TRUSTED_ATTESTER_FEE,
        ),
    ] {
        create_question(&mut env, &payer, id, route).unwrap();

        charged += fee;
        assert_eq!(env.get_token_balance(&treasury), charged);
        assert_eq!(env.get_token_balance(&payer.token_account), total - charged);
    }
}

#[test]
fn creation_fails_when_the_payer_cannot_pay_the_fee() {
    let mut env = set_up_with_every_fee();
    let payer = create_payer(&mut env, INDEPENDENT_PANEL_FEE - 1);

    let result = create_question(&mut env, &payer, 1, RouteArguments::Independent);

    assert_eq!(get_error_code(result), TokenError::InsufficientFunds as u32);
    let question = get_question_address(&payer.keypair.pubkey(), 1);
    assert!(env.svm.get_account(&question).is_none());
}

#[test]
fn a_payer_without_usdc_creates_a_question_when_the_fee_is_zero() {
    for (fees, route) in [
        (
            (0, REVIEWED_PANEL_FEE, TRUSTED_ATTESTER_FEE),
            RouteArguments::Independent,
        ),
        (
            (INDEPENDENT_PANEL_FEE, 0, TRUSTED_ATTESTER_FEE),
            reviewed_panel(REVIEW_WINDOW),
        ),
        (
            (INDEPENDENT_PANEL_FEE, REVIEWED_PANEL_FEE, 0),
            trusted_attester(Pubkey::new_unique()),
        ),
    ] {
        let mut env = set_up_with_fees(fees.0, fees.1, fees.2);
        let payer = create_payer(&mut env, 0);

        create_question(&mut env, &payer, 1, route).unwrap();

        let question = get_question_address(&payer.keypair.pubkey(), 1);
        assert_eq!(
            env.read_account::<Question>(&question).creator,
            payer.keypair.pubkey()
        );
        assert_eq!(env.get_token_balance(&env.read_config().treasury), 0);
    }
}

#[test]
fn the_treasury_keeps_the_fee_when_the_answer_is_void() {
    let mut env = set_up_with_every_fee();
    let payer = create_payer(&mut env, REVIEWED_PANEL_FEE);
    create_question(&mut env, &payer, 1, reviewed_panel(REVIEW_WINDOW)).unwrap();
    let question = get_question_address(&payer.keypair.pubkey(), 1);

    env.set_unix_timestamp(env.read_account::<Question>(&question).deadline);
    env.send_transaction(
        &[build_void_after_deadline_instruction(&question)],
        &[&payer.keypair],
    )
    .unwrap();

    assert_eq!(
        env.read_account::<Question>(&question).answer,
        Some(VOID_ANSWER)
    );
    assert_eq!(env.get_token_balance(&payer.token_account), 0);
    assert_eq!(
        env.get_token_balance(&env.read_config().treasury),
        REVIEWED_PANEL_FEE
    );
}

#[test]
fn creation_refuses_fee_accounts_other_than_the_configs() {
    let mut env = set_up_with_every_fee();
    let payer = create_payer(&mut env, INDEPENDENT_PANEL_FEE);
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
            create_yes_no_arguments(RouteArguments::Independent),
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
