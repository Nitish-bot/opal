mod common;

use {
    anchor_lang::prelude::Pubkey,
    common::{
        attempt::{
            count_attempt, request_attempt, send_report, set_up_question, ATTEMPT_INTERVAL,
            DEADLINE, NO_ANSWER,
        },
        get_events,
        question::{
            add_seconds, build_request_attempt_instruction, build_void_after_deadline_instruction,
            create_question, create_yes_no_arguments, set_up_with_zero_fees,
            split_test_routes_by_step, RouteArguments, Step, ASK_TIME,
        },
        review::veto,
        TestEnv,
    },
    opal::{
        error::OpalError, AnswerPosted, AttemptRequested, Decider, PanelConfig, Question,
        QuestionState, ReviewConfig, DEFAULT_MINIMUM_CONFIDENCE, MAX_ATTEMPT_REQUESTS,
        MAX_COUNTED_ATTEMPTS, RENEWAL_DELAY, VOID_ANSWER,
    },
    solana_keypair::Keypair,
    solana_signer::Signer,
};

const YES: u8 = 0;

/// Makes every Attempt request a Question gets, renewing each one as soon as
/// it can be renewed, and returns when the next request can be made.
fn use_up_attempt_requests(env: &mut TestEnv, question: &Pubkey, signer: &Keypair) -> i64 {
    let mut now = ASK_TIME;
    for request_number in 1..=MAX_ATTEMPT_REQUESTS {
        assert_eq!(
            request_attempt(env, question, signer, now),
            Ok(request_number)
        );
        now += RENEWAL_DELAY;
    }
    now
}

/// Makes the request after the last one a Question gets at `now`, and returns
/// the Answer it posted.
fn request_past_the_limit(
    env: &mut TestEnv,
    question: &Pubkey,
    signer: &Keypair,
    now: i64,
) -> Vec<AnswerPosted> {
    env.set_unix_timestamp(now);
    let transaction = env
        .send_transaction(&[build_request_attempt_instruction(question)], &[signer])
        .unwrap();
    assert_eq!(get_events::<AttemptRequested>(&transaction), vec![]);
    get_events::<AnswerPosted>(&transaction)
}

