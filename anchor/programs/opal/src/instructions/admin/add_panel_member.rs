use {
    crate::{error::OpalError, Config, PanelMember, CONFIG_SEED, PANEL_MEMBER_NAME_LENGTH},
    anchor_lang::prelude::*,
};

#[derive(Accounts)]
pub struct AddPanelMemberAccountConstraints<'info> {
    pub admin: Signer<'info>,

    #[account(
        mut,
        seeds = [CONFIG_SEED],
        bump = config.bump,
        constraint = config.params.admin == admin.key() @ OpalError::NotAdmin
    )]
    pub config: Box<Account<'info, Config>>,
}

/// Adds an open Panel member to the lowest unused slot in the Config.
pub fn handle_add_panel_member(
    context: Context<AddPanelMemberAccountConstraints>,
    name: [u8; PANEL_MEMBER_NAME_LENGTH as usize],
) -> Result<()> {
    PanelMember::validate_name(&name)?;
    let panel_members = &mut context.accounts.config.panel_members;
    require!(
        panel_members.iter().all(|member| member.name != name),
        OpalError::DuplicatePanelMemberName
    );
    let free_slot = panel_members
        .iter_mut()
        .find(|member| !member.is_used())
        .ok_or(OpalError::PanelMemberSlotsFull)?;
    *free_slot = PanelMember { name, open: true };
    Ok(())
}
