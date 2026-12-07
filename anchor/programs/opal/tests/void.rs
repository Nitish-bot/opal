mod common;

use {
    anchor_lang::{
        prelude::Pubkey, solana_program::instruction::Instruction, InstructionData, ToAccountMetas,
    },
    common::{
        attempt::{request_attempt, set_up_question, DEADLINE},
        get_error_code, get_events,
        question::ASK_TIME,
    },
    opal::{error::OpalError, Answer, AnswerPosted, Decider, Question, QuestionState},
};

fn build_void_after_deadline_instruction(question: &Pubkey) -> Instruction {
    let accounts = opal::accounts::VoidAfterDeadlineAccountConstraints {
        question: *question,
    };
    let data = opal::instruction::VoidAfterDeadline {}.data();
    Instruction::new_with_bytes(opal::ID, &data, accounts.to_account_metas(None))
}

#[test]
fn anyone_voids_a_pending_question_at_its_deadline() {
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
            answer: Answer::Void,
            decided_by: Decider::DeadlineExceeded,
        }]
    );
    let stored = env.read_account::<Question>(&question);
    assert_eq!(stored.state, QuestionState::Resolved);
    assert_eq!(stored.answer, Some(Answer::Void));
    assert_eq!(stored.decided_by, Some(Decider::DeadlineExceeded));
    assert_eq!(stored.posted_at, Some(DEADLINE));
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
