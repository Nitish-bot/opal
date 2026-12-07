use {
    crate::{error::OpalError, Finalized, Question, QuestionState},
    anchor_lang::prelude::*,
};

#[derive(Accounts)]
pub struct FinalizeAccountConstraints<'info> {
    #[account(mut)]
    pub question: Account<'info, Question>,
}

/// Records an Answered Question as Resolved once its Review window has ended.
/// The Answer is already final then, so this only updates the stored state.
pub fn handle_finalize(context: Context<FinalizeAccountConstraints>) -> Result<()> {
    let now = Clock::get()?.unix_timestamp;
    let question = &mut context.accounts.question;
    require!(
        question.state == QuestionState::Answered,
        OpalError::QuestionNotAnswered
    );
    require!(question.is_final(now)?, OpalError::ReviewWindowOpen);

    question.state = QuestionState::Resolved;
    emit!(Finalized {
        question: question.key(),
    });
    Ok(())
}
