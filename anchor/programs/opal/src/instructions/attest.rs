use {
    crate::{error::OpalError, Answer, Decider, Question},
    anchor_lang::prelude::*,
};

#[derive(Accounts)]
pub struct AttestAccountConstraints<'info> {
    /// The Question's Attester, which may sign through a CPI.
    pub attester: Signer<'info>,

    #[account(
        mut,
        constraint = question.get_attest_config()?.attester == attester.key()
            @ OpalError::NotAttester
    )]
    pub question: Account<'info, Question>,
}

/// Posts the Attester's Answer, an Outcome or Void, final at once. The
/// Attester can post from the Ask time until just before the Deadline, so it
/// never races `void_after_deadline`.
pub fn handle_attest(context: Context<AttestAccountConstraints>, answer: Answer) -> Result<()> {
    let now = Clock::get()?.unix_timestamp;
    let question = &mut context.accounts.question;
    question.require_open_for_answer(now)?;
    if let Answer::Outcome(outcome) = answer {
        require!(outcome < question.outcome_count, OpalError::InvalidOutcome);
    }

    let address = question.key();
    question.post_answer(address, answer, Decider::Attester, now)
}
