mod common;

use {
    common::{
        attempt::{request_attempt, set_up_question, DEADLINE},
        get_error_code, get_events,
        question::{
            add_seconds, build_void_after_deadline_instruction, create_question, get_test_routes,
            set_up_with_zero_fees, ASK_TIME,
        },
    },
    opal::{error::OpalError, AnswerPosted, Decider, Question, QuestionState, VOID_ANSWER},
};

#[test]
fn anyone_voids_a_pending_independent_panel_question_at_its_deadline() {
    let (mut env, question, anyone) = set_up_question();
    request_attempt(&mut env, &question, &anyone, ASK_TIME).unwrap();

    env.set_unix_timestamp(DEADLINE - 1);
    let result = env.send_transaction(
        &[build_void_after_deadline_instruction(&question)],
        &[&anyone],
    );
    assert_eq!(get_error_code(result), u32::from(OpalError::BeforeDeadline));

    env.set_unix_timestamp(DEADLINE);
    let transaction = env
        .send_transaction(
            &[build_void_after_deadline_instruction(&question)],
            &[&anyone],
        )
        .unwrap();

    assert_eq!(
        get_events::<AnswerPosted>(&transaction),
        vec![AnswerPosted {
            question,
            answer: VOID_ANSWER,
            decided_by: Decider::DeadlineExceeded,
        }]
    );
    let stored = env.read_account::<Question>(&question);
    assert_eq!(stored.state, QuestionState::Resolved);
    assert_eq!(stored.answer, Some(VOID_ANSWER));
    assert_eq!(stored.decided_by, Some(Decider::DeadlineExceeded));
    assert_eq!(stored.posted_at, Some(DEADLINE));
    assert_eq!(stored.final_at, Some(DEADLINE));
    assert_eq!(stored.attempts.requested_at, None);

    let result = env.send_transaction(
        &[build_void_after_deadline_instruction(&question)],
        &[&anyone],
    );
    assert_eq!(
        get_error_code(result),
        u32::from(OpalError::QuestionNotPending)
    );
}

#[test]
fn a_void_at_the_deadline_is_final_when_the_review_window_ends_or_at_once_without_a_review_step() {
    let mut env = set_up_with_zero_fees();
    let anyone = env.create_funded_keypair();
    // Every Question is created before the clock reaches their Ask time.
    let questions: Vec<_> = get_test_routes()
        .into_iter()
        .map(|test_route| {
            let review_window = test_route
                .default_arguments
                .route
                .review_config()
                .map(|review_config| review_config.review_window);
            let question = create_question(&mut env, 1, test_route.default_arguments);
            (test_route.route, question, review_window)
        })
        .collect();

    env.set_unix_timestamp(DEADLINE);
    for (route, question, review_window) in questions {
        env.send_transaction(
            &[build_void_after_deadline_instruction(&question)],
            &[&anyone],
        )
        .unwrap();

        let (state, final_at) = match review_window {
            Some(review_window) => (
                QuestionState::Answered,
                add_seconds(DEADLINE, review_window),
            ),
            None => (QuestionState::Resolved, DEADLINE),
        };
        let stored = env.read_account::<Question>(&question);
        assert_eq!(stored.state, state, "{route:?}");
        assert_eq!(stored.answer, Some(VOID_ANSWER));
        assert_eq!(stored.decided_by, Some(Decider::DeadlineExceeded));
        assert_eq!(stored.posted_at, Some(DEADLINE));
        assert_eq!(stored.final_at, Some(final_at), "{route:?}");
    }
}
