use {
    crate::{error::OpalError, Decider, Question, QuestionState, VOID_ANSWER},
    anchor_lang::prelude::*,
};

#[derive(Accounts)]
pub struct VoidAfterDeadlineAccountConstraints<'info> {
    #[account(mut)]
    pub question: Account<'info, Question>,
}

pub fn handle_void_after_deadline(
    context: Context<VoidAfterDeadlineAccountConstraints>,
) -> Result<()> {
    let now = Clock::get()?.unix_timestamp;
    let question = &mut context.accounts.question;
    require!(
        question.state == QuestionState::Pending,
        OpalError::QuestionNotPending
    );
    require!(now >= question.deadline, OpalError::BeforeDeadline);

    // No request can be answered any more, so none is open.
    question.requested_at = None;
    let address = question.key();
    question.post_answer(address, VOID_ANSWER, Decider::DeadlineExceeded, now)?;
    Ok(())
}
