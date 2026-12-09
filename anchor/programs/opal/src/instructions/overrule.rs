use {
    crate::{error::OpalError, Overruled, Question, QuestionState, Route},
    anchor_lang::prelude::*,
};

#[derive(Accounts)]
pub struct OverruleAccountConstraints<'info> {
    pub reviewer: Signer<'info>,

    #[account(
        mut,
        constraint = question.route == Route::ReviewedPanel @ OpalError::NotReviewedPanel,
        constraint = question.get_review_settings()?.reviewer == reviewer.key()
            @ OpalError::NotReviewer
    )]
    pub question: Account<'info, Question>,
}

/// Sets an Answered Question's Answer to the Outcome at index `outcome`, final
/// at once.
pub fn handle_overrule(context: Context<OverruleAccountConstraints>, outcome: u8) -> Result<()> {
    let now = Clock::get()?.unix_timestamp;
    let question = &mut context.accounts.question;
    require!(!question.is_final(now), OpalError::AnswerFinal);
    require!(
        question.state == QuestionState::Answered,
        OpalError::QuestionNotAnswered
    );
    require!(
        question.get_review_settings()?.reviewer_can_overrule,
        OpalError::OverruleNotAllowed
    );
    require!(outcome < question.outcome_count, OpalError::InvalidOutcome);

    question.post_reviewer_answer(outcome, now);
    emit!(Overruled {
        question: question.key(),
        outcome,
    });
    Ok(())
}
