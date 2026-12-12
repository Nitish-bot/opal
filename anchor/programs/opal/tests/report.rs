mod common;

use {
    anchor_lang::{
        error::ErrorCode, prelude::Pubkey, solana_program::instruction::Instruction,
        InstructionData, ToAccountMetas,
    },
    common::{
        attempt::{
            count_attempt, request_attempt, send_report, send_uncounted_run, set_up_question,
            ATTEMPT_INTERVAL, DEADLINE,
        },
        forwarder::{
            build_forwarder_report_instruction, build_report_metadata, create_forwarder_state,
            encode_report, get_forwarder_authority, Workflow, CONFIGURED_WORKFLOW, WORKFLOW_NAME,
            WORKFLOW_OWNER,
        },
        get_config_address, get_error_code, get_events,
        question::{
            create_question, create_yes_no_arguments, set_up_with_zero_fees, trusted_attester,
            ASK_TIME, YES,
        },
        TestEnv, MOCK_FORWARDER_STATE,
    },
    opal::{
        error::OpalError, Answer, AnswerPosted, Decider, Question, QuestionState, Report,
        ReportAccepted, NO_ANSWER, RENEWAL_DELAY,
    },
    solana_keypair::Keypair,
    solana_signer::Signer,
};

const REPORT_TIME: i64 = ASK_TIME + 90;

const NO: u8 = 1;

const YES_FOR_REQUEST_1: Report = Report::AttemptResult {
    request_number: 1,
    answer: YES,
};

/// A Config trusting the mock forwarder, and a Yes/No Question on the
/// Independent panel with an open Attempt request, number 1. Returns the
/// Question's address and a funded transmitter, which pays for reports as
/// CRE's simulator does.
fn set_up_open_request() -> (TestEnv, Pubkey, Keypair) {
    let (mut env, question, transmitter) = set_up_question();
    request_attempt(&mut env, &question, &transmitter, ASK_TIME).unwrap();
    env.set_unix_timestamp(REPORT_TIME);
    (env, question, transmitter)
}

/// Sends a report through the mock forwarder and returns the error code Opal
/// refused it with.
fn send_failing_report(
    env: &mut TestEnv,
    transmitter: &Keypair,
    forwarder_state: &Pubkey,
    question: &Pubkey,
    workflow: &Workflow,
    payload: Vec<u8>,
) -> u32 {
    let instruction = build_forwarder_report_instruction(
        &transmitter.pubkey(),
        forwarder_state,
        question,
        workflow,
        payload,
    );
    get_error_code(env.send_transaction(&[instruction], &[transmitter]))
}

/// Calls `on_report` directly, not through the forwarder, with valid metadata
/// and a valid payload for request 1.
fn build_direct_report_instruction(question: &Pubkey, forwarder_authority: &Pubkey) -> Instruction {
    let accounts = opal::accounts::OnReportAccountConstraints {
        forwarder_state: MOCK_FORWARDER_STATE,
        forwarder_authority: *forwarder_authority,
        question: *question,
        config: get_config_address(),
    };
    let data = opal::instruction::OnReport {
        metadata: build_report_metadata(&CONFIGURED_WORKFLOW),
        report: encode_report(YES_FOR_REQUEST_1),
    }
    .data();
    Instruction::new_with_bytes(opal::ID, &data, accounts.to_account_metas(None))
}

fn assert_still_pending(env: &TestEnv, question: &Pubkey) {
    let stored = env.read_account::<Question>(question);
    assert_eq!(stored.state, QuestionState::Pending);
    assert_eq!(stored.answer, None);
}

/// Sends an Attempt result with an Answer and an uncounted run for
/// `request_number`, and checks that Opal ignores both, as each transaction
/// succeeds without a `ReportAccepted` event.
fn send_ignored_reports(
    env: &mut TestEnv,
    question: &Pubkey,
    transmitter: &Keypair,
    request_number: u32,
) {
    for transaction in [
        send_report(env, question, transmitter, request_number, YES),
        send_uncounted_run(env, question, transmitter, request_number),
    ] {
        assert!(get_events::<ReportAccepted>(&transaction).is_empty());
    }
}

#[test]
fn a_panel_answer_resolves_an_independent_panel_question_at_once() {
    let (mut env, question, transmitter) = set_up_open_request();

    let instruction = build_forwarder_report_instruction(
        &transmitter.pubkey(),
        &MOCK_FORWARDER_STATE,
        &question,
        &CONFIGURED_WORKFLOW,
        encode_report(Report::AttemptResult {
            request_number: 1,
            answer: NO,
        }),
    );
    let transaction = env
        .send_transaction(&[instruction], &[&transmitter])
        .unwrap();

    assert_eq!(
        get_events::<ReportAccepted>(&transaction),
        vec![ReportAccepted {
            question,
            report: Report::AttemptResult {
                request_number: 1,
                answer: NO,
            },
        }]
    );
    assert_eq!(
        get_events::<AnswerPosted>(&transaction),
        vec![AnswerPosted {
            question,
            answer: Answer::Outcome(NO),
            decided_by: Decider::Panel,
        }]
    );
    let stored = env.read_account::<Question>(&question);
    assert_eq!(stored.state, QuestionState::Resolved);
    assert_eq!(stored.answer, Some(Answer::Outcome(NO)));
    assert_eq!(stored.decided_by, Some(Decider::Panel));
    assert_eq!(stored.posted_at, Some(REPORT_TIME));
    assert_eq!(stored.final_at, Some(REPORT_TIME));
    let attempts = stored.attempts.unwrap();
    assert_eq!(attempts.counted, 1);
    assert_eq!(attempts.last_counted_at, Some(REPORT_TIME));
    assert_eq!(attempts.requested_at, None);
}

