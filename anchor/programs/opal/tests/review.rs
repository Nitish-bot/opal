#![allow(clippy::result_large_err)]

mod common;

use {
    anchor_lang::{
        prelude::Pubkey, solana_program::instruction::Instruction, InstructionData, ToAccountMetas,
    },
    common::{
        assert_refused,
        attempt::{
            count_attempt, request_attempt, send_attempt_result, ATTEMPT_INTERVAL, DEADLINE,
        },
        get_error_code, get_events,
        question::{
            add_seconds, build_void_after_deadline_instruction, create_question,
            create_yes_no_arguments, get_review_config_mut, reviewed_panel, set_up_with_zero_fees,
            split_test_routes_by_step, Step, ASK_TIME, SECONDS_PER_DAY, YES,
        },
        review::{overrule, veto},
        TestEnv,
    },
    litesvm::types::TransactionResult,
    opal::{
        error::OpalError, Answer, Decider, Finalized, Overruled, Question, QuestionState,
        ReviewConfig, Vetoed, NO_ANSWER,
    },
    solana_keypair::Keypair,
    solana_signer::Signer,
};

const REVIEW_WINDOW: u64 = 2 * SECONDS_PER_DAY;

/// When the Review window of a Panel Answer posted at the Ask time ends.
const REVIEW_WINDOW_END: i64 = add_seconds(ASK_TIME, REVIEW_WINDOW);

const NO: u8 = 1;

/// A Yes/No Question on the Reviewed panel whose Reviewer can Overrule, with
/// a two-day Review window. Returns its address, the Reviewer and a funded
/// signer that requests Attempts and pays for reports.
fn set_up_reviewed_question() -> (TestEnv, Pubkey, Keypair, Keypair) {
    set_up_question_with_reviewer(true)
}

fn set_up_question_with_reviewer(
    reviewer_can_overrule: bool,
) -> (TestEnv, Pubkey, Keypair, Keypair) {
    let mut env = set_up_with_zero_fees();
    let reviewer = env.create_funded_keypair();
    let route = reviewed_panel(ReviewConfig {
        reviewer: reviewer.pubkey(),
        reviewer_can_overrule,
        review_window: REVIEW_WINDOW,
    });
    let question = create_question(&mut env, 1, create_yes_no_arguments(route));
    let anyone = env.create_funded_keypair();
    (env, question, reviewer, anyone)
}

fn finalize(env: &mut TestEnv, question: &Pubkey, signer: &Keypair) -> TransactionResult {
    let accounts = opal::accounts::FinalizeAccountConstraints {
        question: *question,
    };
    let data = opal::instruction::Finalize {}.data();
    let instruction = Instruction::new_with_bytes(opal::ID, &data, accounts.to_account_metas(None));
    env.send_transaction(&[instruction], &[signer])
}

/// Gives a Pending Question a Void Answer at its Deadline.
fn void_after_deadline(env: &mut TestEnv, question: &Pubkey, anyone: &Keypair) {
    env.set_unix_timestamp(DEADLINE);
    let instruction = build_void_after_deadline_instruction(question);
    env.send_transaction(&[instruction], &[anyone]).unwrap();
}

/// The Answer a test expects a Question to hold.
struct ExpectedAnswer {
    state: QuestionState,
    answer: Answer,
    decided_by: Decider,
    posted_at: i64,
    final_at: i64,
}

fn assert_answer(env: &TestEnv, question: &Pubkey, expected: ExpectedAnswer) {
    let stored = env.read_account::<Question>(question);
    assert_eq!(stored.state, expected.state);
    assert_eq!(stored.answer, Some(expected.answer));
    assert_eq!(stored.decided_by, Some(expected.decided_by));
    assert_eq!(stored.posted_at, Some(expected.posted_at));
    assert_eq!(stored.final_at, Some(expected.final_at));
}

/// What a Reviewer's Veto or Overrule at `at` leaves: the Question Resolved,
/// final at once.
fn reviewer_answer(answer: Answer, at: i64) -> ExpectedAnswer {
    ExpectedAnswer {
        state: QuestionState::Resolved,
        answer,
        decided_by: Decider::Reviewer,
        posted_at: at,
        final_at: at,
    }
}

