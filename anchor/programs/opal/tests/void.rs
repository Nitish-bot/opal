mod common;

use {
    anchor_lang::{
        prelude::Pubkey, solana_program::instruction::Instruction, InstructionData, ToAccountMetas,
    },
    common::{
        forwarder::create_mock_forwarder_settings,
        get_error_code, get_events,
        question::{create_yes_no_question, ASK_TIME},
        TestEnv,
    },
    opal::{
        error::OpalError, Answer, AnswerPosted, Decider, Question, QuestionState,
        DEFAULT_DEADLINE_AFTER_ASK_TIME,
    },
};

const DEADLINE: i64 = ASK_TIME + DEFAULT_DEADLINE_AFTER_ASK_TIME;

fn build_void_after_deadline_instruction(question: &Pubkey) -> Instruction {
    let accounts = opal::accounts::VoidAfterDeadlineAccountConstraints {
        question: *question,
    };
    let data = opal::instruction::VoidAfterDeadline {}.data();
    Instruction::new_with_bytes(opal::ID, &data, accounts.to_account_metas(None))
}

#[test]
fn anyone_voids_a_pending_question_at_its_deadline() {
    let mut env = TestEnv::new();
    let settings = create_mock_forwarder_settings(&mut env);
    env.initialize_config(settings);
    let question = create_yes_no_question(&mut env, 1);
    let anyone = env.create_funded_keypair();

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

    let result = env.send_transaction(
        &[build_void_after_deadline_instruction(&question)],
        &[&anyone],
    );
    assert_eq!(
        get_error_code(result),
        u32::from(OpalError::QuestionNotPending)
    );
}
