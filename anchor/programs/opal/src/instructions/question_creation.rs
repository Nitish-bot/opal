//! What every Route's creation instruction shares: its accounts, the checks
//! on the Question configuration and the Fee.

use {
    crate::{
        error::OpalError, AttestConfig, Config, PanelConfig, Question, QuestionConfig,
        QuestionState, ReviewConfig, Route, ATTEMPT_INTERVAL_RANGE, CONFIG_SEED,
        DEADLINE_AFTER_ASK_TIME_RANGE, DEFAULT_ATTEMPT_INTERVAL, DEFAULT_DEADLINE_AFTER_ASK_TIME,
        DEFAULT_MINIMUM_CONFIDENCE, MINIMUM_CONFIDENCE_RANGE, OUTCOME_COUNT_RANGE, QUESTION_SEED,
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

    #[account(address = config.params.fee_mint)]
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
        address = config.params.treasury,
        token::token_program = token_program
    )]
    pub treasury: InterfaceAccount<'info, TokenAccount>,

    pub token_program: Interface<'info, TokenInterface>,

    pub system_program: Program<'info, System>,
}

/// A Route with its Steps' configurations, as its creation instruction checked
/// them. It stays out of the IDL, so its variants can carry data: see
/// smartcontractkit/cre-cli#649.
pub enum RouteConfig {
    IndependentPanel(PanelConfig),
    ReviewedPanel(PanelConfig, ReviewConfig),
    TrustedAttester(AttestConfig),
}

/// The Panel configuration a Question on a Route with a Panel Step stores: the
/// defaults if the Integrator gives none, or the ones it gives if they are in
/// range.
pub fn get_checked_panel_config(panel_config: Option<PanelConfig>) -> Result<PanelConfig> {
    let panel_config = panel_config.unwrap_or(PanelConfig {
        attempt_interval: DEFAULT_ATTEMPT_INTERVAL,
        minimum_confidence: DEFAULT_MINIMUM_CONFIDENCE,
    });
    require!(
        ATTEMPT_INTERVAL_RANGE.contains(&panel_config.attempt_interval),
        OpalError::InvalidAttemptInterval
    );
    require!(
        MINIMUM_CONFIDENCE_RANGE.contains(&panel_config.minimum_confidence),
        OpalError::InvalidMinimumConfidence
    );
    Ok(panel_config)
}

/// Checks the Question configuration, creates a Pending Question on the Route
/// in `route_config` and charges the Fee.
pub fn create_question(
    context: Context<CreateQuestionAccountConstraints>,
    id: u64,
    question_config: QuestionConfig,
    route_config: RouteConfig,
) -> Result<()> {
    require!(
        OUTCOME_COUNT_RANGE.contains(&question_config.outcome_count),
        OpalError::InvalidOutcomeCount
    );
    require!(
        SPECIFICATION_LENGTH_RANGE.contains(&question_config.specification.length),
        OpalError::InvalidSpecificationLength
    );

    let deadline = match question_config.deadline {
        Some(deadline) => deadline,
        None => question_config
            .ask_time
            .checked_add(DEFAULT_DEADLINE_AFTER_ASK_TIME)
            .ok_or(OpalError::Overflow)?,
    };
    let deadline_after_ask_time = deadline
        .checked_sub(question_config.ask_time)
        .ok_or(OpalError::Overflow)?;
    require!(
        DEADLINE_AFTER_ASK_TIME_RANGE.contains(&deadline_after_ask_time),
        OpalError::InvalidDeadline
    );

    let params = &context.accounts.config.params;
    let (route, fee, panel_config, review_config, attest_config) = match route_config {
        RouteConfig::IndependentPanel(panel_config) => (
            Route::IndependentPanel,
            params.independent_panel_fee,
            Some(panel_config),
            None,
            None,
        ),
        RouteConfig::ReviewedPanel(panel_config, review_config) => (
            Route::ReviewedPanel,
            params.reviewed_panel_fee,
            Some(panel_config),
            Some(review_config),
            None,
        ),
        RouteConfig::TrustedAttester(attest_config) => (
            Route::TrustedAttester,
            params.trusted_attester_fee,
            None,
            None,
            Some(attest_config),
        ),
    };
    context.accounts.question.set_inner(Question {
        creator: context.accounts.creator.key(),
        state: QuestionState::Pending,
        route,
        id,
        specification: question_config.specification,
        outcome_count: question_config.outcome_count,
        ask_time: question_config.ask_time,
        deadline,
        panel_config,
        review_config,
        attest_config,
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

    if fee > 0 {
        let accounts = TransferChecked {
            from: context.accounts.payer_token_account.to_account_info(),
            mint: context.accounts.fee_mint.to_account_info(),
            to: context.accounts.treasury.to_account_info(),
            authority: context.accounts.payer.to_account_info(),
        };
        transfer_checked(
            CpiContext::new(context.accounts.token_program.key(), accounts),
            fee,
            context.accounts.fee_mint.decimals,
        )?;
    }
    Ok(())
}
