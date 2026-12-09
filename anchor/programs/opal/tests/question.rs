mod common;

use {
    anchor_lang::prelude::Pubkey,
    common::{
        get_error_code, get_events,
        question::{
            build_create_question_instruction, build_request_attempt_instruction,
            build_self_paid_create_question_instruction, create_payer, create_question,
            create_yes_no_arguments, create_yes_no_question, get_question_address, set_up_with_fee,
            CreationArguments, PanelRoute, ASK_TIME, SPECIFICATION,
        },
        TestEnv,
    },
    opal::{
        error::OpalError, AttemptRequested, PanelSettings, Question, QuestionState, ReviewSettings,
        Route, DEFAULT_ATTEMPT_INTERVAL, DEFAULT_MINIMUM_CONFIDENCE,
    },
    solana_signer::Signer,
};

const SECONDS_PER_HOUR: u64 = 60 * 60;
const SECONDS_PER_DAY: i64 = 24 * 60 * 60;
const MIN_ATTEMPT_INTERVAL: u64 = 15 * 60;
const MAX_ATTEMPT_INTERVAL: u64 = 10 * 24 * SECONDS_PER_HOUR;
const MAX_REVIEW_WINDOW: u64 = 10 * 24 * SECONDS_PER_HOUR;
const MAX_DEADLINE_AFTER_ASK_TIME: i64 = 100 * 365 * SECONDS_PER_DAY;

const DEFAULT_PANEL_SETTINGS: PanelSettings = PanelSettings {
    attempt_interval: DEFAULT_ATTEMPT_INTERVAL,
    minimum_confidence: DEFAULT_MINIMUM_CONFIDENCE,
};

/// The Reviewed panel, with a Reviewer that can Overrule within
/// `review_window` seconds.
fn reviewed_panel(review_window: u64) -> PanelRoute {
    PanelRoute::Reviewed(ReviewSettings {
        reviewer: Pubkey::new_unique(),
        reviewer_can_overrule: true,
        review_window,
    })
}

fn both_panel_routes() -> [PanelRoute; 2] {
    [PanelRoute::Independent, reviewed_panel(SECONDS_PER_HOUR)]
}

