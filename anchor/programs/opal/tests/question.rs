mod common;

use {
    anchor_lang::prelude::Pubkey,
    common::{
        get_error_code, get_events,
        question::{
            build_create_question_instruction, build_request_attempt_instruction,
            build_self_paid_create_question_instruction, create_payer, create_yes_no_question,
            create_yes_no_settings, get_question_address, set_up_with_fee, ASK_TIME, SPECIFICATION,
        },
        TestEnv,
    },
    opal::{error::OpalError, AttemptRequested, Question, QuestionSettings, QuestionState},
    solana_signer::Signer,
};

const SECONDS_PER_HOUR: u64 = 60 * 60;
const SECONDS_PER_DAY: i64 = 24 * 60 * 60;
const MAX_ATTEMPT_INTERVAL: u64 = 10 * 24 * SECONDS_PER_HOUR;
const MAX_REVIEW_WINDOW: u64 = 10 * 24 * SECONDS_PER_HOUR;
const MAX_DEADLINE_AFTER_ASK_TIME: i64 = 100 * 365 * SECONDS_PER_DAY;

#[test]
fn integrator_creates_a_yes_no_question_with_defaults() {
    let mut env = set_up_with_fee(0);
    let creator = env.create_funded_keypair();
    let payer = create_payer(&mut env, 0);
    let id = 42;

    let instruction = build_create_question_instruction(
        &env,
        &creator.pubkey(),
        &payer,
        id,
        create_yes_no_settings(),
    );
    env.send_transaction(&[instruction], &[&payer.keypair, &creator])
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
    let mut env = set_up_with_fee(0);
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

type ChangeSettings = fn(&mut QuestionSettings);

/// Creates a Question with `settings` and returns the error code it was
/// refused with.
fn get_creation_error(env: &mut TestEnv, settings: QuestionSettings) -> u32 {
    let payer = create_payer(env, 0);
    let instruction = build_self_paid_create_question_instruction(env, &payer, 1, settings);
    get_error_code(env.send_transaction(&[instruction], &[&payer.keypair]))
}

#[test]
fn creation_refuses_invalid_settings() {
    let mut env = set_up_with_fee(0);
    let refusals: [(ChangeSettings, OpalError); 15] = [
        (
            |settings| settings.outcome_count = 1,
            OpalError::InvalidOutcomeCount,
        ),
        (
            |settings| settings.outcome_count = 33,
            OpalError::InvalidOutcomeCount,
        ),
        (
            |settings| settings.specification.length = 0,
            OpalError::InvalidSpecificationLength,
        ),
        (
            |settings| settings.specification.length = 16_385,
            OpalError::InvalidSpecificationLength,
        ),
        (
            |settings| settings.deadline = Some(ASK_TIME),
            OpalError::InvalidDeadline,
        ),
        (
            |settings| settings.deadline = Some(ASK_TIME + MAX_DEADLINE_AFTER_ASK_TIME + 1),
            OpalError::InvalidDeadline,
        ),
        (
            |settings| settings.attempt_interval = Some(15 * 60 - 1),
            OpalError::InvalidAttemptInterval,
        ),
        (
            |settings| settings.attempt_interval = Some(MAX_ATTEMPT_INTERVAL + 1),
            OpalError::InvalidAttemptInterval,
        ),
        (
            |settings| settings.minimum_confidence = Some(50),
            OpalError::InvalidMinimumConfidence,
        ),
        (
            |settings| settings.minimum_confidence = Some(101),
            OpalError::InvalidMinimumConfidence,
        ),
        (
            |settings| settings.reviewer_can_overrule = true,
            OpalError::ReviewWithoutReviewer,
        ),
        (
            |settings| settings.review_window = SECONDS_PER_HOUR,
            OpalError::ReviewWithoutReviewer,
        ),
        (
            |settings| settings.reviewer = Some(Pubkey::new_unique()),
            OpalError::InvalidReviewWindow,
        ),
        (
            |settings| {
                settings.reviewer = Some(Pubkey::new_unique());
                settings.reviewer_can_overrule = true;
            },
            OpalError::InvalidReviewWindow,
        ),
        (
            |settings| {
                settings.reviewer = Some(Pubkey::new_unique());
                settings.review_window = MAX_REVIEW_WINDOW + 1;
            },
            OpalError::InvalidReviewWindow,
        ),
    ];
    for (change, error) in refusals {
        let mut settings = create_yes_no_settings();
        change(&mut settings);
        let code = get_creation_error(&mut env, settings.clone());
        assert_eq!(code, u32::from(error), "{settings:?}");
    }
}

#[test]
fn creation_accepts_settings_at_every_limit() {
    let mut env = set_up_with_fee(0);
    let payer = create_payer(&mut env, 0);
    let limits: [ChangeSettings; 9] = [
        |settings| settings.outcome_count = 32,
        |settings| settings.specification.length = 16_384,
        |settings| settings.deadline = Some(ASK_TIME + 1),
        |settings| settings.deadline = Some(ASK_TIME + MAX_DEADLINE_AFTER_ASK_TIME),
        |settings| settings.attempt_interval = Some(15 * 60),
        |settings| settings.attempt_interval = Some(MAX_ATTEMPT_INTERVAL),
        |settings| settings.minimum_confidence = Some(51),
        |settings| {
            settings.minimum_confidence = Some(100);
            settings.reviewer = Some(Pubkey::new_unique());
            settings.reviewer_can_overrule = true;
            settings.review_window = 1;
        },
        |settings| {
            settings.reviewer = Some(Pubkey::new_unique());
            settings.review_window = MAX_REVIEW_WINDOW;
        },
    ];
    for (id, change) in (0..).zip(limits) {
        let mut settings = create_yes_no_settings();
        change(&mut settings);
        let instruction = build_self_paid_create_question_instruction(&env, &payer, id, settings);
        env.send_transaction(&[instruction], &[&payer.keypair])
            .unwrap();
    }
}

/// The most an Integrator's creation transaction can take, leaving the rest
/// of a 1,232-byte legacy transaction for its own instructions.
const MAXIMUM_CREATION_TRANSACTION_SIZE: usize = 700;

#[test]
fn creation_fits_in_700_bytes_of_a_legacy_transaction() {
    let mut env = set_up_with_fee(0);
    let creator = env.create_funded_keypair();
    let payer = create_payer(&mut env, 0);
    // Every optional setting is set, so the instruction is at its largest.
    let settings = QuestionSettings {
        deadline: Some(ASK_TIME + SECONDS_PER_DAY),
        attempt_interval: Some(SECONDS_PER_HOUR),
        minimum_confidence: Some(90),
        reviewer: Some(Pubkey::new_unique()),
        reviewer_can_overrule: true,
        review_window: SECONDS_PER_HOUR,
        ..create_yes_no_settings()
    };
    let instruction =
        build_create_question_instruction(&env, &creator.pubkey(), &payer, 1, settings);

    let transaction = env.build_transaction(&[instruction], &[&payer.keypair, &creator]);

    // A one-byte signature count, the signatures, then the message.
    let size = 1 + 64 * transaction.signatures.len() + transaction.message.serialize().len();
    assert!(size <= MAXIMUM_CREATION_TRANSACTION_SIZE, "{size} bytes");
    env.svm.send_transaction(transaction).unwrap();
}
