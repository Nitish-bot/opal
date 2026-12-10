#![allow(clippy::result_large_err)]

mod common;

use {
    anchor_lang::{
        prelude::Pubkey, solana_program::instruction::Instruction, InstructionData, ToAccountMetas,
    },
    common::{
        attempt::DEADLINE,
        get_error_code, get_events,
        question::{
            build_create_question_instruction, create_payer, create_question,
            create_yes_no_arguments, get_question_address, set_up_with_zero_fees,
            split_test_routes_by_step, trusted_attester, Step, ASK_TIME, SPECIFICATION,
        },
        TestEnv,
    },
    litesvm::types::TransactionResult,
    opal::{
        error::OpalError, AnswerPosted, AttestConfig, Decider, Question, QuestionState, Route,
        VOID_ANSWER,
    },
    solana_keypair::Keypair,
    solana_signer::Signer,
};

const YES: u8 = 0;

/// A Yes/No Question on the Trusted attester with the default Deadline.
/// Returns its address and its Attester.
fn set_up_attested_question() -> (TestEnv, Pubkey, Keypair) {
    let mut env = set_up_with_zero_fees();
    let attester = env.create_funded_keypair();
    let arguments = create_yes_no_arguments(trusted_attester(attester.pubkey()));
    let question = create_question(&mut env, 1, arguments);
    (env, question, attester)
}

fn attest(
    env: &mut TestEnv,
    question: &Pubkey,
    signer: &Keypair,
    answer: u8,
    now: i64,
) -> TransactionResult {
    env.set_unix_timestamp(now);
    let accounts = opal::accounts::AttestAccountConstraints {
        attester: signer.pubkey(),
        question: *question,
    };
    let data = opal::instruction::Attest { answer }.data();
    let instruction = Instruction::new_with_bytes(opal::ID, &data, accounts.to_account_metas(None));
    env.send_transaction(&[instruction], &[signer])
}

#[test]
fn integrator_creates_a_trusted_attester_question_with_only_its_attester() {
    let mut env = set_up_with_zero_fees();
    let creator = env.create_funded_keypair();
    let payer = create_payer(&mut env, 0);
    let attester = Pubkey::new_unique();
    let deadline = ASK_TIME + 3600;
    let mut arguments = create_yes_no_arguments(trusted_attester(attester));
    arguments.question_config.deadline = Some(deadline);

    let instruction =
        build_create_question_instruction(&env, &creator.pubkey(), &payer, 9, arguments);
    env.send_transaction(&[instruction], &[&payer.keypair, &creator])
        .unwrap();

    let question = env.read_account::<Question>(&get_question_address(&creator.pubkey(), 9));
    assert_eq!(
        question,
        Question {
            creator: creator.pubkey(),
            state: QuestionState::Pending,
            route: Route::TrustedAttester,
            id: 9,
            specification: SPECIFICATION,
            outcome_count: 2,
            ask_time: ASK_TIME,
            deadline,
            panel_config: None,
            review_config: None,
            attest_config: Some(AttestConfig { attester }),
            counted_attempts: 0,
            request_number: 0,
            requested_at: None,
            last_counted_attempt_at: None,
            answer: None,
            decided_by: None,
            posted_at: None,
            final_at: None,
            bump: question.bump,
        }
    );
}

#[test]
fn the_attester_posts_an_outcome_or_void_final_at_once() {
    for (answer, posted_at) in [(YES, ASK_TIME), (VOID_ANSWER, DEADLINE - 1)] {
        let (mut env, question, attester) = set_up_attested_question();

        let transaction = attest(&mut env, &question, &attester, answer, posted_at).unwrap();

        assert_eq!(
            get_events::<AnswerPosted>(&transaction),
            vec![AnswerPosted {
                question,
                answer,
                decided_by: Decider::Attester,
            }]
        );
        let stored = env.read_account::<Question>(&question);
        assert_eq!(stored.state, QuestionState::Resolved);
        assert_eq!(stored.answer, Some(answer));
        assert_eq!(stored.decided_by, Some(Decider::Attester));
        assert_eq!(stored.posted_at, Some(posted_at));
        assert_eq!(stored.final_at, Some(posted_at));
    }
}

#[test]
fn only_the_attester_posts_on_every_route_with_an_attest_step() {
    let mut env = set_up_with_zero_fees();
    let impostor = env.create_funded_keypair();
    for test_route in split_test_routes_by_step(Step::Attest).0 {
        let attester = env.create_funded_keypair();
        let mut arguments = test_route.default_arguments;
        arguments.route.attest_config_mut().unwrap().attester = attester.pubkey();
        let question = create_question(&mut env, 1, arguments);

        let result = attest(&mut env, &question, &impostor, YES, ASK_TIME);
        assert_eq!(
            get_error_code(result),
            u32::from(OpalError::NotAttester),
            "{:?}",
            test_route.route
        );
        attest(&mut env, &question, &attester, YES, ASK_TIME).unwrap();
        let stored = env.read_account::<Question>(&question);
        assert_eq!(stored.decided_by, Some(Decider::Attester));
    }
}

#[test]
fn attest_fails_on_every_route_without_an_attest_step() {
    let mut env = set_up_with_zero_fees();
    let anyone = env.create_funded_keypair();
    for test_route in split_test_routes_by_step(Step::Attest).1 {
        let question = create_question(&mut env, 1, test_route.default_arguments);

        let result = attest(&mut env, &question, &anyone, YES, ASK_TIME);

        assert_eq!(
            get_error_code(result),
            u32::from(OpalError::NoAttestStep),
            "{:?}",
            test_route.route
        );
    }
}

#[test]
fn attest_fails_outside_its_window_and_for_a_missing_outcome() {
    let (mut env, question, attester) = set_up_attested_question();
    let refusals = [
        (YES, ASK_TIME - 1, OpalError::BeforeAskTime),
        (YES, DEADLINE, OpalError::AtOrAfterDeadline),
        // 2 is the first index past a Yes/No Question's Outcomes.
        (2, ASK_TIME, OpalError::InvalidOutcome),
    ];

    for (answer, now, error) in refusals {
        let result = attest(&mut env, &question, &attester, answer, now);
        assert_eq!(get_error_code(result), u32::from(error), "{error:?}");
    }
    assert_eq!(
        env.read_account::<Question>(&question).state,
        QuestionState::Pending
    );
}

#[test]
fn attest_fails_once_the_question_is_not_pending() {
    let (mut env, question, attester) = set_up_attested_question();
    attest(&mut env, &question, &attester, YES, ASK_TIME).unwrap();

    let result = attest(&mut env, &question, &attester, VOID_ANSWER, ASK_TIME + 1);

    assert_eq!(
        get_error_code(result),
        u32::from(OpalError::QuestionNotPending)
    );
    assert_eq!(env.read_account::<Question>(&question).answer, Some(YES));
}
