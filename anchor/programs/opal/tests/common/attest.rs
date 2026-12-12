use {
    super::TestEnv,
    anchor_lang::{
        prelude::Pubkey, solana_program::instruction::Instruction, InstructionData, ToAccountMetas,
    },
    litesvm::types::TransactionResult,
    opal::Answer,
    solana_keypair::Keypair,
    solana_signer::Signer,
};

/// Sends `attest` for `answer` at `now`, signed by `signer`.
pub fn attest(
    env: &mut TestEnv,
    question: &Pubkey,
    signer: &Keypair,
    answer: Answer,
    now: i64,
) -> TransactionResult {
    env.set_unix_timestamp(now);
    let accounts = opal::accounts::AttestAccountConstraints {
        attester: signer.pubkey(),
        question: *question,
    };
    let data = opal::instruction::Attest { answer }.data();
    let instruction = Instruction::new_with_bytes(opal::ID, &data, accounts.to_account_metas(None));
    env.send_transaction(&[instruction], &[signer])
}
