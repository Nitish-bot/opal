mod common;

use {
    anchor_lang::{prelude::Pubkey, AnchorDeserialize, Discriminator, Space},
    common::{
        assert_refused, get_error_code, get_events,
        question::{
            add_seconds, build_create_question_instruction, build_request_attempt_instruction,
            build_self_paid_create_question_instruction, create_payer, create_question,
            create_yes_no_arguments, create_yes_no_question, get_panel_config_mut,
            get_question_address, get_review_config_mut, get_test_routes, reviewed_panel,
            set_up_with_zero_fees, CreationArguments, Step, TestRoute, ASK_TIME, SECONDS_PER_DAY,
            SECONDS_PER_HOUR, SPECIFICATION,
        },
        TestEnv,
    },
    opal::{
        error::OpalError, AttemptRequested, Attempts, PanelConfig, Question, QuestionState,
        ReviewConfig, Route, RouteConfig, DEFAULT_ATTEMPT_INTERVAL, DEFAULT_MINIMUM_CONFIDENCE,
        MAX_ATTEMPT_INTERVAL, MAX_DEADLINE_AFTER_ASK_TIME, MAX_MINIMUM_CONFIDENCE,
        MAX_OUTCOME_COUNT, MAX_REVIEW_WINDOW, MAX_SPECIFICATION_LENGTH, MIN_ATTEMPT_INTERVAL,
        MIN_DEADLINE_AFTER_ASK_TIME, MIN_MINIMUM_CONFIDENCE, MIN_OUTCOME_COUNT, MIN_REVIEW_WINDOW,
        MIN_SPECIFICATION_LENGTH,
    },
    solana_signer::Signer,
};

const DEFAULT_PANEL_CONFIG: PanelConfig = PanelConfig {
    attempt_interval: DEFAULT_ATTEMPT_INTERVAL,
    minimum_confidence: DEFAULT_MINIMUM_CONFIDENCE,
};

#[test]
fn integrator_creates_a_reviewed_panel_question_without_a_panel_config() {
    let mut env = set_up_with_zero_fees();
    let creator = env.create_funded_keypair();
    let payer = create_payer(&mut env, 0);
    let id = 42;
    let review_config = ReviewConfig {
        reviewer: Pubkey::new_unique(),
        reviewer_can_overrule: true,
        review_window: SECONDS_PER_HOUR,
    };

    let instruction = build_create_question_instruction(
        &env,
        &creator.pubkey(),
        &payer,
        id,
        create_yes_no_arguments(reviewed_panel(review_config.clone())),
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
            route: RouteConfig::ReviewedPanel {
                panel: None,
                review: review_config,
            },
            id,
            specification: SPECIFICATION,
            outcome_count: 2,
            ask_time: ASK_TIME,
            deadline: add_seconds(ASK_TIME, 7 * SECONDS_PER_DAY),
            attempts: Some(Attempts::default()),
            answer: None,
            decided_by: None,
            posted_at: None,
            final_at: None,
            bump: question.bump,
        }
    );
}

#[test]
fn creation_on_every_route_stores_its_step_configurations() {
    let mut env = set_up_with_zero_fees();
    for test_route in get_test_routes() {
        let arguments = test_route.largest_arguments.clone();

        let question = create_question(&mut env, 1, arguments.clone());

        let stored = env.read_account::<Question>(&question);
        assert_eq!(stored.state, QuestionState::Pending);
        assert_eq!(stored.route, arguments.route);
        // Indexers filter Questions by Route at this offset, the first byte of
        // the stored `RouteConfig`.
        let data = env.svm.get_account(&question).unwrap().data;
        let route_offset =
            Question::DISCRIMINATOR.len() + Pubkey::INIT_SPACE + QuestionState::INIT_SPACE;
        assert_eq!(
            Route::try_from_slice(&data[route_offset..route_offset + Route::INIT_SPACE]).unwrap(),
            test_route.route
        );
        assert_eq!(Some(stored.deadline), arguments.question_config.deadline);
        assert_eq!(
            stored.attempts,
            test_route.has_step(Step::Panel).then(Attempts::default),
            "{:?}",
            test_route.route
        );
        assert_eq!(stored.final_at, None);
    }
}

#[test]
fn anyone_requests_an_attempt_once_the_ask_time_has_passed() {
    let mut env = set_up_with_zero_fees();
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
    let attempts = env.read_account::<Question>(&question).attempts.unwrap();
    assert_eq!(attempts.request_number, 1);
    assert_eq!(attempts.requested_at, Some(ASK_TIME));
}

type ChangeArguments = fn(&mut CreationArguments);

