use {
    crate::{error::OpalError, Config, RouteParams, RouteSettings, CONFIG_SEED, ROUTE_SEED},
    anchor_lang::prelude::*,
};

#[derive(Accounts)]
pub struct UpdateRouteSettingsAccountConstraints<'info> {
    pub admin: Signer<'info>,

    #[account(
        seeds = [CONFIG_SEED],
        bump = config.bump,
        constraint = config.params.admin == admin.key() @ OpalError::NotAdmin
    )]
    pub config: Box<Account<'info, Config>>,

    #[account(
        mut,
        seeds = [ROUTE_SEED, &[route_settings.route as u8]],
        bump = route_settings.bump
    )]
    pub route_settings: Account<'info, RouteSettings>,
}

/// Replaces a Route's settings. Questions already created keep what they paid.
pub fn handle_update_route_settings(
    context: Context<UpdateRouteSettingsAccountConstraints>,
    params: RouteParams,
) -> Result<()> {
    context.accounts.route_settings.params = params;
    Ok(())
}
