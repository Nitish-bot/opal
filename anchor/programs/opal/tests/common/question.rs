use {
    super::TestEnv,
    anchor_lang::{
        prelude::Pubkey,
        solana_program::{instruction::Instruction, system_program},
        InstructionData, ToAccountMetas,
    },
    opal::{QuestionSettings, Specification},
    solana_signer::Signer,
};

pub const ASK_TIME: i64 = 1_800_000_000;

pub const SPECIFICATION: Specification = Specification {
    arweave_transaction_id: [7; 32],
    length: 412,
    sha256: [9; 32],
};

pub fn get_question_address(creator: &Pubkey, id: u64) -> Pubkey {
    Pubkey::find_program_address(
        &[opal::QUESTION_SEED, creator.as_ref(), &id.to_le_bytes()],
        &opal::ID,
    )
    .0
}

pub fn create_yes_no_settings() -> QuestionSettings {
    QuestionSettings {
        specification: SPECIFICATION,
        outcome_count: 2,
        ask_time: ASK_TIME,
        deadline: None,
        attempt_interval: None,
        minimum_confidence: None,
        reviewer: None,
        reviewer_can_overrule: false,
        review_window: 0,
    }
}

pub fn build_create_question_instruction(
    creator: &Pubkey,
    payer: &Pubkey,
    id: u64,
    settings: QuestionSettings,
) -> Instruction {
    let accounts = opal::accounts::CreateQuestionAccountConstraints {
        creator: *creator,
        payer: *payer,
        question: get_question_address(creator, id),
        system_program: system_program::ID,
    };
    let data = opal::instruction::CreateQuestion { id, settings }.data();
    Instruction::new_with_bytes(opal::ID, &data, accounts.to_account_metas(None))
}

pub fn build_request_attempt_instruction(question: &Pubkey) -> Instruction {
    let accounts = opal::accounts::RequestAttemptAccountConstraints {
        question: *question,
    };
    let data = opal::instruction::RequestAttempt {}.data();
    Instruction::new_with_bytes(opal::ID, &data, accounts.to_account_metas(None))
}

/// Creates a Yes/No Question with no Reviewer, signed and paid for by a fresh
/// creator, and returns its address.
pub fn create_yes_no_question(env: &mut TestEnv, id: u64) -> Pubkey {
    let creator = env.create_funded_keypair();
    let instruction = build_create_question_instruction(
        &creator.pubkey(),
        &creator.pubkey(),
        id,
        create_yes_no_settings(),
    );
    env.send_transaction(&[instruction], &[&creator]).unwrap();
    get_question_address(&creator.pubkey(), id)
}
