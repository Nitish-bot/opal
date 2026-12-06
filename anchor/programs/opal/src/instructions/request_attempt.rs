use {
    crate::{
        error::OpalError, AttemptRequested, Question, QuestionState, MAX_COUNTED_ATTEMPTS,
        REQUEST_LIFETIME,
    },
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
    require!(now < question.deadline, OpalError::AtOrAfterDeadline);
    // Checked before the state: the third counted Attempt always leaves the
    // Question Answered or Resolved, and this names why.
    require!(
        question.counted_attempts < MAX_COUNTED_ATTEMPTS,
        OpalError::NoAttemptsLeft
    );
    require!(
        question.state == QuestionState::Pending,
        OpalError::QuestionNotPending
    );
    if let Some(last_counted_attempt_at) = question.last_counted_attempt_at {
        let attempt_interval =
            i64::try_from(question.attempt_interval).map_err(|_| OpalError::Overflow)?;
        let next_attempt_at = last_counted_attempt_at
            .checked_add(attempt_interval)
            .ok_or(OpalError::Overflow)?;
        require!(now >= next_attempt_at, OpalError::AttemptIntervalNotPassed);
    }
    // A request open for REQUEST_LIFETIME without a report is renewed: it gets
    // a new number, and no Attempt is counted.
    if let Some(requested_at) = question.requested_at {
        let expires_at = requested_at
            .checked_add(REQUEST_LIFETIME)
            .ok_or(OpalError::Overflow)?;
        require!(now >= expires_at, OpalError::RequestStillOpen);
    }

    question.request_number = question
        .request_number
        .checked_add(1)
        .ok_or(OpalError::Overflow)?;
    question.requested_at = Some(now);

    emit!(AttemptRequested {
        question: question.key(),
        request_number: question.request_number,
    });
    Ok(())
}