/// Creates a Question from `arguments` and returns the error code it was
/// refused with.
fn get_creation_error(env: &mut TestEnv, arguments: CreationArguments) -> u32 {
    let payer = create_payer(env, 0);
    let instruction = build_self_paid_create_question_instruction(env, &payer, 1, arguments);
    get_error_code(env.send_transaction(&[instruction], &[&payer.keypair]))
}

/// The changes that apply on `test_route`: those to the Question
/// configuration on every Route, and those to each Step's configuration on a
/// Route with that Step.
fn get_changes_for_route<Change: Copy>(
    test_route: &TestRoute,
    question_config_changes: &[Change],
    step_config_changes: &[(Step, &[Change])],
) -> Vec<Change> {
    let mut changes = question_config_changes.to_vec();
    for (step, step_changes) in step_config_changes {
        if test_route.has_step(*step) {
            changes.extend_from_slice(step_changes);
        }
    }
    changes
}

fn set_panel_config(arguments: &mut CreationArguments, panel_config: PanelConfig) {
    *get_panel_config_mut(&mut arguments.route).unwrap() = Some(panel_config);
}

fn set_review_window(arguments: &mut CreationArguments, review_window: u64) {
    get_review_config_mut(&mut arguments.route)
        .unwrap()
        .review_window = review_window;
}

#[test]
fn creation_on_every_route_refuses_config_out_of_range() {
    let mut env = set_up_with_zero_fees();
    let question_config_refusals: [(ChangeArguments, OpalError); 6] = [
        (
            |arguments| arguments.question_config.outcome_count = MIN_OUTCOME_COUNT - 1,
            OpalError::InvalidOutcomeCount,
        ),
        (
            |arguments| arguments.question_config.outcome_count = MAX_OUTCOME_COUNT + 1,
            OpalError::InvalidOutcomeCount,
        ),
        (
            |arguments| {
                arguments.question_config.specification.length = MIN_SPECIFICATION_LENGTH - 1
            },
            OpalError::InvalidSpecificationLength,
        ),
        (
            |arguments| {
                arguments.question_config.specification.length = MAX_SPECIFICATION_LENGTH + 1
            },
            OpalError::InvalidSpecificationLength,
        ),
        (
            |arguments| {
                arguments.question_config.deadline =
                    Some(ASK_TIME + MIN_DEADLINE_AFTER_ASK_TIME - 1)
            },
            OpalError::InvalidDeadline,
        ),
        (
            |arguments| {
                arguments.question_config.deadline =
                    Some(ASK_TIME + MAX_DEADLINE_AFTER_ASK_TIME + 1)
            },
            OpalError::InvalidDeadline,
        ),
    ];
    // Zero is the least Attempt interval a `u64` holds, so only its maximum
    // can be exceeded.
    let panel_config_refusals: [(ChangeArguments, OpalError); 3] = [
        (
            |arguments| {
                set_panel_config(
                    arguments,
                    PanelConfig {
                        attempt_interval: MAX_ATTEMPT_INTERVAL + 1,
                        ..DEFAULT_PANEL_CONFIG
                    },
                )
            },
            OpalError::InvalidAttemptInterval,
        ),
        (
            |arguments| {
                set_panel_config(
                    arguments,
                    PanelConfig {
                        minimum_confidence: MIN_MINIMUM_CONFIDENCE - 1,
                        ..DEFAULT_PANEL_CONFIG
                    },
                )
            },
            OpalError::InvalidMinimumConfidence,
        ),
        (
            |arguments| {
                set_panel_config(
                    arguments,
                    PanelConfig {
                        minimum_confidence: MAX_MINIMUM_CONFIDENCE + 1,
                        ..DEFAULT_PANEL_CONFIG
                    },
                )
            },
            OpalError::InvalidMinimumConfidence,
        ),
    ];
    // As with the Attempt interval, only the Review window's maximum can be
    // exceeded.
    let review_config_refusals: [(ChangeArguments, OpalError); 1] = [(
        |arguments| set_review_window(arguments, MAX_REVIEW_WINDOW + 1),
        OpalError::InvalidReviewWindow,
    )];
    for test_route in get_test_routes() {
        let refusals = get_changes_for_route(
            &test_route,
            &question_config_refusals,
            &[
                (Step::Panel, &panel_config_refusals),
                (Step::Review, &review_config_refusals),
            ],
        );
        for (change, error) in refusals {
            let mut arguments = test_route.default_arguments.clone();
            change(&mut arguments);
            let code = get_creation_error(&mut env, arguments.clone());
            assert_eq!(code, u32::from(error), "{arguments:?}");
        }
    }
}

