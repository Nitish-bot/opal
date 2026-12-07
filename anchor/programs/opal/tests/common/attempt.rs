use {
    super::{
        forwarder::{
            build_forwarder_report_instruction, build_report_payload,
            create_mock_forwarder_settings, CONFIGURED_WORKFLOW,
        },
        get_error_code, get_events,
        question::{build_request_attempt_instruction, create_yes_no_question, ASK_TIME},
        TestEnv, MOCK_FORWARDER_STATE,
    },
    anchor_lang::prelude::Pubkey,
    litesvm::types::TransactionMetadata,
    opal::{AttemptRequested, DEFAULT_ATTEMPT_INTERVAL, DEFAULT_DEADLINE_AFTER_ASK_TIME},
    solana_keypair::Keypair,
    solana_signer::Signer,
};

pub const DEADLINE: i64 = ASK_TIME + DEFAULT_DEADLINE_AFTER_ASK_TIME;

pub const ATTEMPT_INTERVAL: i64 = DEFAULT_ATTEMPT_INTERVAL as i64;

pub const NO_ANSWER: u8 = 255;

/// A Config trusting the mock forwarder and a Yes/No Question with no requests
/// yet. Returns the Question's address and a funded signer that requests
/// Attempts and pays for reports, as CRE's simulator does.
pub fn set_up_question() -> (TestEnv, Pubkey, Keypair) {
    let mut env = TestEnv::new();
    let settings = create_mock_forwarder_settings(&mut env);
    env.initialize_config(settings);
    let question = create_yes_no_question(&mut env, 1);
    let signer = env.create_funded_keypair();
    (env, question, signer)
}

/// Requests an Attempt at `now` and returns its request number, or the error
/// code Opal refused it with.
pub fn request_attempt(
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

/// Sends a report through the mock forwarder, which Opal accepts.
pub fn send_report(
    env: &mut TestEnv,
    question: &Pubkey,
    signer: &Keypair,
    request_number: u32,
    answer: u8,
) -> TransactionMetadata {
    let instruction = build_forwarder_report_instruction(
        &signer.pubkey(),
        &MOCK_FORWARDER_STATE,
        question,
        &CONFIGURED_WORKFLOW,
        build_report_payload(request_number, answer),
    );
    env.send_transaction(&[instruction], &[signer]).unwrap()
}

/// Requests an Attempt at `now` and reports it at the same time, which counts
/// the Attempt.
pub fn count_attempt(env: &mut TestEnv, question: &Pubkey, signer: &Keypair, now: i64, answer: u8) {
    let request_number = request_attempt(env, question, signer, now).unwrap();
    send_report(env, question, signer, request_number, answer);
}
