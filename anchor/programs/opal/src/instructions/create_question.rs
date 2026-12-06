use {
    crate::{
        error::OpalError, Question, QuestionSettings, QuestionState, DEFAULT_ATTEMPT_INTERVAL,
        DEFAULT_DEADLINE_AFTER_ASK_TIME, DEFAULT_MINIMUM_CONFIDENCE, MINIMUM_ATTEMPT_INTERVAL,
        MINIMUM_CONFIDENCES, OUTCOME_COUNTS, QUESTION_SEED, SPECIFICATION_LENGTHS,
    },
    anchor_lang::prelude::*,
};

#[derive(Accounts)]
#[instruction(id: u64)]
pub struct CreateQuestionAccountConstraints<'info> {
    /// The Integrator's program, a PDA it controls, or any other signer.
    pub creator: Signer<'info>,

    #[account(mut)]
    pub payer: Signer<'info>,

    #[account(
        init,
        payer = payer,
        space = Question::DISCRIMINATOR.len() + Question::INIT_SPACE,
        seeds = [QUESTION_SEED, creator.key().as_ref(), &id.to_le_bytes()],
        bump
    )]
    pub question: Account<'info, Question>,

    pub system_program: Program<'info, System>,
}

pub fn handle_create_question(
    context: Context<CreateQuestionAccountConstraints>,
    id: u64,
    settings: QuestionSettings,
) -> Result<()> {
    require!(
        OUTCOME_COUNTS.contains(&settings.outcome_count),
        OpalError::InvalidOutcomeCount
    );
    require!(
        SPECIFICATION_LENGTHS.contains(&settings.specification.length),
        OpalError::InvalidSpecificationLength
    );

    let deadline = match settings.deadline {
        Some(deadline) => deadline,
        None => settings
            .ask_time
            .checked_add(DEFAULT_DEADLINE_AFTER_ASK_TIME)
            .ok_or(OpalError::Overflow)?,
    };
    require!(
        deadline > settings.ask_time,
        OpalError::DeadlineNotAfterAskTime
    );

    let attempt_interval = settings
        .attempt_interval
        .unwrap_or(DEFAULT_ATTEMPT_INTERVAL);
    require!(
        attempt_interval >= MINIMUM_ATTEMPT_INTERVAL,
        OpalError::AttemptIntervalTooShort
    );

    let minimum_confidence = settings
        .minimum_confidence
        .unwrap_or(DEFAULT_MINIMUM_CONFIDENCE);
    require!(
        MINIMUM_CONFIDENCES.contains(&minimum_confidence),
        OpalError::InvalidMinimumConfidence
    );

    match settings.reviewer {
        Some(_) => require!(settings.review_window > 0, OpalError::ZeroReviewWindow),
        None => require!(
            !settings.reviewer_can_overrule && settings.review_window == 0,
            OpalError::ReviewWithoutReviewer
        ),
    }

    context.accounts.question.set_inner(Question {
        creator: context.accounts.creator.key(),
        state: QuestionState::Pending,
        id,
        specification: settings.specification,
        outcome_count: settings.outcome_count,
        reviewer: settings.reviewer,
        reviewer_can_overrule: settings.reviewer_can_overrule,
        review_window: settings.review_window,
        minimum_confidence,
        ask_time: settings.ask_time,
        deadline,
        attempt_interval,
        counted_attempts: 0,
        request_number: 0,
        requested_at: None,
        last_counted_attempt_at: None,
        answer: None,
        decided_by: None,
        posted_at: None,
        bump: context.bumps.question,
    });
    Ok(())
}
