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
            create_payer, create_yes_no_arguments, get_question_address, set_up_with_fee,
            CreationArguments, PanelRoute,
        },
    },
    opal::{Question, ReviewSettings, Route},
    opal_test_caller::CREATOR_SEED,
    solana_signer::Signer,
};

#[test]
fn integrator_program_creates_questions_on_both_panel_routes_through_a_cpi_signed_by_its_pda() {
    let mut env = set_up_with_fee(0);
    env.svm
        .add_program(
            opal_test_caller::ID,
            include_bytes!(concat!(
                env!("CARGO_TARGET_TMPDIR"),
                "/../deploy/opal_test_caller.so"
            )),
        )
        .unwrap();
    let payer = create_payer(&mut env, 0);
    let (caller_pda, _) = Pubkey::find_program_address(&[CREATOR_SEED], &opal_test_caller::ID);
    let config = env.read_config();
    let reviewed_panel = PanelRoute::Reviewed(ReviewSettings {
        reviewer: Pubkey::new_unique(),
        reviewer_can_overrule: false,
        review_window: 60,
    });

    for (id, route, stored_route) in [
        (7, PanelRoute::Independent, Route::IndependentPanel),
        (8, reviewed_panel, Route::ReviewedPanel),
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
            question_settings,
            panel_settings,
            route,
        } = create_yes_no_arguments(route);
        let data = match route {
            PanelRoute::Independent => {
                opal_test_caller::instruction::CreateIndependentPanelQuestion {
                    id,
                    question_settings,
                    panel_settings,
                }
                .data()
            }
            PanelRoute::Reviewed(review_settings) => {
                opal_test_caller::instruction::CreateReviewedPanelQuestion {
                    id,
                    question_settings,
                    panel_settings,
                    review_settings,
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
