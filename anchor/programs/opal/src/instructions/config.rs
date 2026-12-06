use {
    crate::{error::OpalError, program::Opal, Config, CONFIG_SEED},
    anchor_lang::prelude::*,
    anchor_spl::token::TokenAccount,
};

#[derive(Accounts)]
#[instruction(settings: Config)]
pub struct InitializeConfig<'info> {
    #[account(mut)]
    pub upgrade_authority: Signer<'info>,
    #[account(init, payer = upgrade_authority, space = 8 + Config::INIT_SPACE, seeds = [CONFIG_SEED], bump)]
    pub config: Account<'info, Config>,
    #[account(constraint = program.programdata_address()? == Some(program_data.key()))]
    pub program: Program<'info, Opal>,
    #[account(
        constraint = program_data.upgrade_authority_address == Some(upgrade_authority.key())
            @ OpalError::NotUpgradeAuthority
    )]
    pub program_data: Account<'info, ProgramData>,
    #[account(address = settings.treasury, token::mint = settings.fee_mint)]
    pub treasury: Account<'info, TokenAccount>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(settings: Config)]
pub struct UpdateConfig<'info> {
    pub admin: Signer<'info>,
    #[account(mut, seeds = [CONFIG_SEED], bump, has_one = admin @ OpalError::NotAdmin)]
    pub config: Account<'info, Config>,
    #[account(address = settings.treasury, token::mint = settings.fee_mint)]
    pub treasury: Account<'info, TokenAccount>,
}
