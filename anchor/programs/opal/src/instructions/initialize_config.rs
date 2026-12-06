use {
    crate::{constants::CONFIG_SEED, error::OpalError, program::Opal, state::*},
    anchor_lang::prelude::*,
    anchor_spl::token::{Mint, TokenAccount},
};

#[derive(Accounts)]
pub struct InitializeConfig<'info> {
    #[account(mut)]
    pub upgrade_authority: Signer<'info>,
    #[account(
        init,
        payer = upgrade_authority,
        space = 8 + Config::INIT_SPACE,
        seeds = [CONFIG_SEED],
        bump
    )]
    pub config: Account<'info, Config>,
    #[account(constraint = program.programdata_address()? == Some(program_data.key()))]
    pub program: Program<'info, Opal>,
    #[account(
        constraint = program_data.upgrade_authority_address == Some(upgrade_authority.key())
            @ OpalError::NotUpgradeAuthority
    )]
    pub program_data: Account<'info, ProgramData>,
    pub fee_mint: Account<'info, Mint>,
    #[account(constraint = treasury.mint == fee_mint.key() @ OpalError::TreasuryMintMismatch)]
    pub treasury: Account<'info, TokenAccount>,
    pub system_program: Program<'info, System>,
}

pub fn handle_initialize_config(
    ctx: Context<InitializeConfig>,
    settings: ConfigSettings,
) -> Result<()> {
    let config = &mut ctx.accounts.config;
    config.apply(
        settings,
        ctx.accounts.fee_mint.key(),
        ctx.accounts.treasury.key(),
    );
    config.bump = ctx.bumps.config;
    Ok(())
}
