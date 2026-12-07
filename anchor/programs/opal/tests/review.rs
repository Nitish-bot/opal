#![allow(clippy::result_large_err)]

mod common;

use {
    anchor_lang::{
        prelude::Pubkey, solana_program::instruction::Instruction, InstructionData, ToAccountMetas,
    },
    common::{
        attempt::{
            count_attempt, request_attempt, send_report, ATTEMPT_INTERVAL, DEADLINE, NO_ANSWER,
        },
        get_error_code, get_events,
        question::{
            build_void_after_deadline_instruction, create_question, create_yes_no_settings,
            set_up_with_fee, ASK_TIME,
        },
        TestEnv,
    },
    litesvm::types::TransactionResult,
    opal::{
        error::OpalError, Answer, Decider, Finalized, Overruled, Question, QuestionSettings,
        QuestionState, Vetoed,
    },
    solana_keypair::Keypair,
    solana_signer::Signer,
};

const SECONDS_PER_DAY: u64 = 24 * 60 * 60;

const REVIEW_WINDOW: u64 = 2 * SECONDS_PER_DAY;

/// When the Review window of a Panel Answer posted at the Ask time ends.
const REVIEW_WINDOW_END: i64 = ASK_TIME + REVIEW_WINDOW as i64;

const YES: u8 = 0;

const NO: u8 = 1;

/// A Yes/No Question whose Reviewer can Overrule, with a two-day Review
/// window. Returns its address, the Reviewer and a funded signer that requests
/// Attempts and pays for reports.
fn set_up_reviewed_question() -> (TestEnv, Pubkey, Keypair, Keypair) {
    set_up_question_with_reviewer(true)
}

fn set_up_question_with_reviewer(
    reviewer_can_overrule: bool,
) -> (TestEnv, Pubkey, Keypair, Keypair) {
    let mut env = set_up_with_fee(0);
    let reviewer = env.create_funded_keypair();
    let settings = QuestionSettings {
        reviewer: Some(reviewer.pubkey()),
        reviewer_can_overrule,
        review_window: REVIEW_WINDOW,
        ..create_yes_no_settings()
    };
    let question = create_question(&mut env, 1, settings);
    let anyone = env.create_funded_keypair();
    (env, question, reviewer, anyone)
}

fn veto(env: &mut TestEnv, question: &Pubkey, signer: &Keypair) -> TransactionResult {
    let accounts = opal::accounts::VetoAccountConstraints {
        reviewer: signer.pubkey(),
        question: *question,
    };
    let data = opal::instruction::Veto {}.data();
    let instruction = Instruction::new_with_bytes(opal::ID, &data, accounts.to_account_metas(None));
    env.send_transaction(&[instruction], &[signer])
}

