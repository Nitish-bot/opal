use {
    crate::{
        error::OpalError, Config, Question, QuestionSettings, QuestionState,
        ATTEMPT_INTERVAL_RANGE, CONFIG_SEED, DEADLINE_AFTER_ASK_TIME_RANGE,
        DEFAULT_ATTEMPT_INTERVAL, DEFAULT_DEADLINE_AFTER_ASK_TIME, DEFAULT_MINIMUM_CONFIDENCE,
        MINIMUM_CONFIDENCE_RANGE, OUTCOME_COUNT_RANGE, QUESTION_SEED, REVIEW_WINDOW_RANGE,
        SPECIFICATION_LENGTH_RANGE,
    },
    anchor_lang::prelude::*,
    anchor_spl::token_interface::{
        transfer_checked, Mint, TokenAccount, TokenInterface, TransferChecked,
    },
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

    #[account(seeds = [CONFIG_SEED], bump = config.bump)]
    pub config: Account<'info, Config>,

    #[account(address = config.settings.fee_mint)]
    pub fee_mint: InterfaceAccount<'info, Mint>,

    #[account(
        mut,
        token::mint = fee_mint,
        token::authority = payer,
        token::token_program = token_program
    )]
    pub payer_token_account: InterfaceAccount<'info, TokenAccount>,

    #[account(
        mut,
        address = config.settings.treasury,
        token::token_program = token_program
    )]
    pub treasury: InterfaceAccount<'info, TokenAccount>,

    pub token_program: Interface<'info, TokenInterface>,

    pub system_program: Program<'info, System>,
}

pub fn handle_create_question(
    context: Context<CreateQuestionAccountConstraints>,
    id: u64,
    settings: QuestionSettings,
) -> Result<()> {
    require!(
        OUTCOME_COUNT_RANGE.contains(&settings.outcome_count),
        OpalError::InvalidOutcomeCount
    );
    require!(
        SPECIFICATION_LENGTH_RANGE.contains(&settings.specification.length),
        OpalError::InvalidSpecificationLength
    );

    let deadline = match settings.deadline {
        Some(deadline) => deadline,
        None => settings
            .ask_time
            .checked_add(DEFAULT_DEADLINE_AFTER_ASK_TIME)
            .ok_or(OpalError::Overflow)?,
    };
    let deadline_after_ask_time = deadline
        .checked_sub(settings.ask_time)
        .ok_or(OpalError::Overflow)?;
    require!(
        DEADLINE_AFTER_ASK_TIME_RANGE.contains(&deadline_after_ask_time),
        OpalError::InvalidDeadline
    );

    let attempt_interval = settings
        .attempt_interval
        .unwrap_or(DEFAULT_ATTEMPT_INTERVAL);
    require!(
        ATTEMPT_INTERVAL_RANGE.contains(&attempt_interval),
        OpalError::InvalidAttemptInterval
    );

    let minimum_confidence = settings
        .minimum_confidence
        .unwrap_or(DEFAULT_MINIMUM_CONFIDENCE);
    require!(
        MINIMUM_CONFIDENCE_RANGE.contains(&minimum_confidence),
        OpalError::InvalidMinimumConfidence
    );

    match settings.reviewer {
        Some(_) => require!(
            REVIEW_WINDOW_RANGE.contains(&settings.review_window),
            OpalError::InvalidReviewWindow
        ),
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

    let fee_amount = context.accounts.config.settings.fee_amount;
    if fee_amount > 0 {
        let accounts = TransferChecked {
            from: context.accounts.payer_token_account.to_account_info(),
            mint: context.accounts.fee_mint.to_account_info(),
            to: context.accounts.treasury.to_account_info(),
            authority: context.accounts.payer.to_account_info(),
        };
        transfer_checked(
            CpiContext::new(context.accounts.token_program.key(), accounts),
            fee_amount,
            context.accounts.fee_mint.decimals,
        )?;
    }
    Ok(())
}
