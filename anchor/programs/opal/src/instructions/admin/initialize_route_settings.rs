use {
    crate::{
        error::OpalError, Config, Route, RouteParams, RouteSettings, CONFIG_SEED, ROUTE_SEED,
        ROUTE_SETTINGS_RESERVED_BYTES,
    },
    anchor_lang::prelude::*,
};

#[derive(Accounts)]
#[instruction(route: Route)]
pub struct InitializeRouteSettingsAccountConstraints<'info> {
    #[account(mut)]
    pub admin: Signer<'info>,

    #[account(
        seeds = [CONFIG_SEED],
        bump = config.bump,
        constraint = config.params.admin == admin.key() @ OpalError::NotAdmin
    )]
    pub config: Box<Account<'info, Config>>,

    #[account(
        init,
        payer = admin,
        space = RouteSettings::DISCRIMINATOR.len() + RouteSettings::INIT_SPACE,
        seeds = [ROUTE_SEED, &[route as u8]],
        bump
    )]
    pub route_settings: Account<'info, RouteSettings>,

    pub system_program: Program<'info, System>,
}

/// Creates a Route's account, which offers the Route to Integrators at the
/// Fee in `params`.
pub fn handle_initialize_route_settings(
    context: Context<InitializeRouteSettingsAccountConstraints>,
    route: Route,
    params: RouteParams,
) -> Result<()> {
    context.accounts.route_settings.set_inner(RouteSettings {
        route,
        params,
        bump: context.bumps.route_settings,
        reserved: [0; ROUTE_SETTINGS_RESERVED_BYTES],
    });
    Ok(())
}