#[test]
fn every_posted_answer_moves_a_reviewed_panel_question_to_answered_until_its_window_ends() {
    let (mut env, question, _, anyone) = set_up_reviewed_question();
    count_attempt(&mut env, &question, &anyone, ASK_TIME, YES);
    assert_answer(
        &env,
        &question,
        ExpectedAnswer {
            state: QuestionState::Answered,
            answer: Answer::Outcome(YES),
            decided_by: Decider::Panel,
            posted_at: ASK_TIME,
            final_at: REVIEW_WINDOW_END,
        },
    );

    let (mut env, question, _, anyone) = set_up_reviewed_question();
    for attempt in 0..3 {
        let now = ASK_TIME + attempt * ATTEMPT_INTERVAL;
        count_attempt(&mut env, &question, &anyone, now, NO_ANSWER);
    }
    let third_attempt_time = ASK_TIME + 2 * ATTEMPT_INTERVAL;
    assert_answer(
        &env,
        &question,
        ExpectedAnswer {
            state: QuestionState::Answered,
            answer: Answer::Void,
            decided_by: Decider::AttemptsExceeded,
            posted_at: third_attempt_time,
            final_at: add_seconds(third_attempt_time, REVIEW_WINDOW),
        },
    );
}

#[test]
fn a_zero_review_window_makes_a_panel_answer_final_when_it_is_posted() {
    let mut env = set_up_with_zero_fees();
    let reviewer = env.create_funded_keypair();
    let route = reviewed_panel(ReviewConfig {
        reviewer: reviewer.pubkey(),
        reviewer_can_overrule: true,
        review_window: 0,
    });
    let question = create_question(&mut env, 1, create_yes_no_arguments(route));
    let anyone = env.create_funded_keypair();
    let posted_at = ASK_TIME + 1;

    count_attempt(&mut env, &question, &anyone, posted_at, YES);

    assert_answer(
        &env,
        &question,
        ExpectedAnswer {
            state: QuestionState::Answered,
            answer: Answer::Outcome(YES),
            decided_by: Decider::Panel,
            posted_at,
            final_at: posted_at,
        },
    );
    assert_eq!(
        get_error_code(veto(&mut env, &question, &reviewer)),
        u32::from(OpalError::AnswerFinal)
    );
    finalize(&mut env, &question, &anyone).unwrap();
}

#[test]
fn a_veto_of_a_pending_question_is_final_and_a_later_report_changes_nothing() {
    let (mut env, question, reviewer, anyone) = set_up_reviewed_question();
    let request_number = request_attempt(&mut env, &question, &anyone, ASK_TIME).unwrap();

    let transaction = veto(&mut env, &question, &reviewer).unwrap();

    assert_eq!(
        get_events::<Vetoed>(&transaction),
        vec![Vetoed { question }]
    );
    assert_answer(&env, &question, reviewer_answer(Answer::Void, ASK_TIME));
    let before = env.read_account::<Question>(&question);
    send_attempt_result(&mut env, &question, &anyone, request_number, YES);
    let answer_final = u32::from(OpalError::AnswerFinal);
    let result = veto(&mut env, &question, &reviewer);
    assert_eq!(get_error_code(result), answer_final);
    let result = overrule(&mut env, &question, &reviewer, YES);
    assert_eq!(get_error_code(result), answer_final);
    assert_eq!(env.read_account::<Question>(&question), before);
}

#[test]
fn reviewer_vetoes_an_answered_question() {
    let (mut env, question, reviewer, anyone) = set_up_reviewed_question();
    count_attempt(&mut env, &question, &anyone, ASK_TIME, YES);
    let veto_time = REVIEW_WINDOW_END - 1;
    env.set_unix_timestamp(veto_time);

    veto(&mut env, &question, &reviewer).unwrap();

    assert_answer(&env, &question, reviewer_answer(Answer::Void, veto_time));
}

#[test]
fn reviewer_overrules_an_answered_question() {
    let (mut env, question, reviewer, anyone) = set_up_reviewed_question();
    count_attempt(&mut env, &question, &anyone, ASK_TIME, YES);
    let overrule_time = REVIEW_WINDOW_END - 1;
    env.set_unix_timestamp(overrule_time);

    let transaction = overrule(&mut env, &question, &reviewer, NO).unwrap();

    assert_eq!(
        get_events::<Overruled>(&transaction),
        vec![Overruled {
            question,
            outcome: NO
        }]
    );
    assert_answer(
        &env,
        &question,
        reviewer_answer(Answer::Outcome(NO), overrule_time),
    );
}

#[test]
fn overrule_fails_without_permission_for_a_missing_outcome_and_while_pending() {
    let (mut env, question, reviewer, anyone) = set_up_question_with_reviewer(false);
    count_attempt(&mut env, &question, &anyone, ASK_TIME, YES);
    let result = overrule(&mut env, &question, &reviewer, NO);
    assert_eq!(
        get_error_code(result),
        u32::from(OpalError::OverruleNotAllowed)
    );

    let (mut env, question, reviewer, anyone) = set_up_reviewed_question();
    let result = overrule(&mut env, &question, &reviewer, NO);
    assert_eq!(
        get_error_code(result),
        u32::from(OpalError::QuestionNotAnswered)
    );

    count_attempt(&mut env, &question, &anyone, ASK_TIME, YES);
    // 2 is the first index past a Yes/No Question's Outcomes.
    let result = overrule(&mut env, &question, &reviewer, 2);
    assert_eq!(get_error_code(result), u32::from(OpalError::InvalidOutcome));
    assert_eq!(
        env.read_account::<Question>(&question).decided_by,
        Some(Decider::Panel)
    );
}