#[test]
fn reports_through_another_forwarder_state_fail() {
    let (mut env, question, transmitter) = set_up_open_request();
    let other_forwarder_state = create_forwarder_state(&mut env);

    let error_code = send_failing_report(
        &mut env,
        &transmitter,
        &other_forwarder_state,
        &question,
        &CONFIGURED_WORKFLOW,
        encode_report(YES_FOR_REQUEST_1),
    );

    assert_eq!(error_code, u32::from(OpalError::WrongForwarderState));
    assert_still_pending(&env, &question);
}

#[test]
fn reports_signed_by_anyone_but_the_forwarder_authority_fail() {
    let (mut env, question, transmitter) = set_up_open_request();

    let impostor = env.create_funded_keypair();
    let instruction = build_direct_report_instruction(&question, &impostor.pubkey());
    let result = env.send_transaction(&[instruction], &[&transmitter, &impostor]);
    assert_eq!(
        get_error_code(result),
        u32::from(OpalError::WrongForwarderAuthority)
    );

    let mut instruction =
        build_direct_report_instruction(&question, &get_forwarder_authority(&MOCK_FORWARDER_STATE));
    instruction.accounts[1].is_signer = false;
    let result = env.send_transaction(&[instruction], &[&transmitter]);
    assert_eq!(
        get_error_code(result),
        u32::from(ErrorCode::AccountNotSigner)
    );

    assert_still_pending(&env, &question);
}

#[test]
fn reports_from_another_workflow_fail() {
    let (mut env, question, transmitter) = set_up_open_request();

    let other_owner = Workflow {
        owner: [0xbb; 20],
        name: WORKFLOW_NAME,
    };
    let error_code = send_failing_report(
        &mut env,
        &transmitter,
        &MOCK_FORWARDER_STATE,
        &question,
        &other_owner,
        encode_report(YES_FOR_REQUEST_1),
    );
    assert_eq!(error_code, u32::from(OpalError::WrongWorkflowOwner));

    let other_name = Workflow {
        owner: WORKFLOW_OWNER,
        name: *b"0f1e2d3c4b",
    };
    let error_code = send_failing_report(
        &mut env,
        &transmitter,
        &MOCK_FORWARDER_STATE,
        &question,
        &other_name,
        encode_report(YES_FOR_REQUEST_1),
    );
    assert_eq!(error_code, u32::from(OpalError::WrongWorkflowName));

    assert_still_pending(&env, &question);
}

#[test]
fn reports_that_are_not_a_report_fail() {
    let (mut env, question, transmitter) = set_up_open_request();
    let attempt_result = encode_report(YES_FOR_REQUEST_1);
    let uncounted_run = encode_report(Report::UncountedRun { request_number: 1 });
    let unknown_kind = [&[2], &uncounted_run[1..]].concat();

    for report in [
        attempt_result[..attempt_result.len() - 1].to_vec(),
        [attempt_result, vec![0]].concat(),
        [uncounted_run, vec![0]].concat(),
        unknown_kind,
    ] {
        let error_code = send_failing_report(
            &mut env,
            &transmitter,
            &MOCK_FORWARDER_STATE,
            &question,
            &CONFIGURED_WORKFLOW,
            report,
        );
        assert_eq!(error_code, u32::from(OpalError::InvalidReport));
    }

    assert_still_pending(&env, &question);
}

#[test]
fn an_uncounted_run_closes_the_request_without_counting_an_attempt() {
    let (mut env, question, transmitter) = set_up_question();
    count_attempt(&mut env, &question, &transmitter, ASK_TIME, NO_ANSWER);
    let requested_at = ASK_TIME + ATTEMPT_INTERVAL;
    let request_number = request_attempt(&mut env, &question, &transmitter, requested_at).unwrap();

    let transaction = send_uncounted_run(&mut env, &question, &transmitter, request_number);

    assert_eq!(
        get_events::<ReportAccepted>(&transaction),
        vec![ReportAccepted {
            question,
            report: Report::UncountedRun { request_number },
        }]
    );
    assert!(get_events::<AnswerPosted>(&transaction).is_empty());
    assert_still_pending(&env, &question);
    let attempts = env.read_account::<Question>(&question).attempts.unwrap();
    assert_eq!(attempts.counted, 1);
    assert_eq!(attempts.last_counted_at, Some(ASK_TIME));
    assert_eq!(attempts.requested_at, None);
    // Neither the request, which can't be renewed for a minute, nor the
    // Attempt interval, which runs from the counted Attempt, holds back the
    // next request.
    assert_eq!(
        request_attempt(&mut env, &question, &transmitter, requested_at),
        Ok(request_number + 1)
    );
}

