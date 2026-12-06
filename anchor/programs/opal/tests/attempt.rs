mod common;

use {
    anchor_lang::prelude::Pubkey,
    common::{
        forwarder::{
            build_forwarder_report_instruction, build_report_payload,
            create_mock_forwarder_settings, CONFIGURED_WORKFLOW,
        },
        get_error_code, get_events,
        question::{build_request_attempt_instruction, create_yes_no_question, ASK_TIME},
        TestEnv,
    },
    opal::{error::OpalError, AttemptRequested, Question},
    solana_keypair::Keypair,
    solana_signer::Signer,
};

const DEADLINE: i64 = ASK_TIME + 7 * 24 * 60 * 60;

/// The default interval between counted Attempts.
const ATTEMPT_INTERVAL: i64 = 12 * 60 * 60;

/// How long an Attempt request stays open without a report.
const REQUEST_LIFETIME: i64 = 15 * 60;

const NO_ANSWER: u8 = 255;

/// A Config trusting the mock forwarder and a Yes/No Question with no
/// requests yet. Returns the Question's address and a funded signer that
/// requests Attempts and pays for reports.
fn set_up_question() -> (TestEnv, Pubkey, Keypair) {
    let mut env = TestEnv::new();
    let settings = create_mock_forwarder_settings(&mut env);
    env.initialize_config(settings);
    let question = create_yes_no_question(&mut env, 1);
    let signer = env.create_funded_keypair();
    (env, question, signer)
}

fn request_attempt(
    env: &mut TestEnv,
    question: &Pubkey,
    signer: &Keypair,
    now: i64,
) -> Result<u32, u32> {
    env.set_unix_timestamp(now);
    let result = env.send_transaction(&[build_request_attempt_instruction(question)], &[signer]);
    match result {
        Ok(transaction) => Ok(get_events::<AttemptRequested>(&transaction)[0].request_number),
        Err(_) => Err(get_error_code(result)),
    }
}

/// Requests an Attempt at `now` and reports it through the mock forwarder at
/// the same time, which counts the Attempt.
fn count_attempt(env: &mut TestEnv, question: &Pubkey, signer: &Keypair, now: i64, answer: u8) {
    let request_number = request_attempt(env, question, signer, now).unwrap();
    let instruction = build_forwarder_report_instruction(
        &signer.pubkey(),
        &common::MOCK_FORWARDER_STATE,
        question,
        &CONFIGURED_WORKFLOW,
        build_report_payload(request_number, answer),
    );
    env.send_transaction(&[instruction], &[signer]).unwrap();
}

#[test]
fn requests_fail_at_or_after_the_deadline() {
    let (mut env, question, signer) = set_up_question();

    let result = request_attempt(&mut env, &question, &signer, DEADLINE);

    assert_eq!(result, Err(u32::from(OpalError::AtOrAfterDeadline)));
    assert_eq!(
        request_attempt(&mut env, &question, &signer, DEADLINE - 1),
        Ok(1)
    );
}

#[test]
fn requests_fail_after_three_counted_attempts() {
    let (mut env, question, signer) = set_up_question();
    for attempt in 0..3 {
        count_attempt(
            &mut env,
            &question,
            &signer,
            ASK_TIME + attempt * ATTEMPT_INTERVAL,
            NO_ANSWER,
        );
    }

    let result = request_attempt(
        &mut env,
        &question,
        &signer,
        ASK_TIME + 3 * ATTEMPT_INTERVAL,
    );

    assert_eq!(result, Err(u32::from(OpalError::NoAttemptsLeft)));
}

#[test]
fn requests_fail_when_the_question_is_not_pending() {
    let (mut env, question, signer) = set_up_question();
    let yes = 0;
    count_attempt(&mut env, &question, &signer, ASK_TIME, yes);

    let result = request_attempt(&mut env, &question, &signer, ASK_TIME + ATTEMPT_INTERVAL);

    assert_eq!(result, Err(u32::from(OpalError::QuestionNotPending)));
}

#[test]
fn requests_fail_until_the_attempt_interval_has_passed() {
    let (mut env, question, signer) = set_up_question();
    count_attempt(&mut env, &question, &signer, ASK_TIME, NO_ANSWER);

    let result = request_attempt(
        &mut env,
        &question,
        &signer,
        ASK_TIME + ATTEMPT_INTERVAL - 1,
    );

    assert_eq!(result, Err(u32::from(OpalError::AttemptIntervalNotPassed)));
    assert_eq!(
        request_attempt(&mut env, &question, &signer, ASK_TIME + ATTEMPT_INTERVAL),
        Ok(2)
    );
}

#[test]
fn requests_fail_while_another_is_open_and_renew_after_fifteen_minutes() {
    let (mut env, question, signer) = set_up_question();
    request_attempt(&mut env, &question, &signer, ASK_TIME).unwrap();

    let result = request_attempt(
        &mut env,
        &question,
        &signer,
        ASK_TIME + REQUEST_LIFETIME - 1,
    );
    assert_eq!(result, Err(u32::from(OpalError::RequestStillOpen)));

    let renewed_at = ASK_TIME + REQUEST_LIFETIME;
    assert_eq!(
        request_attempt(&mut env, &question, &signer, renewed_at),
        Ok(2)
    );
    let stored = env.read_account::<Question>(&question);
    assert_eq!(stored.requested_at, Some(renewed_at));
    assert_eq!(stored.counted_attempts, 0);
    assert_eq!(stored.last_counted_attempt_at, None);
}
