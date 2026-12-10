use {
    crate::{AttemptRequestResult, AttemptRequested, Decider, Question, VOID_ANSWER},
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
    // Only a Route with a Panel Step has Attempts, so this refuses any other.
    let panel_config = question.get_panel_config()?.clone();
    // Running out of counted Attempts always posts an Answer, so the Pending
    // check also refuses requests after it.
    question.require_open_for_answer(now)?;

    let address = question.key();
    match question.attempts.request(&panel_config, now)? {
        AttemptRequestResult::Opened(request_number) => emit!(AttemptRequested {
            question: address,
            request_number,
        }),
        AttemptRequestResult::LimitReached => {
            question.post_answer(address, VOID_ANSWER, Decider::RequestsExceeded, now)?
        }
    }
    Ok(())
}