#[test]
fn creation_on_every_route_accepts_config_at_every_limit() {
    let mut env = set_up_with_zero_fees();
    let payer = create_payer(&mut env, 0);
    let question_config_limits: [ChangeArguments; 6] = [
        |arguments| arguments.question_config.outcome_count = MIN_OUTCOME_COUNT,
        |arguments| arguments.question_config.outcome_count = MAX_OUTCOME_COUNT,
        |arguments| arguments.question_config.specification.length = MIN_SPECIFICATION_LENGTH,
        |arguments| arguments.question_config.specification.length = MAX_SPECIFICATION_LENGTH,
        |arguments| {
            arguments.question_config.deadline = Some(ASK_TIME + MIN_DEADLINE_AFTER_ASK_TIME)
        },
        |arguments| {
            arguments.question_config.deadline = Some(ASK_TIME + MAX_DEADLINE_AFTER_ASK_TIME)
        },
    ];
    let panel_config_limits: [ChangeArguments; 2] = [
        |arguments| {
            set_panel_config(
                arguments,
                PanelConfig {
                    attempt_interval: MIN_ATTEMPT_INTERVAL,
                    minimum_confidence: MIN_MINIMUM_CONFIDENCE,
                },
            )
        },
        |arguments| {
            set_panel_config(
                arguments,
                PanelConfig {
                    attempt_interval: MAX_ATTEMPT_INTERVAL,
                    minimum_confidence: MAX_MINIMUM_CONFIDENCE,
                },
            )
        },
    ];
    let review_config_limits: [ChangeArguments; 2] = [
        |arguments| set_review_window(arguments, MIN_REVIEW_WINDOW),
        |arguments| set_review_window(arguments, MAX_REVIEW_WINDOW),
    ];
    let mut accepted = Vec::new();
    for test_route in get_test_routes() {
        let limits = get_changes_for_route(
            &test_route,
            &question_config_limits,
            &[
                (Step::Panel, &panel_config_limits),
                (Step::Review, &review_config_limits),
            ],
        );
        for change in limits {
            let mut arguments = test_route.default_arguments.clone();
            change(&mut arguments);
            accepted.push(arguments);
        }
    }

    for (id, arguments) in (0..).zip(accepted) {
        let instruction = build_self_paid_create_question_instruction(&env, &payer, id, arguments);
        env.send_transaction(&[instruction], &[&payer.keypair])
            .unwrap();
    }
}

#[test]
fn creation_on_every_route_refuses_an_ask_time_in_the_past() {
    let mut env = set_up_with_zero_fees();
    let payer = create_payer(&mut env, 0);
    env.set_unix_timestamp(ASK_TIME);

    for (id, test_route) in (0..).zip(get_test_routes()) {
        let mut arguments = test_route.default_arguments;
        arguments.question_config.ask_time = ASK_TIME - 1;
        let instruction =
            build_self_paid_create_question_instruction(&env, &payer, id, arguments.clone());
        assert_refused(
            env.send_transaction(&[instruction], &[&payer.keypair]),
            OpalError::AskTimeInPast,
            test_route.route,
        );

        arguments.question_config.ask_time = ASK_TIME;
        let instruction = build_self_paid_create_question_instruction(&env, &payer, id, arguments);
        env.send_transaction(&[instruction], &[&payer.keypair])
            .unwrap();
    }
}

/// The most an Integrator's creation transaction can take, leaving the rest
/// of a 1,232-byte legacy transaction for its own instructions. AGENTS.md
/// keeps every Route's creation within it, so this test covers every Route.
const MAXIMUM_CREATION_TRANSACTION_SIZE: usize = 700;

#[test]
fn creation_on_every_route_fits_in_700_bytes_of_a_legacy_transaction() {
    let mut env = set_up_with_zero_fees();
    let creator = env.create_funded_keypair();
    let payer = create_payer(&mut env, 0);

    // A separate creator and payer, and every optional field set.
    for (id, test_route) in (1..).zip(get_test_routes()) {
        let instruction = build_create_question_instruction(
            &env,
            &creator.pubkey(),
            &payer,
            id,
            test_route.largest_arguments,
        );

        let transaction = env.build_transaction(&[instruction], &[&payer.keypair, &creator]);

        // A one-byte signature count, the signatures, then the message.
        let size = 1 + 64 * transaction.signatures.len() + transaction.message.serialize().len();
        assert!(
            size <= MAXIMUM_CREATION_TRANSACTION_SIZE,
            "{:?}: {size} bytes",
            test_route.route
        );
        env.svm.send_transaction(transaction).unwrap();
    }
}