#[test]
fn only_the_reviewer_vetoes_or_overrules_on_every_route_with_a_review_step() {
    let mut env = set_up_with_zero_fees();
    let impostor = env.create_funded_keypair();
    let (with_review_step, _) = split_test_routes_by_step(Step::Review);
    for test_route in with_review_step {
        let reviewer = env.create_funded_keypair();
        let mut arguments = test_route.default_arguments;
        get_review_config_mut(&mut arguments.route)
            .unwrap()
            .reviewer = reviewer.pubkey();
        let question = create_question(&mut env, 1, arguments);
        env.set_unix_timestamp(ASK_TIME);

        let result = veto(&mut env, &question, &impostor);
        assert_refused(result, OpalError::NotReviewer, test_route.route);
        let result = overrule(&mut env, &question, &impostor, NO);
        assert_refused(result, OpalError::NotReviewer, test_route.route);
        veto(&mut env, &question, &reviewer).unwrap();
        assert_answer(&env, &question, reviewer_answer(Answer::Void, ASK_TIME));
    }
}

#[test]
fn veto_and_overrule_fail_on_every_route_without_a_review_step() {
    let mut env = set_up_with_zero_fees();
    let anyone = env.create_funded_keypair();
    let (_, without_review_step) = split_test_routes_by_step(Step::Review);
    for test_route in without_review_step {
        let question = create_question(&mut env, 1, test_route.default_arguments);

        let result = veto(&mut env, &question, &anyone);
        assert_refused(result, OpalError::NoReviewStep, test_route.route);
        let result = overrule(&mut env, &question, &anyone, NO);
        assert_refused(result, OpalError::NoReviewStep, test_route.route);
    }
}

#[test]
fn veto_and_overrule_fail_once_final_at_has_passed() {
    let (mut env, question, reviewer, anyone) = set_up_reviewed_question();
    count_attempt(&mut env, &question, &anyone, ASK_TIME, YES);

    // The stored state still says Answered, but `final_at` has passed.
    env.set_unix_timestamp(REVIEW_WINDOW_END);
    let answer_final = u32::from(OpalError::AnswerFinal);
    assert_eq!(
        get_error_code(veto(&mut env, &question, &reviewer)),
        answer_final
    );
    let result = overrule(&mut env, &question, &reviewer, NO);
    assert_eq!(get_error_code(result), answer_final);
    assert_eq!(
        env.read_account::<Question>(&question).state,
        QuestionState::Answered
    );
}

#[test]
fn anyone_finalizes_an_answered_question_once_final_at_has_passed() {
    let (mut env, question, _, anyone) = set_up_reviewed_question();
    count_attempt(&mut env, &question, &anyone, ASK_TIME, YES);

    env.set_unix_timestamp(REVIEW_WINDOW_END - 1);
    let result = finalize(&mut env, &question, &anyone);
    assert_eq!(
        get_error_code(result),
        u32::from(OpalError::ReviewWindowOpen)
    );

    env.set_unix_timestamp(REVIEW_WINDOW_END);
    let transaction = finalize(&mut env, &question, &anyone).unwrap();

    assert_eq!(
        get_events::<Finalized>(&transaction),
        vec![Finalized { question }]
    );
    assert_answer(
        &env,
        &question,
        ExpectedAnswer {
            state: QuestionState::Resolved,
            answer: Answer::Outcome(YES),
            decided_by: Decider::Panel,
            posted_at: ASK_TIME,
            final_at: REVIEW_WINDOW_END,
        },
    );
    let result = finalize(&mut env, &question, &anyone);
    assert_eq!(
        get_error_code(result),
        u32::from(OpalError::QuestionNotAnswered)
    );
}

#[test]
fn a_void_answer_after_the_deadline_can_be_overruled_in_its_window() {
    let (mut env, question, reviewer, anyone) = set_up_reviewed_question();
    void_after_deadline(&mut env, &question, &anyone);
    let overrule_time = add_seconds(DEADLINE, REVIEW_WINDOW) - 1;
    env.set_unix_timestamp(overrule_time);

    overrule(&mut env, &question, &reviewer, YES).unwrap();

    assert_answer(
        &env,
        &question,
        reviewer_answer(Answer::Outcome(YES), overrule_time),
    );
}
