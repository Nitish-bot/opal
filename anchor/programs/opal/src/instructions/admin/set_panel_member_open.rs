use {
    crate::{error::OpalError, Config, CONFIG_SEED, PANEL_MEMBER_SLOTS},
    anchor_lang::prelude::*,
};

#[derive(Accounts)]
pub struct SetPanelMemberOpenAccountConstraints<'info> {
    pub admin: Signer<'info>,

    #[account(
        mut,
        seeds = [CONFIG_SEED],
        bump = config.bump,
        constraint = config.params.admin == admin.key() @ OpalError::NotAdmin
    )]
    pub config: Box<Account<'info, Config>>,
}

/// Opens or closes a used Panel member slot. Refuses closing a slot currently
/// in the Config's defaults.
pub fn handle_set_panel_member_open(
    context: Context<SetPanelMemberOpenAccountConstraints>,
    slot: u8,
    open: bool,
) -> Result<()> {
    require!(slot < PANEL_MEMBER_SLOTS, OpalError::UnusedPanelMemberSlot);
    let config = &mut context.accounts.config;
    require!(
        config.panel_members[slot as usize].is_used(),
        OpalError::UnusedPanelMemberSlot
    );
    if !open {
        require!(
            !Config::is_slot_selected(config.default_panel_members, slot),
            OpalError::PanelMemberInDefaults
        );
    }
    config.panel_members[slot as usize].open = open;
    Ok(())
}
