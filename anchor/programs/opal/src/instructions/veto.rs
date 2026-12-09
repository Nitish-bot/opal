use {
    crate::{error::OpalError, Question, Route, Vetoed, VOID_ANSWER},
    anchor_lang::prelude::*,
};

#[derive(Accounts)]
pub struct VetoAccountConstraints<'info> {
    pub reviewer: Signer<'info>,

    #[account(
        mut,
        constraint = question.route == Route::ReviewedPanel @ OpalError::NotReviewedPanel,
        constraint = question.get_review_settings()?.reviewer == reviewer.key()
            @ OpalError::NotReviewer
    )]
    pub question: Account<'info, Question>,
}

/// Sets a Pending or Answered Question's Answer to Void, final at once.
pub fn handle_veto(context: Context<VetoAccountConstraints>) -> Result<()> {
    let now = Clock::get()?.unix_timestamp;
    let question = &mut context.accounts.question;
    require!(!question.is_final(now), OpalError::AnswerFinal);

    question.post_reviewer_answer(VOID_ANSWER, now);
    emit!(Vetoed {
        question: question.key(),
    });
    Ok(())
}
