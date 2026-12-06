use {
    crate::{error::OpalError, AttemptRequested, Question},
    anchor_lang::prelude::*,
};

#[derive(Accounts)]
pub struct RequestAttemptAccountConstraints<'info> {
    #[account(mut)]
    pub question: Account<'info, Question>,
}

pub fn handle_request_attempt(context: Context<RequestAttemptAccountConstraints>) -> Result<()> {
    let now = Clock::get()?.unix_timestamp;
    let question = &mut context.accounts.question;
    require!(now >= question.ask_time, OpalError::BeforeAskTime);

    question.request_number = question
        .request_number
        .checked_add(1)
        .ok_or(OpalError::TooManyRequests)?;
    question.requested_at = Some(now);

    emit!(AttemptRequested {
        question: question.key(),
        request_number: question.request_number,
    });
    Ok(())
}
