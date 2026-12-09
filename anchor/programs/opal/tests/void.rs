mod common;

use {
    anchor_lang::prelude::Pubkey,
    common::{
        attempt::{request_attempt, set_up_question, DEADLINE},
        get_error_code, get_events,
        question::{
            build_void_after_deadline_instruction, create_question, create_yes_no_arguments,
            set_up_with_zero_fees, trusted_attester, ASK_TIME,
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
    assert_eq!(stored.requested_at, None);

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
fn anyone_voids_a_pending_trusted_attester_question_at_its_deadline_final_at_once() {
    let mut env = set_up_with_zero_fees();
    let arguments = create_yes_no_arguments(trusted_attester(Pubkey::new_unique()));
    let question = create_question(&mut env, 1, arguments);
    let anyone = env.create_funded_keypair();

    env.set_unix_timestamp(DEADLINE);
    env.send_transaction(
        &[build_void_after_deadline_instruction(&question)],
        &[&anyone],
    )
    .unwrap();

    let stored = env.read_account::<Question>(&question);
    assert_eq!(stored.state, QuestionState::Resolved);
    assert_eq!(stored.answer, Some(VOID_ANSWER));
    assert_eq!(stored.decided_by, Some(Decider::DeadlineExceeded));
    assert_eq!(stored.posted_at, Some(DEADLINE));
    assert_eq!(stored.final_at, Some(DEADLINE));
}