#[test]
fn no_answer_and_invalid_index_reports_count_an_attempt_and_leave_the_question_pending() {
    // 2 is the first index past a Yes/No Question's Outcomes; 32 to 254 are past
    // any Question's.
    let invalid_indexes = [2, 32, 254];
    for answer in [&[NO_ANSWER][..], &invalid_indexes].concat() {
        let (mut env, question, transmitter) = set_up_open_request();

        let transaction = send_report(&mut env, &question, &transmitter, 1, answer);

        assert!(get_events::<AnswerPosted>(&transaction).is_empty());
        let attempts = env.read_account::<Question>(&question).attempts.unwrap();
        assert_eq!(attempts.counted, 1);
        assert_eq!(attempts.last_counted_at, Some(REPORT_TIME));
        assert_eq!(attempts.requested_at, None);
        assert_still_pending(&env, &question);
    }
}

#[test]
fn a_third_attempt_without_an_answer_voids_an_independent_panel_question_at_once() {
    let (mut env, question, transmitter) = set_up_open_request();
    send_report(&mut env, &question, &transmitter, 1, NO_ANSWER);
    let second_report_time = REPORT_TIME + ATTEMPT_INTERVAL;
    request_attempt(&mut env, &question, &transmitter, second_report_time).unwrap();
    send_report(&mut env, &question, &transmitter, 2, NO_ANSWER);
    assert_still_pending(&env, &question);

    let third_report_time = second_report_time + ATTEMPT_INTERVAL;
    request_attempt(&mut env, &question, &transmitter, third_report_time).unwrap();
    let transaction = send_report(&mut env, &question, &transmitter, 3, NO_ANSWER);

    assert_eq!(
        get_events::<AnswerPosted>(&transaction),
        vec![AnswerPosted {
            question,
            answer: Answer::Void,
            decided_by: Decider::AttemptsExceeded,
        }]
    );
    let stored = env.read_account::<Question>(&question);
    assert_eq!(stored.state, QuestionState::Resolved);
    assert_eq!(stored.answer, Some(Answer::Void));
    assert_eq!(stored.decided_by, Some(Decider::AttemptsExceeded));
    assert_eq!(stored.posted_at, Some(third_report_time));
    assert_eq!(stored.final_at, Some(third_report_time));
    assert_eq!(stored.attempts.unwrap().counted, 3);
}

#[test]
fn reports_for_another_request_change_nothing() {
    let (mut env, question, transmitter) = set_up_open_request();
    let renewal_time = ASK_TIME + RENEWAL_DELAY;
    request_attempt(&mut env, &question, &transmitter, renewal_time).unwrap();
    let before = env.read_account::<Question>(&question);

    for request_number in [1, 3] {
        send_ignored_reports(&mut env, &question, &transmitter, request_number);
    }

    assert_eq!(env.read_account::<Question>(&question), before);
}

#[test]
fn reports_for_a_question_without_a_panel_step_change_nothing() {
    let mut env = set_up_with_zero_fees();
    let arguments = create_yes_no_arguments(trusted_attester(Pubkey::new_unique()));
    let question = create_question(&mut env, 1, arguments);
    let transmitter = env.create_funded_keypair();
    env.set_unix_timestamp(REPORT_TIME);
    let before = env.read_account::<Question>(&question);

    for request_number in [0, 1] {
        send_ignored_reports(&mut env, &question, &transmitter, request_number);
    }

    assert_eq!(env.read_account::<Question>(&question), before);
}

#[test]
fn a_repeated_no_answer_report_counts_only_one_attempt() {
    let (mut env, question, transmitter) = set_up_open_request();
    send_report(&mut env, &question, &transmitter, 1, NO_ANSWER);
    let before = env.read_account::<Question>(&question);

    send_report(&mut env, &question, &transmitter, 1, NO_ANSWER);

    assert_eq!(env.read_account::<Question>(&question), before);
    assert_eq!(before.attempts.unwrap().counted, 1);
}

#[test]
fn reports_for_a_question_that_is_not_pending_change_nothing() {
    let (mut env, question, transmitter) = set_up_open_request();
    send_report(&mut env, &question, &transmitter, 1, YES);
    let before = env.read_account::<Question>(&question);

    send_ignored_reports(&mut env, &question, &transmitter, 1);

    assert_eq!(env.read_account::<Question>(&question), before);
}

#[test]
fn reports_at_or_after_the_deadline_change_nothing() {
    let (mut env, question, transmitter) = set_up_open_request();
    env.set_unix_timestamp(DEADLINE);
    let before = env.read_account::<Question>(&question);

    send_report(&mut env, &question, &transmitter, 1, NO_ANSWER);
    send_ignored_reports(&mut env, &question, &transmitter, 1);

    assert_eq!(env.read_account::<Question>(&question), before);
}
