mod common;

use {
    common::{
        get_error_code, get_events,
        question::{
            build_create_question_instruction, build_request_attempt_instruction,
            create_yes_no_question, create_yes_no_settings, get_question_address, ASK_TIME,
            SPECIFICATION,
        },
        TestEnv,
    },
    opal::{error::OpalError, AttemptRequested, Question, QuestionState},
    solana_signer::Signer,
};

const SECONDS_PER_HOUR: u64 = 60 * 60;
const SECONDS_PER_DAY: i64 = 24 * 60 * 60;

#[test]
fn integrator_creates_a_yes_no_question_with_defaults() {
    let mut env = TestEnv::new();
    let creator = env.create_funded_keypair();
    let payer = env.create_funded_keypair();
    let id = 42;

    let instruction = build_create_question_instruction(
        &creator.pubkey(),
        &payer.pubkey(),
        id,
        create_yes_no_settings(),
    );
    env.send_transaction(&[instruction], &[&payer, &creator])
        .unwrap();

    let address = get_question_address(&creator.pubkey(), id);
    let question = env.read_account::<Question>(&address);
    assert_eq!(
        question,
        Question {
            creator: creator.pubkey(),
            state: QuestionState::Pending,
            id,
            specification: SPECIFICATION,
            outcome_count: 2,
            reviewer: None,
            reviewer_can_overrule: false,
            review_window: 0,
            minimum_confidence: 67,
            ask_time: ASK_TIME,
            deadline: ASK_TIME + 7 * SECONDS_PER_DAY,
            attempt_interval: 12 * SECONDS_PER_HOUR,
            counted_attempts: 0,
            request_number: 0,
            requested_at: None,
            last_counted_attempt_at: None,
            answer: None,
            decided_by: None,
            posted_at: None,
            bump: question.bump,
        }
    );
}

#[test]
fn anyone_requests_an_attempt_once_the_ask_time_has_passed() {
    let mut env = TestEnv::new();
    let question = create_yes_no_question(&mut env, 1);
    let requester = env.create_funded_keypair();

    env.set_unix_timestamp(ASK_TIME - 1);
    let result = env.send_transaction(
        &[build_request_attempt_instruction(&question)],
        &[&requester],
    );
    assert_eq!(get_error_code(result), u32::from(OpalError::BeforeAskTime));

    env.set_unix_timestamp(ASK_TIME);
    let transaction = env
        .send_transaction(
            &[build_request_attempt_instruction(&question)],
            &[&requester],
        )
        .unwrap();

    assert_eq!(
        get_events::<AttemptRequested>(&transaction),
        vec![AttemptRequested {
            question,
            request_number: 1
        }]
    );
    let stored = env.read_account::<Question>(&question);
    assert_eq!(stored.request_number, 1);
    assert_eq!(stored.requested_at, Some(ASK_TIME));
}
