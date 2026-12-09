mod common;

use {
    anchor_lang::{
        prelude::Pubkey,
        solana_program::{instruction::Instruction, system_program},
        InstructionData, ToAccountMetas,
    },
    anchor_spl::token::spl_token,
    common::{
        get_config_address,
        question::{
            create_payer, create_question, create_yes_no_arguments, get_question_address,
            set_up_with_zero_fees, trusted_attester, CreationArguments, RouteArguments, ASK_TIME,
        },
        TestEnv,
    },
    opal::{Decider, Question, QuestionState, ReviewConfig, Route},
    opal_test_caller::{ATTESTER_SEED, CREATOR_SEED},
    solana_signer::Signer,
};

fn set_up_with_test_caller() -> TestEnv {
    let mut env = set_up_with_zero_fees();
    env.svm
        .add_program(
            opal_test_caller::ID,
            include_bytes!(concat!(
                env!("CARGO_TARGET_TMPDIR"),
                "/../deploy/opal_test_caller.so"
            )),
        )
        .unwrap();
    env
}

#[test]
fn integrator_program_creates_questions_on_every_route_through_a_cpi_signed_by_its_pda() {
    let mut env = set_up_with_test_caller();
    let payer = create_payer(&mut env, 0);
    let (caller_pda, _) = Pubkey::find_program_address(&[CREATOR_SEED], &opal_test_caller::ID);
    let config = env.read_config();
    let reviewed_panel = RouteArguments::Reviewed(ReviewConfig {
        reviewer: Pubkey::new_unique(),
        reviewer_can_overrule: false,
        review_window: 60,
    });

    for (id, route, stored_route) in [
        (7, RouteArguments::Independent, Route::IndependentPanel),
        (8, reviewed_panel, Route::ReviewedPanel),
        (
            9,
            trusted_attester(Pubkey::new_unique()),
            Route::TrustedAttester,
        ),
    ] {
        let accounts = opal_test_caller::accounts::CreateQuestionAccountConstraints {
            creator: caller_pda,
            payer: payer.keypair.pubkey(),
            question: get_question_address(&caller_pda, id),
            config: get_config_address(),
            fee_mint: config.fee_mint,
            payer_token_account: payer.token_account,
            treasury: config.treasury,
            token_program: spl_token::ID,
            system_program: system_program::ID,
            opal_program: opal::ID,
        };
        let CreationArguments {
            question_config,
            panel_config,
            route,
        } = create_yes_no_arguments(route);
        let data = match route {
            RouteArguments::Independent => {
                opal_test_caller::instruction::CreateIndependentPanelQuestion {
                    id,
                    question_config,
                    panel_config,
                }
                .data()
            }
            RouteArguments::Reviewed(review_config) => {
                opal_test_caller::instruction::CreateReviewedPanelQuestion {
                    id,
                    question_config,
                    panel_config,
                    review_config,
                }
                .data()
            }
            RouteArguments::TrustedAttester(attest_config) => {
                opal_test_caller::instruction::CreateTrustedAttesterQuestion {
                    id,
                    question_config,
                    attest_config,
                }
                .data()
            }
        };
        let instruction = Instruction::new_with_bytes(
            opal_test_caller::ID,
            &data,
            accounts.to_account_metas(None),
        );
        env.send_transaction(&[instruction], &[&payer.keypair])
            .unwrap();

        let question = env.read_account::<Question>(&get_question_address(&caller_pda, id));
        assert_eq!(question.creator, caller_pda);
        assert_eq!(question.route, stored_route);
    }
}

#[test]
fn integrator_program_attests_through_a_cpi_signed_by_its_pda() {
    let mut env = set_up_with_test_caller();
    let (attester_pda, _) = Pubkey::find_program_address(&[ATTESTER_SEED], &opal_test_caller::ID);
    let arguments = create_yes_no_arguments(trusted_attester(attester_pda));
    let question = create_question(&mut env, 1, arguments);
    let payer = env.create_funded_keypair();
    let no = 1;

    env.set_unix_timestamp(ASK_TIME);
    let accounts = opal_test_caller::accounts::AttestAccountConstraints {
        attester: attester_pda,
        question,
        opal_program: opal::ID,
    };
    let data = opal_test_caller::instruction::Attest { answer: no }.data();
    let instruction =
        Instruction::new_with_bytes(opal_test_caller::ID, &data, accounts.to_account_metas(None));
    env.send_transaction(&[instruction], &[&payer]).unwrap();

    let stored = env.read_account::<Question>(&question);
    assert_eq!(stored.state, QuestionState::Resolved);
    assert_eq!(stored.answer, Some(no));
    assert_eq!(stored.decided_by, Some(Decider::Attester));
}
