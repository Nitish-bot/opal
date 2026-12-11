//! What every Route's creation instruction shares: its accounts, the checks
//! on the Question configuration and the Fee its Route's account holds.

use {
    crate::{
        error::OpalError, Config, Question, QuestionConfig, QuestionState, RouteConfig,
        RouteSettings, CONFIG_SEED, DEFAULT_DEADLINE_AFTER_ASK_TIME, MAX_DEADLINE_AFTER_ASK_TIME,
        MAX_OUTCOME_COUNT, MAX_SPECIFICATION_LENGTH, MIN_DEADLINE_AFTER_ASK_TIME,
        MIN_OUTCOME_COUNT, MIN_SPECIFICATION_LENGTH, QUESTION_SEED,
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

    /// The account of the instruction's Route, which holds its Fee. Opal
    /// creates each at the PDA for its Route, so the handler only checks
    /// which Route it is for.
    pub route_settings: Account<'info, RouteSettings>,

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

/// Checks the Question configuration, creates a Pending Question on the Route
/// in `route_config` and charges the Fee.
pub fn create_question(
    context: Context<CreateQuestionAccountConstraints>,
    id: u64,
    question_config: QuestionConfig,
    route_config: RouteConfig,
) -> Result<()> {
    require!(
        (MIN_OUTCOME_COUNT..=MAX_OUTCOME_COUNT).contains(&question_config.outcome_count),
        OpalError::InvalidOutcomeCount
    );
    require!(
        (MIN_SPECIFICATION_LENGTH..=MAX_SPECIFICATION_LENGTH)
            .contains(&question_config.specification.length),
        OpalError::InvalidSpecificationLength
    );
    let now = Clock::get()?.unix_timestamp;
    require!(question_config.ask_time >= now, OpalError::AskTimeInPast);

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
        (MIN_DEADLINE_AFTER_ASK_TIME..=MAX_DEADLINE_AFTER_ASK_TIME)
            .contains(&deadline_after_ask_time),
        OpalError::InvalidDeadline
    );

    let route = route_config.get_route();
    let route_settings = &context.accounts.route_settings;
    require!(route_settings.route == route, OpalError::WrongRouteSettings);
    let fee = route_settings.params.fee;
    let step_configs = route_config.into_step_configs();
    context.accounts.question.set_inner(Question {
        creator: context.accounts.creator.key(),
        state: QuestionState::Pending,
        route,
        id,
        specification: question_config.specification,
        outcome_count: question_config.outcome_count,
        ask_time: question_config.ask_time,
        deadline,
        panel_config: step_configs.panel,
        review_config: step_configs.review,
        attest_config: step_configs.attest,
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
