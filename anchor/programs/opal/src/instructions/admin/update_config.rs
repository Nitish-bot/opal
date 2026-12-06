use {
    crate::{error::OpalError, Config, ConfigSettings, CONFIG_SEED},
    anchor_lang::prelude::*,
    anchor_spl::token_interface::TokenAccount,
};

#[derive(Accounts)]
#[instruction(settings: ConfigSettings)]
pub struct UpdateConfigAccountConstraints<'info> {
    pub admin: Signer<'info>,

    #[account(
        mut,
        seeds = [CONFIG_SEED],
        bump = config.bump,
        constraint = config.settings.admin == admin.key() @ OpalError::NotAdmin
    )]
    pub config: Account<'info, Config>,

    #[account(address = settings.treasury, token::mint = settings.fee_mint)]
    pub treasury: InterfaceAccount<'info, TokenAccount>,
}

pub fn handle_update_config(
    context: Context<UpdateConfigAccountConstraints>,
    settings: ConfigSettings,
) -> Result<()> {
    context.accounts.config.settings = settings;
    Ok(())
}
