use {
    super::{
        forwarder::{build_forwarder_report_instruction, encode_report, CONFIGURED_WORKFLOW},
        get_error_code, get_events,
        question::{
            build_request_attempt_instruction, create_yes_no_question, set_up_with_zero_fees,
            ASK_TIME,
        },
        TestEnv, MOCK_FORWARDER_STATE,
    },
    anchor_lang::prelude::Pubkey,
    litesvm::types::{TransactionMetadata, TransactionResult},
    opal::{AttemptRequested, Report, DEFAULT_ATTEMPT_INTERVAL, DEFAULT_DEADLINE_AFTER_ASK_TIME},
    solana_keypair::Keypair,
    solana_signer::Signer,
};

pub const DEADLINE: i64 = ASK_TIME + DEFAULT_DEADLINE_AFTER_ASK_TIME;

pub const ATTEMPT_INTERVAL: i64 = DEFAULT_ATTEMPT_INTERVAL as i64;

/// A Config trusting the mock forwarder with a Fee of zero, and a Yes/No
/// Question on the Independent panel with no requests yet. Returns the
/// Question's address and a funded signer that requests Attempts and pays for
/// reports, as CRE's simulator does.
pub fn set_up_question() -> (TestEnv, Pubkey, Keypair) {
    let mut env = set_up_with_zero_fees();
    let question = create_yes_no_question(&mut env, 1);
    let signer = env.create_funded_keypair();
    (env, question, signer)
}

/// Sends a request for an Attempt at `now`.
pub fn send_request_attempt(
    env: &mut TestEnv,
    question: &Pubkey,
    signer: &Keypair,
    now: i64,
) -> TransactionResult {
    env.set_unix_timestamp(now);
    env.send_transaction(&[build_request_attempt_instruction(question)], &[signer])
}

/// Requests an Attempt at `now` and returns its request number, or the error
/// code Opal refused it with.
pub fn request_attempt(
    env: &mut TestEnv,
    question: &Pubkey,
    signer: &Keypair,
    now: i64,
) -> Result<u32, u32> {
    let result = send_request_attempt(env, question, signer, now);
    match result {
        Ok(transaction) => Ok(get_events::<AttemptRequested>(&transaction)[0].request_number),
        Err(_) => Err(get_error_code(result)),
    }
}

/// Sends a report of either kind through the mock forwarder, and checks that
/// the transaction succeeds, as it does whether Opal accepts or ignores the
/// report.
pub fn deliver_report(
    env: &mut TestEnv,
    question: &Pubkey,
    signer: &Keypair,
    report: Report,
) -> TransactionMetadata {
    let instruction = build_forwarder_report_instruction(
        &signer.pubkey(),
        &MOCK_FORWARDER_STATE,
        question,
        &CONFIGURED_WORKFLOW,
        encode_report(report),
    );
    env.send_transaction(&[instruction], &[signer]).unwrap()
}

/// Sends an Attempt result through the mock forwarder.
pub fn send_report(
    env: &mut TestEnv,
    question: &Pubkey,
    signer: &Keypair,
    request_number: u32,
    answer: u8,
) -> TransactionMetadata {
    let report = Report::AttemptResult {
        request_number,
        answer,
    };
    deliver_report(env, question, signer, report)
}

/// Sends an uncounted-run report through the mock forwarder.
pub fn send_uncounted_run(
    env: &mut TestEnv,
    question: &Pubkey,
    signer: &Keypair,
    request_number: u32,
) -> TransactionMetadata {
    deliver_report(
        env,
        question,
        signer,
        Report::UncountedRun { request_number },
    )
}

/// Requests an Attempt at `now` and reports it at the same time, which counts
/// the Attempt.
pub fn count_attempt(env: &mut TestEnv, question: &Pubkey, signer: &Keypair, now: i64, answer: u8) {
    let request_number = request_attempt(env, question, signer, now).unwrap();
    send_report(env, question, signer, request_number, answer);
}