#[test]
fn attempts_are_requested_on_every_route_with_a_panel_step_and_refused_on_every_other() {
    let mut env = set_up_with_zero_fees();
    let anyone = env.create_funded_keypair();
    let (with_panel_step, without_panel_step) = split_test_routes_by_step(Step::Panel);
    for test_route in with_panel_step {
        let question = create_question(&mut env, 1, test_route.default_arguments);
        let result = request_attempt(&mut env, &question, &anyone, ASK_TIME);
        assert_eq!(result, Ok(1), "{:?}", test_route.route);
    }
    for test_route in without_panel_step {
        let question = create_question(&mut env, 1, test_route.default_arguments);
        let result = request_attempt(&mut env, &question, &anyone, ASK_TIME);
        assert_eq!(
            result,
            Err(u32::from(OpalError::NoPanelStep)),
            "{:?}",
            test_route.route
        );
    }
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
    let attempts = i64::from(MAX_COUNTED_ATTEMPTS);
    for attempt in 0..attempts {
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
        ASK_TIME + attempts * ATTEMPT_INTERVAL,
    );

    assert_eq!(result, Err(u32::from(OpalError::QuestionNotPending)));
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
fn a_zero_attempt_interval_allows_the_next_request_as_soon_as_an_attempt_is_counted() {
    let mut env = set_up_with_zero_fees();
    let mut arguments = create_yes_no_arguments(RouteArguments::Independent);
    arguments.panel_config = Some(PanelConfig {
        attempt_interval: 0,
        minimum_confidence: DEFAULT_MINIMUM_CONFIDENCE,
    });
    let question = create_question(&mut env, 1, arguments);
    let anyone = env.create_funded_keypair();
    let counted_at = ASK_TIME + 1;

    count_attempt(&mut env, &question, &anyone, counted_at, NO_ANSWER);

    assert_eq!(
        request_attempt(&mut env, &question, &anyone, counted_at),
        Ok(2)
    );
}

#[test]
fn requests_fail_while_another_is_open_and_renew_after_sixty_seconds() {
    let (mut env, question, signer) = set_up_question();
    request_attempt(&mut env, &question, &signer, ASK_TIME).unwrap();

    let result = request_attempt(&mut env, &question, &signer, ASK_TIME + RENEWAL_DELAY - 1);
    assert_eq!(result, Err(u32::from(OpalError::RequestStillOpen)));

    let renewed_at = ASK_TIME + RENEWAL_DELAY;
    assert_eq!(
        request_attempt(&mut env, &question, &signer, renewed_at),
        Ok(2)
    );
    let stored = env.read_account::<Question>(&question);
    assert_eq!(stored.attempts.requested_at, Some(renewed_at));
    assert_eq!(stored.attempts.counted, 0);
    assert_eq!(stored.attempts.last_counted_at, None);
}

#[test]
fn the_request_after_the_limit_voids_an_independent_panel_question_at_once() {
    let (mut env, question, signer) = set_up_question();
    let now = use_up_attempt_requests(&mut env, &question, &signer);

    let posted = request_past_the_limit(&mut env, &question, &signer, now);

    assert_eq!(
        posted,
        vec![AnswerPosted {
            question,
            answer: VOID_ANSWER,
            decided_by: Decider::RequestsExceeded,
        }]
    );
    let stored = env.read_account::<Question>(&question);
    assert_eq!(stored.state, QuestionState::Resolved);
    assert_eq!(stored.answer, Some(VOID_ANSWER));
    assert_eq!(stored.decided_by, Some(Decider::RequestsExceeded));
    assert_eq!(stored.final_at, Some(now));
    assert_eq!(stored.attempts.request_number, MAX_ATTEMPT_REQUESTS);
    assert_eq!(stored.attempts.requested_at, None);
}

#[test]
fn the_request_after_the_limit_leaves_a_reviewed_panel_question_answered_in_its_window() {
    let mut env = set_up_with_zero_fees();
    let review_window = 3_600;
    let route = RouteArguments::Reviewed(ReviewConfig {
        reviewer: Pubkey::new_unique(),
        reviewer_can_overrule: true,
        review_window,
    });
    let question = create_question(&mut env, 1, create_yes_no_arguments(route));
    let signer = env.create_funded_keypair();
    let now = use_up_attempt_requests(&mut env, &question, &signer);

    request_past_the_limit(&mut env, &question, &signer, now);

    let stored = env.read_account::<Question>(&question);
    assert_eq!(stored.state, QuestionState::Answered);
    assert_eq!(stored.answer, Some(VOID_ANSWER));
    assert_eq!(stored.decided_by, Some(Decider::RequestsExceeded));
    assert_eq!(stored.posted_at, Some(now));
    assert_eq!(stored.final_at, Some(add_seconds(now, review_window)));
}

#[test]
fn the_attempt_interval_runs_from_the_last_counted_attempt_only() {
    let (mut env, question, signer) = set_up_question();
    count_attempt(&mut env, &question, &signer, ASK_TIME, NO_ANSWER);
    let requested_at = ASK_TIME + ATTEMPT_INTERVAL;
    request_attempt(&mut env, &question, &signer, requested_at).unwrap();
    // The renewal counts no Attempt, so the interval still runs from the first.
    let renewed_at = requested_at + RENEWAL_DELAY;
    let request_number = request_attempt(&mut env, &question, &signer, renewed_at).unwrap();
    send_report(&mut env, &question, &signer, request_number, NO_ANSWER);

    let next_at = renewed_at + ATTEMPT_INTERVAL;
    assert_eq!(
        request_attempt(&mut env, &question, &signer, next_at - 1),
        Err(u32::from(OpalError::AttemptIntervalNotPassed))
    );
    assert_eq!(
        request_attempt(&mut env, &question, &signer, next_at),
        Ok(request_number + 1)
    );
}

// An Overrule follows a posted Answer, and a Question on the Trusted attester
// gets no Attempt requests, so neither can find a request open.
#[test]
fn no_request_is_left_open_after_any_answer() {
    type PostAnswer = fn(&mut TestEnv, &Pubkey, &Keypair, &Keypair);
    let ways_to_post: [(&str, PostAnswer); 5] = [
        ("the Panel", |env, question, signer, _| {
            count_attempt(env, question, signer, ASK_TIME, YES);
        }),
        (
            "running out of counted Attempts",
            |env, question, signer, _| {
                for attempt in 0..i64::from(MAX_COUNTED_ATTEMPTS) {
                    let now = ASK_TIME + attempt * ATTEMPT_INTERVAL;
                    count_attempt(env, question, signer, now, NO_ANSWER);
                }
            },
        ),
        (
            "running out of Attempt requests",
            |env, question, signer, _| {
                let now = use_up_attempt_requests(env, question, signer);
                request_past_the_limit(env, question, signer, now);
            },
        ),
        ("a Veto", |env, question, signer, reviewer| {
            request_attempt(env, question, signer, ASK_TIME).unwrap();
            veto(env, question, reviewer).unwrap();
        }),
        ("the Deadline", |env, question, signer, _| {
            request_attempt(env, question, signer, DEADLINE - 1).unwrap();
            env.set_unix_timestamp(DEADLINE);
            let instruction = build_void_after_deadline_instruction(question);
            env.send_transaction(&[instruction], &[signer]).unwrap();
        }),
    ];
    for (way, post_answer) in ways_to_post {
        let mut env = set_up_with_zero_fees();
        let reviewer = env.create_funded_keypair();
        let route = RouteArguments::Reviewed(ReviewConfig {
            reviewer: reviewer.pubkey(),
            reviewer_can_overrule: true,
            review_window: 3_600,
        });
        let question = create_question(&mut env, 1, create_yes_no_arguments(route));
        let signer = env.create_funded_keypair();

        post_answer(&mut env, &question, &signer, &reviewer);

        let stored = env.read_account::<Question>(&question);
        assert!(stored.answer.is_some(), "{way}");
        assert_eq!(stored.attempts.requested_at, None, "{way}");
    }
}
