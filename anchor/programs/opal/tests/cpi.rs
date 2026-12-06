mod common;

use {
    anchor_lang::prelude::{AccountMeta, Pubkey},
    common::{
        forwarder::create_mock_forwarder_settings,
        question::{
            build_create_question_instruction, create_payer, create_yes_no_settings,
            get_question_address,
        },
        TestEnv,
    },
    opal::Question,
};

/// The test-only caller program in `programs/opal-test-caller`, which stands in
/// for an Integrator's program.
const CALLER_PROGRAM: Pubkey = anchor_lang::pubkey!("6ZQzy59FijvqXnwkg26gL7NPwjt5ty9wXAtvNj5tHu8");

#[test]
fn integrator_program_creates_a_question_through_a_cpi_signed_by_its_pda() {
    let mut env = TestEnv::new();
    env.svm
        .add_program(
            CALLER_PROGRAM,
            include_bytes!(concat!(
                env!("CARGO_TARGET_TMPDIR"),
                "/../deploy/opal_test_caller.so"
            )),
        )
        .unwrap();
    let settings = create_mock_forwarder_settings(&mut env);
    env.initialize_config(settings);
    let payer = create_payer(&mut env, 0);
    let (caller_pda, _) = Pubkey::find_program_address(&[b"creator"], &CALLER_PROGRAM);
    let id = 7;

    // The caller's instruction has Opal's name, arguments and accounts, with
    // its PDA unsigned as the creator and Opal's program last.
    let mut instruction =
        build_create_question_instruction(&env, &caller_pda, &payer, id, create_yes_no_settings());
    instruction.program_id = CALLER_PROGRAM;
    instruction.accounts[0].is_signer = false;
    instruction
        .accounts
        .push(AccountMeta::new_readonly(opal::ID, false));
    env.send_transaction(&[instruction], &[&payer.keypair])
        .unwrap();

    let question = env.read_account::<Question>(&get_question_address(&caller_pda, id));
    assert_eq!(question.creator, caller_pda);
}
