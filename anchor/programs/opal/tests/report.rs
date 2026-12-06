mod common;

use {
    anchor_lang::{
        error::ErrorCode, prelude::Pubkey, solana_program::instruction::Instruction,
        InstructionData, ToAccountMetas,
    },
    common::{
        forwarder::{
            build_forwarder_report_instruction, build_report_payload, create_forwarder_state,
            create_mock_forwarder_settings, get_forwarder_authority, Workflow, CONFIGURED_WORKFLOW,
            WORKFLOW_NAME, WORKFLOW_OWNER,
        },
        get_config_address, get_error_code, get_events,
        question::{build_request_attempt_instruction, create_yes_no_question, ASK_TIME},
        TestEnv, MOCK_FORWARDER_STATE,
    },
    opal::{error::OpalError, Answer, AnswerPosted, Decider, Question, QuestionState},
    solana_keypair::Keypair,
    solana_signer::Signer,
};

const REPORT_TIME: i64 = ASK_TIME + 90;

const YES: u8 = 0;

/// A Config trusting the mock forwarder, and a Yes/No Question with an open
/// Attempt request, number 1. Returns the Question's address and a funded
/// transmitter, which pays for reports as CRE's simulator does.
fn set_up_open_request() -> (TestEnv, Pubkey, Keypair) {
    let mut env = TestEnv::new();
    let settings = create_mock_forwarder_settings(&mut env);
    env.initialize_config(settings);
    let question = create_yes_no_question(&mut env, 1);
    let transmitter = env.create_funded_keypair();
    env.set_unix_timestamp(ASK_TIME);
    env.send_transaction(
        &[build_request_attempt_instruction(&question)],
        &[&transmitter],
    )
    .unwrap();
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
    let metadata = [[3; 32].as_slice(), &WORKFLOW_NAME, &WORKFLOW_OWNER, &[0, 1]].concat();
    let data = opal::instruction::OnReport {
        metadata,
        report: build_report_payload(1, YES),
    }
    .data();
    Instruction::new_with_bytes(opal::ID, &data, accounts.to_account_metas(None))
}

fn assert_still_pending(env: &TestEnv, question: &Pubkey) {
    let stored = env.read_account::<Question>(question);
    assert_eq!(stored.state, QuestionState::Pending);
    assert_eq!(stored.answer, None);
}

#[test]
fn panel_answer_resolves_a_question_without_a_reviewer() {
    let (mut env, question, transmitter) = set_up_open_request();
    let no = 1;

    let instruction = build_forwarder_report_instruction(
        &transmitter.pubkey(),
        &MOCK_FORWARDER_STATE,
        &question,
        &CONFIGURED_WORKFLOW,
        build_report_payload(1, no),
    );
    let metadata = env
        .send_transaction(&[instruction], &[&transmitter])
        .unwrap();

    assert_eq!(
        get_events::<AnswerPosted>(&metadata),
        vec![AnswerPosted {
            question,
            answer: Answer::Outcome(no),
            decided_by: Decider::Panel,
        }]
    );
    let stored = env.read_account::<Question>(&question);
    assert_eq!(stored.state, QuestionState::Resolved);
    assert_eq!(stored.answer, Some(Answer::Outcome(no)));
    assert_eq!(stored.decided_by, Some(Decider::Panel));
    assert_eq!(stored.posted_at, Some(REPORT_TIME));
    assert_eq!(stored.counted_attempts, 1);
    assert_eq!(stored.last_counted_attempt_at, Some(REPORT_TIME));
    assert_eq!(stored.requested_at, None);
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
        build_report_payload(1, YES),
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
        build_report_payload(1, YES),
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
        build_report_payload(1, YES),
    );
    assert_eq!(error_code, u32::from(OpalError::WrongWorkflowName));

    assert_still_pending(&env, &question);
}

#[test]
fn report_payloads_must_be_exactly_five_bytes() {
    let (mut env, question, transmitter) = set_up_open_request();
    let five_bytes = build_report_payload(1, YES);

    for payload in [five_bytes[..4].to_vec(), [five_bytes, vec![0]].concat()] {
        let error_code = send_failing_report(
            &mut env,
            &transmitter,
            &MOCK_FORWARDER_STATE,
            &question,
            &CONFIGURED_WORKFLOW,
            payload,
        );
        assert_eq!(error_code, u32::from(OpalError::InvalidReportPayload));
    }

    assert_still_pending(&env, &question);
}
