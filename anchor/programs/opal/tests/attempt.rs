mod common;

use {
    common::{
        attempt::{
            count_attempt, request_attempt, set_up_question, ATTEMPT_INTERVAL, DEADLINE, NO_ANSWER,
        },
        question::ASK_TIME,
    },
    opal::{error::OpalError, Question, MAX_COUNTED_ATTEMPTS, REQUEST_LIFETIME},
};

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
fn requests_fail_while_another_is_open_and_renew_after_fifteen_minutes() {
    let (mut env, question, signer) = set_up_question();
    request_attempt(&mut env, &question, &signer, ASK_TIME).unwrap();

    let result = request_attempt(
        &mut env,
        &question,
        &signer,
        ASK_TIME + REQUEST_LIFETIME - 1,
    );
    assert_eq!(result, Err(u32::from(OpalError::RequestStillOpen)));

    let renewed_at = ASK_TIME + REQUEST_LIFETIME;
    assert_eq!(
        request_attempt(&mut env, &question, &signer, renewed_at),
        Ok(2)
    );
    let stored = env.read_account::<Question>(&question);
    assert_eq!(stored.requested_at, Some(renewed_at));
    assert_eq!(stored.counted_attempts, 0);
    assert_eq!(stored.last_counted_attempt_at, None);
}
