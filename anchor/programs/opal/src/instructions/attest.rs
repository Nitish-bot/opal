use {
    crate::{error::OpalError, Decider, Question, QuestionState, Route, VOID_ANSWER},
    anchor_lang::prelude::*,
};

#[derive(Accounts)]
pub struct AttestAccountConstraints<'info> {
    /// The Question's Attester, which may sign through a CPI.
    pub attester: Signer<'info>,

    #[account(
        mut,
        constraint = question.route == Route::TrustedAttester @ OpalError::NotTrustedAttester,
        constraint = question.get_attest_config()?.attester == attester.key()
            @ OpalError::NotAttester
    )]
    pub question: Account<'info, Question>,
}

/// Posts the Attester's Answer, the Outcome at index `answer` or Void for
/// `VOID_ANSWER`, final at once. The Attester can post from the Ask time
/// until just before the Deadline, so it never races `void_after_deadline`.
// TODO(jewl-labs/opal#97): `answer` would read better as an enum with an
// `Outcome(u8)` variant, but `cre generate-bindings solana` refuses an IDL
// with an enum whose variants carry data: smartcontractkit/cre-cli#649.
pub fn handle_attest(context: Context<AttestAccountConstraints>, answer: u8) -> Result<()> {
    let now = Clock::get()?.unix_timestamp;
    let question = &mut context.accounts.question;
    require!(now >= question.ask_time, OpalError::BeforeAskTime);
    require!(now < question.deadline, OpalError::AtOrAfterDeadline);
    require!(
        question.state == QuestionState::Pending,
        OpalError::QuestionNotPending
    );
    require!(
        answer < question.outcome_count || answer == VOID_ANSWER,
        OpalError::InvalidOutcome
    );

    let address = question.key();
    question.post_answer(address, answer, Decider::Attester, now)
}
