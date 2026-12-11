use {
    crate::{Answer, AttemptRequestResult, AttemptRequested, Decider, Question},
    anchor_lang::prelude::*,
};

#[derive(Accounts)]
pub struct RequestAttemptAccountConstraints<'info> {
    #[account(mut)]
    pub question: Account<'info, Question>,
}

/// Opens an Attempt request, or gives the Question a Void Answer decided by
/// `RequestsExceeded` once it has had every request it gets.
pub fn handle_request_attempt(context: Context<RequestAttemptAccountConstraints>) -> Result<()> {
    let now = Clock::get()?.unix_timestamp;
    let question = &mut context.accounts.question;
    let panel_config = question.get_panel_config()?;
    // Running out of counted Attempts always posts an Answer, so the Pending
    // check also refuses requests after it.
    question.require_open_for_answer(now)?;

    let address = question.key();
    match question.get_attempts_mut()?.request(&panel_config, now)? {
        AttemptRequestResult::Opened(request_number) => emit!(AttemptRequested {
            question: address,
            request_number,
        }),
        AttemptRequestResult::LimitReached => {
            question.post_answer(address, Answer::Void, Decider::RequestsExceeded, now)?
        }
    }
    Ok(())
}
