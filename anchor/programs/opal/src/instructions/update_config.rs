use {
    crate::{constants::CONFIG_SEED, error::OpalError, state::*},
    anchor_lang::prelude::*,
    anchor_spl::token::{Mint, TokenAccount},
};

#[derive(Accounts)]
pub struct UpdateConfig<'info> {
    pub admin: Signer<'info>,
    #[account(mut, seeds = [CONFIG_SEED], bump = config.bump, has_one = admin @ OpalError::NotAdmin)]
    pub config: Account<'info, Config>,
    pub fee_mint: Account<'info, Mint>,
    #[account(constraint = treasury.mint == fee_mint.key() @ OpalError::TreasuryMintMismatch)]
    pub treasury: Account<'info, TokenAccount>,
}

pub fn handle_update_config(ctx: Context<UpdateConfig>, settings: ConfigSettings) -> Result<()> {
    let fee_mint = ctx.accounts.fee_mint.key();
    let treasury = ctx.accounts.treasury.key();
    ctx.accounts.config.apply(settings, fee_mint, treasury);
    Ok(())
}
