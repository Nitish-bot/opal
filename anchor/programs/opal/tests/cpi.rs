mod common;

use {
    anchor_lang::{
        prelude::Pubkey,
        solana_program::{instruction::Instruction, system_program},
        InstructionData, ToAccountMetas,
    },
    anchor_spl::token::spl_token,
    common::{
        assert_refused, get_config_address, get_route_settings_address,
        question::{
            build_create_question_instruction, create_payer, create_question,
            create_yes_no_arguments, get_question_address, get_test_routes, set_up_with_zero_fees,
            trusted_attester, CreationArguments, Payer, ASK_TIME,
        },
        TestEnv,
    },
    opal::{error::OpalError, Answer, Decider, Question, QuestionState},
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

/// Builds the test caller's instruction that forwards Opal's creation
/// instruction for `arguments`, with the caller's creator PDA as the creator.
fn build_forwarded_create_question_instruction(
    env: &TestEnv,
    payer: &Payer,
    id: u64,
    arguments: CreationArguments,
) -> Instruction {
    let (caller_pda, _) = Pubkey::find_program_address(&[CREATOR_SEED], &opal_test_caller::ID);
    let config = env.read_config();
    let route_settings = get_route_settings_address(arguments.route.get_route());
    let opal_instruction =
        build_create_question_instruction(env, &caller_pda, payer, id, arguments);
    let accounts = opal_test_caller::accounts::CreateQuestionAccountConstraints {
        creator: caller_pda,
        payer: payer.keypair.pubkey(),
        question: get_question_address(&caller_pda, id),
        config: get_config_address(),
        route_settings,
        fee_mint: config.fee_mint,
        payer_token_account: payer.token_account,
        treasury: config.treasury,
        token_program: spl_token::ID,
        system_program: system_program::ID,
        opal_program: opal::ID,
    };
    let data = opal_test_caller::instruction::CreateQuestion {
        instruction_data: opal_instruction.data,
    }
    .data();
    Instruction::new_with_bytes(opal_test_caller::ID, &data, accounts.to_account_metas(None))
}

#[test]
fn integrator_program_creates_questions_on_every_route_through_a_cpi_signed_by_its_pda() {
    let mut env = set_up_with_test_caller();
    let payer = create_payer(&mut env, 0);
    let (caller_pda, _) = Pubkey::find_program_address(&[CREATOR_SEED], &opal_test_caller::ID);

    for (id, test_route) in (1..).zip(get_test_routes()) {
        let instruction = build_forwarded_create_question_instruction(
            &env,
            &payer,
            id,
            test_route.largest_arguments,
        );
        env.send_transaction(&[instruction], &[&payer.keypair])
            .unwrap();

        let question = env.read_account::<Question>(&get_question_address(&caller_pda, id));
        assert_eq!(question.creator, caller_pda);
        assert_eq!(question.route, test_route.route);
    }
}

#[test]
fn creation_through_a_cpi_refuses_an_ask_time_in_the_past_on_every_route() {
    let mut env = set_up_with_test_caller();
    let payer = create_payer(&mut env, 0);
    env.set_unix_timestamp(ASK_TIME);

    for (id, test_route) in (1..).zip(get_test_routes()) {
        let mut arguments = test_route.largest_arguments;
        arguments.question_config.ask_time = ASK_TIME - 1;
        let instruction = build_forwarded_create_question_instruction(&env, &payer, id, arguments);
        let result = env.send_transaction(&[instruction], &[&payer.keypair]);
        assert_refused(result, OpalError::AskTimeInPast, test_route.route);
    }
}

#[test]
fn integrator_program_attests_through_a_cpi_signed_by_its_pda() {
    let mut env = set_up_with_test_caller();
    let (attester_pda, _) = Pubkey::find_program_address(&[ATTESTER_SEED], &opal_test_caller::ID);
    let arguments = create_yes_no_arguments(trusted_attester(attester_pda));
    let question = create_question(&mut env, 1, arguments);
    let payer = env.create_funded_keypair();
    let no = Answer::Outcome(1);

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
