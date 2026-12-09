use {
    crate::{error::OpalError, Config, ConfigParams, CONFIG_SEED},
    anchor_lang::prelude::*,
    anchor_spl::token_interface::TokenAccount,
};

#[derive(Accounts)]
#[instruction(params: ConfigParams)]
pub struct UpdateConfigAccountConstraints<'info> {
    pub admin: Signer<'info>,

    #[account(
        mut,
        seeds = [CONFIG_SEED],
        bump = config.bump,
        constraint = config.params.admin == admin.key() @ OpalError::NotAdmin
    )]
    pub config: Account<'info, Config>,

    #[account(address = params.treasury, token::mint = params.fee_mint)]
    pub treasury: InterfaceAccount<'info, TokenAccount>,
}

pub fn handle_update_config(
    context: Context<UpdateConfigAccountConstraints>,
    params: ConfigParams,
) -> Result<()> {
    context.accounts.config.params = params;
    Ok(())
}
