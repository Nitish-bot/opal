use {
    super::TestEnv,
    anchor_lang::{
        prelude::Pubkey, solana_program::instruction::Instruction, InstructionData, ToAccountMetas,
    },
    litesvm::types::TransactionResult,
    solana_keypair::Keypair,
    solana_signer::Signer,
};

pub fn veto(env: &mut TestEnv, question: &Pubkey, signer: &Keypair) -> TransactionResult {
    let accounts = opal::accounts::VetoAccountConstraints {
        reviewer: signer.pubkey(),
        question: *question,
    };
    let data = opal::instruction::Veto {}.data();
    let instruction = Instruction::new_with_bytes(opal::ID, &data, accounts.to_account_metas(None));
    env.send_transaction(&[instruction], &[signer])
}

pub fn overrule(
    env: &mut TestEnv,
    question: &Pubkey,
    signer: &Keypair,
    outcome: u8,
) -> TransactionResult {
    let accounts = opal::accounts::OverruleAccountConstraints {
        reviewer: signer.pubkey(),
        question: *question,
    };
    let data = opal::instruction::Overrule { outcome }.data();
    let instruction = Instruction::new_with_bytes(opal::ID, &data, accounts.to_account_metas(None));
    env.send_transaction(&[instruction], &[signer])
}
