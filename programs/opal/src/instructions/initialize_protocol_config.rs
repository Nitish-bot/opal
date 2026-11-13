use crate::{
    constants::{BPS_DENOMINATOR, PROTOCOL_CONFIG_SEED},
    errors::OpalError,
    state::ProtocolConfig,
    utils::is_pubkey_default,
};
use anchor_lang::prelude::*;
use anchor_spl::token::{Mint, TokenAccount};

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Debug)]
pub struct InitializeProtocolConfigArgs {
    pub resolver: Pubkey,
    pub participant_bond_usdc: u64,
    pub losing_bond_treasury_bps: u16,
    pub liveness_window_seconds: i64,
    pub llm_challenge_window_seconds: i64,
    pub resolver_deadline_seconds: i64,
}

#[derive(Accounts)]
pub struct InitializeProtocolConfig<'info> {
    #[account(mut)]
    pub authority: Signer<'info>,

    #[account(
        init,
        payer = authority,
        space = 8 + std::mem::size_of::<ProtocolConfig>(),
        seeds = [PROTOCOL_CONFIG_SEED],
        bump
    )]
    pub protocol_config: AccountLoader<'info, ProtocolConfig>,

    pub usdc_mint: Account<'info, Mint>,

    #[account(
        token::mint = usdc_mint,
    )]
    pub treasury_usdc: Account<'info, TokenAccount>,

    // Only the program's upgrade authority may create the singleton config, so the first
    // caller on a fresh deployment cannot take it over.
    #[account(
        constraint = program.programdata_address()? == Some(program_data.key()) @ OpalError::Unauthorized,
    )]
    pub program: Program<'info, crate::program::Opal>,

    #[account(
        constraint = program_data.upgrade_authority_address == Some(authority.key()) @ OpalError::Unauthorized,
    )]
    pub program_data: Account<'info, ProgramData>,

    pub system_program: Program<'info, System>,
}

pub fn handler(
    ctx: Context<InitializeProtocolConfig>,
    args: InitializeProtocolConfigArgs,
) -> Result<()> {
    // The config is immutable after init, so a mis-set resolver would permanently
    // brick LLM resolution.
    require!(
        !is_pubkey_default(&args.resolver),
        OpalError::ConfigInvariantViolation
    );
    require!(
        args.participant_bond_usdc > 0,
        OpalError::InvalidParticipantBond
    );
    require!(
        u64::from(args.losing_bond_treasury_bps) <= BPS_DENOMINATOR,
        OpalError::ConfigInvariantViolation
    );
    require!(
        args.liveness_window_seconds > 0
            && args.llm_challenge_window_seconds > 0
            && args.resolver_deadline_seconds > 0,
        OpalError::InvalidWindowConfiguration
    );

    let mut config = ctx.accounts.protocol_config.load_init()?;
    config.authority = ctx.accounts.authority.key();
    config.usdc_mint = ctx.accounts.usdc_mint.key();
    config.treasury = ctx.accounts.treasury_usdc.key();
    config.resolver = args.resolver;
    config.participant_bond_usdc = args.participant_bond_usdc;
    config.losing_bond_treasury_bps = args.losing_bond_treasury_bps;
    config.liveness_window_seconds = args.liveness_window_seconds;
    config.llm_challenge_window_seconds = args.llm_challenge_window_seconds;
    config.resolver_deadline_seconds = args.resolver_deadline_seconds;
    config.bump = ctx.bumps.protocol_config;

    Ok(())
}
