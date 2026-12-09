//! What every Route's creation instruction shares: its accounts, the checks
//! on the Question settings and the Fee.

use {
    crate::{
        error::OpalError, Config, PanelSettings, Question, QuestionSettings, QuestionState,
        ReviewSettings, Route, ATTEMPT_INTERVAL_RANGE, CONFIG_SEED, DEADLINE_AFTER_ASK_TIME_RANGE,
        DEFAULT_ATTEMPT_INTERVAL, DEFAULT_DEADLINE_AFTER_ASK_TIME, DEFAULT_MINIMUM_CONFIDENCE,
        MINIMUM_CONFIDENCE_RANGE, OUTCOME_COUNT_RANGE, QUESTION_SEED, SPECIFICATION_LENGTH_RANGE,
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

/// The Panel settings a Question on a Panel Route stores: the defaults if the
/// Integrator gives none, or the ones it gives if they are in range.
pub fn get_checked_panel_settings(panel_settings: Option<PanelSettings>) -> Result<PanelSettings> {
    let panel_settings = panel_settings.unwrap_or(PanelSettings {
        attempt_interval: DEFAULT_ATTEMPT_INTERVAL,
        minimum_confidence: DEFAULT_MINIMUM_CONFIDENCE,
    });
    require!(
        ATTEMPT_INTERVAL_RANGE.contains(&panel_settings.attempt_interval),
        OpalError::InvalidAttemptInterval
    );
    require!(
        MINIMUM_CONFIDENCE_RANGE.contains(&panel_settings.minimum_confidence),
        OpalError::InvalidMinimumConfidence
    );
    Ok(panel_settings)
}

/// Checks the Question settings, creates a Pending Question on `route` with
/// its Steps' settings, already checked by the Route's own instruction, and
/// charges the Fee.
pub fn create_question_on_route(
    context: Context<CreateQuestionAccountConstraints>,
    id: u64,
    route: Route,
    question_settings: QuestionSettings,
    panel_settings: Option<PanelSettings>,
    review_settings: Option<ReviewSettings>,
) -> Result<()> {
    require!(
        OUTCOME_COUNT_RANGE.contains(&question_settings.outcome_count),
        OpalError::InvalidOutcomeCount
    );
    require!(
        SPECIFICATION_LENGTH_RANGE.contains(&question_settings.specification.length),
        OpalError::InvalidSpecificationLength
    );

    let deadline = match question_settings.deadline {
        Some(deadline) => deadline,
        None => question_settings
            .ask_time
            .checked_add(DEFAULT_DEADLINE_AFTER_ASK_TIME)
            .ok_or(OpalError::Overflow)?,
    };
    let deadline_after_ask_time = deadline
        .checked_sub(question_settings.ask_time)
        .ok_or(OpalError::Overflow)?;
    require!(
        DEADLINE_AFTER_ASK_TIME_RANGE.contains(&deadline_after_ask_time),
        OpalError::InvalidDeadline
    );

    context.accounts.question.set_inner(Question {
        creator: context.accounts.creator.key(),
        state: QuestionState::Pending,
        route,
        id,
        specification: question_settings.specification,
        outcome_count: question_settings.outcome_count,
        ask_time: question_settings.ask_time,
        deadline,
        panel_settings,
        review_settings,
        counted_attempts: 0,
        request_number: 0,
        requested_at: None,
        last_counted_attempt_at: None,
        answer: None,
        decided_by: None,
        posted_at: None,
        final_at: None,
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