fn overrule(
    env: &mut TestEnv,
    question: &Pubkey,
    signer: &Keypair,
    outcome: u8,
) -> TransactionResult {
    let accounts = opal::accounts::OverruleAccountConstraints {
        reviewer: signer.pubkey(),
        question: *question,
    };
    let data = opal::instruction::Overrule { outcome }.data();
    let instruction = Instruction::new_with_bytes(opal::ID, &data, accounts.to_account_metas(None));
    env.send_transaction(&[instruction], &[signer])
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

fn assert_answer(
    env: &TestEnv,
    question: &Pubkey,
    state: QuestionState,
    answer: Answer,
    decided_by: Decider,
    at: i64,
) {
    let stored = env.read_account::<Question>(question);
    assert_eq!(stored.state, state);
    assert_eq!(stored.answer, Some(answer));
    assert_eq!(stored.decided_by, Some(decided_by));
    assert_eq!(stored.posted_at, Some(at));
}

#[test]
fn every_posted_answer_moves_a_reviewed_question_to_answered() {
    let (mut env, question, _, anyone) = set_up_reviewed_question();
    count_attempt(&mut env, &question, &anyone, ASK_TIME, YES);
    assert_answer(
        &env,
        &question,
        QuestionState::Answered,
        Answer::Outcome(YES),
        Decider::Panel,
        ASK_TIME,
    );

    let (mut env, question, _, anyone) = set_up_reviewed_question();
    for attempt in 0..3 {
        let now = ASK_TIME + attempt * ATTEMPT_INTERVAL;
        count_attempt(&mut env, &question, &anyone, now, NO_ANSWER);
    }
    let third_attempt_time = ASK_TIME + 2 * ATTEMPT_INTERVAL;
    let decider = Decider::AttemptsExceeded;
    assert_answer(
        &env,
        &question,
        QuestionState::Answered,
        Answer::Void,
        decider,
        third_attempt_time,
    );

    let (mut env, question, _, anyone) = set_up_reviewed_question();
    request_attempt(&mut env, &question, &anyone, ASK_TIME).unwrap();
    void_after_deadline(&mut env, &question, &anyone);
    let decider = Decider::DeadlineExceeded;
    assert_answer(
        &env,
        &question,
        QuestionState::Answered,
        Answer::Void,
        decider,
        DEADLINE,
    );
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
    assert_answer(
        &env,
        &question,
        QuestionState::Resolved,
        Answer::Void,
        Decider::Reviewer,
        ASK_TIME,
    );
    let before = env.read_account::<Question>(&question);
    send_report(&mut env, &question, &anyone, request_number, YES);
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

    assert_answer(
        &env,
        &question,
        QuestionState::Resolved,
        Answer::Void,
        Decider::Reviewer,
        veto_time,
    );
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
    let answer = Answer::Outcome(NO);
    assert_answer(
        &env,
        &question,
        QuestionState::Resolved,
        answer,
        Decider::Reviewer,
        overrule_time,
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
    assert_answer(
        &env,
        &question,
        QuestionState::Answered,
        Answer::Outcome(YES),
        Decider::Panel,
        ASK_TIME,
    );
}

#[test]
fn veto_and_overrule_fail_for_anyone_but_the_reviewer_and_once_the_window_ends() {
    let (mut env, question, reviewer, anyone) = set_up_reviewed_question();
    count_attempt(&mut env, &question, &anyone, ASK_TIME, YES);
    let impostor = env.create_funded_keypair();
    let not_reviewer = u32::from(OpalError::NotReviewer);
    assert_eq!(
        get_error_code(veto(&mut env, &question, &impostor)),
        not_reviewer
    );
    let result = overrule(&mut env, &question, &impostor, NO);
    assert_eq!(get_error_code(result), not_reviewer);

    // The stored state still says Answered, but the Answer is final.
    env.set_unix_timestamp(REVIEW_WINDOW_END);
    let answer_final = u32::from(OpalError::AnswerFinal);
    assert_eq!(
        get_error_code(veto(&mut env, &question, &reviewer)),
        answer_final
    );
    let result = overrule(&mut env, &question, &reviewer, NO);
    assert_eq!(get_error_code(result), answer_final);
    assert_answer(
        &env,
        &question,
        QuestionState::Answered,
        Answer::Outcome(YES),
        Decider::Panel,
        ASK_TIME,
    );
}

#[test]
fn anyone_finalizes_an_answered_question_once_its_window_ends() {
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
    let answer = Answer::Outcome(YES);
    assert_answer(
        &env,
        &question,
        QuestionState::Resolved,
        answer,
        Decider::Panel,
        ASK_TIME,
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
    let overrule_time = DEADLINE + REVIEW_WINDOW as i64 - 1;
    env.set_unix_timestamp(overrule_time);

    overrule(&mut env, &question, &reviewer, YES).unwrap();

    let answer = Answer::Outcome(YES);
    assert_answer(
        &env,
        &question,
        QuestionState::Resolved,
        answer,
        Decider::Reviewer,
        overrule_time,
    );
}
