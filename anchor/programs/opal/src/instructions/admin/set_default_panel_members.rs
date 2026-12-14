use {
    crate::{error::OpalError, Config, CONFIG_SEED},
    anchor_lang::prelude::*,
};

#[derive(Accounts)]
pub struct SetDefaultPanelMembersAccountConstraints<'info> {
    pub admin: Signer<'info>,

    #[account(
        mut,
        seeds = [CONFIG_SEED],
        bump = config.bump,
        constraint = config.params.admin == admin.key() @ OpalError::NotAdmin
    )]
    pub config: Box<Account<'info, Config>>,
}

/// Sets the default Panel member bitmask used when a Question omits a Panel
/// configuration.
pub fn handle_set_default_panel_members(
    context: Context<SetDefaultPanelMembersAccountConstraints>,
    default_panel_members: u32,
) -> Result<()> {
    let config = &mut context.accounts.config;
    config.validate_panel_members(default_panel_members)?;
    config.default_panel_members = default_panel_members;
    Ok(())
}
