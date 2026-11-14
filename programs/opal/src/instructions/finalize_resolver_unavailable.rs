use crate::{
    constants::{
        ASSERTION_SEED, ASSERTION_STATE_PENDING_LLM, ASSERTION_STATE_RESOLVER_UNAVAILABLE,
        BOND_VAULT_SEED, LLM_DISPUTE_SEED, LLM_ROUND_SEED, PROTOCOL_CONFIG_SEED,
    },
    errors::OpalError,
    settlement::{settle, PayoutAccounts, Positions, Settlement},
    state::{AssertionAccount, LlmDisputeAccount, LlmResolutionRound, ProtocolConfig},
};
use anchor_lang::prelude::*;
use anchor_spl::token::{Mint, Token, TokenAccount};

#[derive(Accounts)]
pub struct FinalizeResolverUnavailable<'info> {
    pub finalizer: Signer<'info>,

    #[account(
        seeds = [PROTOCOL_CONFIG_SEED],
        bump,
    )]
    pub protocol_config: AccountLoader<'info, ProtocolConfig>,

    pub usdc_mint: Account<'info, Mint>,

    #[account(mut)]
    pub assertion: AccountLoader<'info, AssertionAccount>,

    #[account(
        seeds = [LLM_DISPUTE_SEED, assertion.key().as_ref()],
        bump = llm_dispute.load()?.bump,
    )]
    pub llm_dispute: AccountLoader<'info, LlmDisputeAccount>,

    #[account(
        seeds = [LLM_ROUND_SEED, assertion.key().as_ref()],
        bump = llm_resolution_round.load()?.bump,
    )]
    pub llm_resolution_round: AccountLoader<'info, LlmResolutionRound>,

    #[account(
        mut,
        seeds = [BOND_VAULT_SEED, assertion.key().as_ref()],
        bump,
        token::mint = usdc_mint,
        token::authority = assertion,
    )]
    pub bond_vault: Account<'info, TokenAccount>,

    #[account(
        mut,
        token::mint = usdc_mint,
    )]
    pub asserter_usdc: Account<'info, TokenAccount>,

    // `dup` lets the asserter also be the disputer: see finalize_llm_resolution.rs.
    #[account(
        mut,
        dup,
        token::mint = usdc_mint,
    )]
    pub llm_disputer_usdc: Account<'info, TokenAccount>,

    // Read-only: a resolver timeout never pays the treasury, but `settle` still checks the
    // key. Read-only fields are outside Anchor's duplicate-mutable check, so no `dup`.
    #[account(
        token::mint = usdc_mint,
    )]
    pub treasury_usdc: Account<'info, TokenAccount>,

    pub token_program: Program<'info, Token>,
}

// A resolver timeout refunds every bond in full; the treasury leg is zero.
pub fn handler(ctx: Context<FinalizeResolverUnavailable>) -> Result<()> {
    let now = Clock::get()?.unix_timestamp;

    let assertion = ctx.accounts.assertion.load()?;
    let llm_dispute = ctx.accounts.llm_dispute.load()?;
    let llm_round = ctx.accounts.llm_resolution_round.load()?;
    let protocol_config = ctx.accounts.protocol_config.load()?;

    require!(
        assertion.state == ASSERTION_STATE_PENDING_LLM,
        OpalError::InvalidState
    );
    require!(
        now >= llm_round.resolver_deadline,
        OpalError::DeadlineNotReached
    );

    let positions = Positions {
        asserter: assertion.asserter,
        asserter_bond: assertion.assertion_bond_amount_usdc,
        llm_disputer: Some((llm_dispute.disputer, llm_dispute.bond_amount_usdc)),
    };
    let treasury_bps = protocol_config.losing_bond_treasury_bps;
    let treasury = protocol_config.treasury;
    let asserter = assertion.asserter;
    let nonce = assertion.nonce.to_le_bytes();
    let bump = assertion.bump;
    drop(assertion);
    drop(llm_dispute);
    drop(llm_round);
    drop(protocol_config);

    let signer_seeds: &[&[u8]] = &[ASSERTION_SEED, asserter.as_ref(), &nonce, &[bump]];
    settle(
        Settlement::ResolverUnavailable,
        &positions,
        treasury_bps,
        treasury,
        PayoutAccounts {
            bond_vault: &ctx.accounts.bond_vault,
            assertion: ctx.accounts.assertion.as_ref(),
            asserter_usdc: &ctx.accounts.asserter_usdc,
            llm_disputer_usdc: Some(&ctx.accounts.llm_disputer_usdc),
            treasury_usdc: &ctx.accounts.treasury_usdc,
        },
        signer_seeds,
    )?;

    // `outcome` stays OUTCOME_NONE: a timeout is not a truth judgment.
    let mut assertion = ctx.accounts.assertion.load_mut()?;
    assertion.state = ASSERTION_STATE_RESOLVER_UNAVAILABLE;
    assertion.finalized_at = now;

    Ok(())
}
