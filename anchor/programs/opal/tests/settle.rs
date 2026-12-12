mod common;

use {
    anchor_lang::{
        prelude::Pubkey, solana_program::instruction::Instruction, AnchorDeserialize,
        InstructionData, ToAccountMetas,
    },
    common::{
        attempt::count_attempt,
        attest::attest,
        get_error_code,
        question::{
            add_seconds, create_question, create_yes_no_arguments, create_yes_no_question,
            reviewed_panel, set_up_with_test_caller, trusted_attester, ASK_TIME, SECONDS_PER_HOUR,
            YES,
        },
        TestEnv,
    },
    opal::{Answer, Question, QuestionState, ReviewConfig},
    opal_test_caller::TestCallerError,
    solana_keypair::Keypair,
    solana_signer::Signer,
};

const REVIEW_WINDOW: u64 = 3 * SECONDS_PER_HOUR;

fn answer_not_final() -> Result<Answer, u32> {
    Err(u32::from(TestCallerError::AnswerNotFinal))
}

/// Settles through the test caller at `now`: the Answer it settled on, or the
/// error code it refused with.
fn settle(env: &mut TestEnv, question: &Pubkey, signer: &Keypair, now: i64) -> Result<Answer, u32> {
    env.set_unix_timestamp(now);
    let accounts = opal_test_caller::accounts::SettleAccountConstraints {
        question: *question,
    };
    let data = opal_test_caller::instruction::Settle {}.data();
    let instruction =
        Instruction::new_with_bytes(opal_test_caller::ID, &data, accounts.to_account_metas(None));
    let result = env.send_transaction(&[instruction], &[signer]);
    match result {
        Ok(transaction) => Ok(Answer::try_from_slice(&transaction.return_data.data).unwrap()),
        Err(_) => Err(get_error_code(result)),
    }
}

#[test]
fn integrator_settles_on_an_independent_panel_answer_once_it_is_posted() {
    let mut env = set_up_with_test_caller();
    let question = create_yes_no_question(&mut env, 1);
    let anyone = env.create_funded_keypair();
    assert_eq!(
        settle(&mut env, &question, &anyone, ASK_TIME),
        answer_not_final()
    );

    count_attempt(&mut env, &question, &anyone, ASK_TIME, YES);

    let answer = settle(&mut env, &question, &anyone, ASK_TIME);
    assert_eq!(answer, Ok(Answer::Outcome(YES)));
}

#[test]
fn integrator_settles_on_a_reviewed_panel_answer_once_its_review_window_ends() {
    let mut env = set_up_with_test_caller();
    let route = reviewed_panel(ReviewConfig {
        reviewer: Pubkey::new_unique(),
        reviewer_can_overrule: true,
        review_window: REVIEW_WINDOW,
    });
    let question = create_question(&mut env, 1, create_yes_no_arguments(route));
    let anyone = env.create_funded_keypair();
    assert_eq!(
        settle(&mut env, &question, &anyone, ASK_TIME),
        answer_not_final()
    );

    count_attempt(&mut env, &question, &anyone, ASK_TIME, YES);
    let review_window_end = add_seconds(ASK_TIME, REVIEW_WINDOW);

    let answer = settle(&mut env, &question, &anyone, review_window_end - 1);
    assert_eq!(answer, answer_not_final());
    let answer = settle(&mut env, &question, &anyone, review_window_end);
    assert_eq!(answer, Ok(Answer::Outcome(YES)));
    // Settling doesn't wait for anyone to call `finalize`.
    let stored = env.read_account::<Question>(&question);
    assert_eq!(stored.state, QuestionState::Answered);
}

#[test]
fn integrator_settles_on_a_trusted_attester_void_once_it_is_posted() {
    let mut env = set_up_with_test_caller();
    let attester = env.create_funded_keypair();
    let arguments = create_yes_no_arguments(trusted_attester(attester.pubkey()));
    let question = create_question(&mut env, 1, arguments);
    assert_eq!(
        settle(&mut env, &question, &attester, ASK_TIME),
        answer_not_final()
    );

    attest(&mut env, &question, &attester, Answer::Void, ASK_TIME).unwrap();

    let answer = settle(&mut env, &question, &attester, ASK_TIME);
    assert_eq!(answer, Ok(Answer::Void));
}
