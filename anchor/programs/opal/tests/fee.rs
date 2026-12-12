mod common;

use {
    anchor_lang::{error::ErrorCode, prelude::Pubkey},
    anchor_spl::{
        token::spl_token::{error::TokenError, native_mint},
        token_2022::spl_token_2022,
    },
    common::{
        get_error_code,
        question::{
            build_self_paid_create_question_instruction, build_void_after_deadline_instruction,
            create_payer, create_yes_no_arguments, get_question_address, get_test_route,
            get_test_routes, set_up_with_fees, CreationArguments, Payer, INDEPENDENT_PANEL,
        },
        TestEnv, DEVNET_USDC,
    },
    litesvm::types::TransactionResult,
    opal::{Answer, Question, Route},
    solana_signer::Signer,
};

#[allow(clippy::result_large_err)]
fn create_question(
    env: &mut TestEnv,
    payer: &Payer,
    id: u64,
    arguments: CreationArguments,
) -> TransactionResult {
    let instruction = build_self_paid_create_question_instruction(env, payer, id, arguments);
    env.send_transaction(&[instruction], &[&payer.keypair])
}

fn set_up_with_every_fee() -> TestEnv {
    set_up_with_fees(|test_route| test_route.fee)
}

#[test]
fn creation_moves_exactly_each_routes_fee_to_the_treasury() {
    let mut env = set_up_with_every_fee();
    let test_routes = get_test_routes();
    let total = test_routes.iter().map(|test_route| test_route.fee).sum();
    let payer = create_payer(&mut env, total);
    let treasury = env.read_config().treasury;
    let mut charged = 0;

    for (id, test_route) in (1..).zip(test_routes) {
        create_question(&mut env, &payer, id, test_route.largest_arguments).unwrap();

        charged += test_route.fee;
        assert_eq!(env.get_token_balance(&treasury), charged);
        assert_eq!(env.get_token_balance(&payer.token_account), total - charged);
    }
}

#[test]
fn creation_fails_when_the_payer_cannot_pay_the_fee() {
    let mut env = set_up_with_every_fee();
    for test_route in get_test_routes() {
        let payer = create_payer(&mut env, test_route.fee - 1);

        let result = create_question(&mut env, &payer, 1, test_route.largest_arguments);

        assert_eq!(get_error_code(result), TokenError::InsufficientFunds as u32);
        let question = get_question_address(&payer.keypair.pubkey(), 1);
        assert!(env.svm.get_account(&question).is_none());
    }
}

#[test]
fn a_payer_without_usdc_creates_a_question_when_the_fee_is_zero() {
    for free_route in get_test_routes() {
        let mut env = set_up_with_fees(|test_route| {
            if test_route.route == free_route.route {
                0
            } else {
                test_route.fee
            }
        });
        let payer = create_payer(&mut env, 0);

        create_question(&mut env, &payer, 1, free_route.largest_arguments).unwrap();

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
    let reviewed_panel = get_test_route(Route::ReviewedPanel);
    let payer = create_payer(&mut env, reviewed_panel.fee);
    create_question(&mut env, &payer, 1, reviewed_panel.largest_arguments).unwrap();
    let question = get_question_address(&payer.keypair.pubkey(), 1);

    env.set_unix_timestamp(env.read_account::<Question>(&question).deadline);
    env.send_transaction(
        &[build_void_after_deadline_instruction(&question)],
        &[&payer.keypair],
    )
    .unwrap();

    assert_eq!(
        env.read_account::<Question>(&question).answer,
        Some(Answer::Void)
    );
    assert_eq!(env.get_token_balance(&payer.token_account), 0);
    assert_eq!(
        env.get_token_balance(&env.read_config().treasury),
        reviewed_panel.fee
    );
}

#[test]
fn creation_refuses_fee_accounts_other_than_the_configs() {
    let mut env = set_up_with_every_fee();
    let payer = create_payer(&mut env, get_test_route(Route::IndependentPanel).fee);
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
            create_yes_no_arguments(INDEPENDENT_PANEL),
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

#[test]
fn creation_refuses_the_token_extensions_program_and_its_token_accounts() {
    let mut env = set_up_with_every_fee();
    let payer = create_payer(&mut env, INDEPENDENT_PANEL_FEE);
    let config = env.read_config();
    let token_extensions_mint = env.create_token_extensions_mint();
    let token_extensions_account =
        env.create_token_extensions_token_account(&token_extensions_mint, &payer.keypair.pubkey());
    let substitutions = [
        (
            anchor_spl::token::ID,
            spl_token_2022::ID,
            ErrorCode::InvalidProgramId,
        ),
        (
            payer.token_account,
            token_extensions_account,
            ErrorCode::AccountOwnedByWrongProgram,
        ),
        (
            config.treasury,
            token_extensions_account,
            ErrorCode::AccountOwnedByWrongProgram,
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