#[test]
fn integrator_creates_an_independent_panel_question_with_the_default_panel_settings() {
    let mut env = set_up_with_fee(0);
    let creator = env.create_funded_keypair();
    let payer = create_payer(&mut env, 0);
    let id = 42;

    let instruction = build_create_question_instruction(
        &env,
        &creator.pubkey(),
        &payer,
        id,
        create_yes_no_arguments(PanelRoute::Independent),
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
            route: Route::IndependentPanel,
            id,
            specification: SPECIFICATION,
            outcome_count: 2,
            ask_time: ASK_TIME,
            deadline: ASK_TIME + 7 * SECONDS_PER_DAY,
            panel_settings: Some(PanelSettings {
                attempt_interval: 12 * SECONDS_PER_HOUR,
                minimum_confidence: 67,
            }),
            review_settings: None,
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
fn integrator_creates_a_reviewed_panel_question_with_the_settings_it_gives() {
    let mut env = set_up_with_fee(0);
    let panel_settings = PanelSettings {
        attempt_interval: SECONDS_PER_HOUR,
        minimum_confidence: 90,
    };
    let review_settings = ReviewSettings {
        reviewer: Pubkey::new_unique(),
        reviewer_can_overrule: true,
        review_window: 2 * SECONDS_PER_HOUR,
    };
    let arguments = CreationArguments {
        panel_settings: Some(panel_settings.clone()),
        ..create_yes_no_arguments(PanelRoute::Reviewed(review_settings.clone()))
    };

    let question = create_question(&mut env, 1, arguments);

    let stored = env.read_account::<Question>(&question);
    assert_eq!(stored.state, QuestionState::Pending);
    assert_eq!(stored.route, Route::ReviewedPanel);
    assert_eq!(stored.panel_settings, Some(panel_settings));
    assert_eq!(stored.review_settings, Some(review_settings));
    assert_eq!(stored.final_at, None);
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

type ChangeArguments = fn(&mut CreationArguments);

fn set_panel_settings(arguments: &mut CreationArguments, panel_settings: PanelSettings) {
    arguments.panel_settings = Some(panel_settings);
}

/// Creates a Question from `arguments` and returns the error code it was
/// refused with.
fn get_creation_error(env: &mut TestEnv, arguments: CreationArguments) -> u32 {
    let payer = create_payer(env, 0);
    let instruction = build_self_paid_create_question_instruction(env, &payer, 1, arguments);
    get_error_code(env.send_transaction(&[instruction], &[&payer.keypair]))
}

#[test]
fn creation_on_either_panel_route_refuses_invalid_settings() {
    let mut env = set_up_with_fee(0);
    let refusals: [(ChangeArguments, OpalError); 10] = [
        (
            |arguments| arguments.question_settings.outcome_count = 1,
            OpalError::InvalidOutcomeCount,
        ),
        (
            |arguments| arguments.question_settings.outcome_count = 33,
            OpalError::InvalidOutcomeCount,
        ),
        (
            |arguments| arguments.question_settings.specification.length = 0,
            OpalError::InvalidSpecificationLength,
        ),
        (
            |arguments| arguments.question_settings.specification.length = 5_001,
            OpalError::InvalidSpecificationLength,
        ),
        (
            |arguments| arguments.question_settings.deadline = Some(ASK_TIME),
            OpalError::InvalidDeadline,
        ),
        (
            |arguments| {
                arguments.question_settings.deadline =
                    Some(ASK_TIME + MAX_DEADLINE_AFTER_ASK_TIME + 1)
            },
            OpalError::InvalidDeadline,
        ),
        (
            |arguments| {
                let attempt_interval = MIN_ATTEMPT_INTERVAL - 1;
                set_panel_settings(
                    arguments,
                    PanelSettings {
                        attempt_interval,
                        ..DEFAULT_PANEL_SETTINGS
                    },
                )
            },
            OpalError::InvalidAttemptInterval,
        ),
        (
            |arguments| {
                let attempt_interval = MAX_ATTEMPT_INTERVAL + 1;
                set_panel_settings(
                    arguments,
                    PanelSettings {
                        attempt_interval,
                        ..DEFAULT_PANEL_SETTINGS
                    },
                )
            },
            OpalError::InvalidAttemptInterval,
        ),
        (
            |arguments| {
                let minimum_confidence = 50;
                set_panel_settings(
                    arguments,
                    PanelSettings {
                        minimum_confidence,
                        ..DEFAULT_PANEL_SETTINGS
                    },
                )
            },
            OpalError::InvalidMinimumConfidence,
        ),
        (
            |arguments| {
                let minimum_confidence = 101;
                set_panel_settings(
                    arguments,
                    PanelSettings {
                        minimum_confidence,
                        ..DEFAULT_PANEL_SETTINGS
                    },
                )
            },
            OpalError::InvalidMinimumConfidence,
        ),
    ];
    for route in both_panel_routes() {
        for (change, error) in refusals {
            let mut arguments = create_yes_no_arguments(route.clone());
            change(&mut arguments);
            let code = get_creation_error(&mut env, arguments.clone());
            assert_eq!(code, u32::from(error), "{arguments:?}");
        }
    }
}

#[test]
fn creation_on_the_reviewed_panel_refuses_a_review_window_out_of_range() {
    let mut env = set_up_with_fee(0);
    for review_window in [0, MAX_REVIEW_WINDOW + 1] {
        let arguments = create_yes_no_arguments(reviewed_panel(review_window));
        let code = get_creation_error(&mut env, arguments);
        assert_eq!(
            code,
            u32::from(OpalError::InvalidReviewWindow),
            "{review_window}"
        );
    }
}

#[test]
fn creation_on_either_panel_route_accepts_settings_at_every_limit() {
    let mut env = set_up_with_fee(0);
    let payer = create_payer(&mut env, 0);
    let limits: [ChangeArguments; 6] = [
        |arguments| arguments.question_settings.outcome_count = 32,
        |arguments| arguments.question_settings.specification.length = 5_000,
        |arguments| arguments.question_settings.deadline = Some(ASK_TIME + 1),
        |arguments| {
            arguments.question_settings.deadline = Some(ASK_TIME + MAX_DEADLINE_AFTER_ASK_TIME)
        },
        |arguments| {
            set_panel_settings(
                arguments,
                PanelSettings {
                    attempt_interval: MIN_ATTEMPT_INTERVAL,
                    minimum_confidence: 51,
                },
            )
        },
        |arguments| {
            set_panel_settings(
                arguments,
                PanelSettings {
                    attempt_interval: MAX_ATTEMPT_INTERVAL,
                    minimum_confidence: 100,
                },
            )
        },
    ];
    let mut accepted = Vec::new();
    for route in both_panel_routes() {
        for change in limits {
            let mut arguments = create_yes_no_arguments(route.clone());
            change(&mut arguments);
            accepted.push(arguments);
        }
    }
    for review_window in [1, MAX_REVIEW_WINDOW] {
        accepted.push(create_yes_no_arguments(reviewed_panel(review_window)));
    }

    for (id, arguments) in (0..).zip(accepted) {
        let instruction = build_self_paid_create_question_instruction(&env, &payer, id, arguments);
        env.send_transaction(&[instruction], &[&payer.keypair])
            .unwrap();
    }
}

/// The most an Integrator's creation transaction can take, leaving the rest
/// of a 1,232-byte legacy transaction for its own instructions.
const MAXIMUM_CREATION_TRANSACTION_SIZE: usize = 700;

#[test]
fn creation_on_the_reviewed_panel_fits_in_700_bytes_of_a_legacy_transaction() {
    let mut env = set_up_with_fee(0);
    let creator = env.create_funded_keypair();
    let payer = create_payer(&mut env, 0);
    // The Reviewed panel's instruction takes the most settings, and every
    // optional one is set, so it is the largest creation instruction.
    let mut arguments = create_yes_no_arguments(reviewed_panel(SECONDS_PER_HOUR));
    arguments.question_settings.deadline = Some(ASK_TIME + SECONDS_PER_DAY);
    arguments.panel_settings = Some(PanelSettings {
        attempt_interval: SECONDS_PER_HOUR,
        minimum_confidence: 90,
    });
    let instruction =
        build_create_question_instruction(&env, &creator.pubkey(), &payer, 1, arguments);

    let transaction = env.build_transaction(&[instruction], &[&payer.keypair, &creator]);

    // A one-byte signature count, the signatures, then the message.
    let size = 1 + 64 * transaction.signatures.len() + transaction.message.serialize().len();
    assert!(size <= MAXIMUM_CREATION_TRANSACTION_SIZE, "{size} bytes");
    env.svm.send_transaction(transaction).unwrap();
}
