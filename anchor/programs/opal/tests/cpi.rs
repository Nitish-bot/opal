mod common;

use {
    anchor_lang::{
        prelude::Pubkey,
        solana_program::{instruction::Instruction, system_program},
        InstructionData, ToAccountMetas,
    },
    anchor_spl::token::spl_token,
    common::{
        get_config_address,
        question::{create_payer, create_yes_no_settings, get_question_address, set_up_with_fee},
    },
    opal::Question,
    opal_test_caller::CREATOR_SEED,
    solana_signer::Signer,
};

#[test]
fn integrator_program_creates_a_question_through_a_cpi_signed_by_its_pda() {
    let mut env = set_up_with_fee(0);
    env.svm
        .add_program(
            opal_test_caller::ID,
            include_bytes!(concat!(
                env!("CARGO_TARGET_TMPDIR"),
                "/../deploy/opal_test_caller.so"
            )),
        )
        .unwrap();
    let payer = create_payer(&mut env, 0);
    let (caller_pda, _) = Pubkey::find_program_address(&[CREATOR_SEED], &opal_test_caller::ID);
    let id = 7;
    let config = env.read_config();

    let accounts = opal_test_caller::accounts::CreateQuestionAccountConstraints {
        creator: caller_pda,
        payer: payer.keypair.pubkey(),
        question: get_question_address(&caller_pda, id),
        config: get_config_address(),
        fee_mint: config.fee_mint,
        payer_token_account: payer.token_account,
        treasury: config.treasury,
        token_program: spl_token::ID,
        system_program: system_program::ID,
        opal_program: opal::ID,
    };
    let data = opal_test_caller::instruction::CreateQuestion {
        id,
        settings: create_yes_no_settings(),
    }
    .data();
    let instruction =
        Instruction::new_with_bytes(opal_test_caller::ID, &data, accounts.to_account_metas(None));
    env.send_transaction(&[instruction], &[&payer.keypair])
        .unwrap();

    let question = env.read_account::<Question>(&get_question_address(&caller_pda, id));
    assert_eq!(question.creator, caller_pda);
}
