use {
    crate::{
        error::OpalError, program::Opal, Config, ConfigParams, PanelMember, CONFIG_RESERVED_BYTES,
        CONFIG_SEED, PANEL_MEMBER_SLOTS,
    },
    anchor_lang::prelude::*,
    anchor_spl::token::TokenAccount,
};

#[derive(Accounts)]
#[instruction(params: ConfigParams)]
pub struct InitializeConfigAccountConstraints<'info> {
    #[account(mut)]
    pub upgrade_authority: Signer<'info>,

    #[account(
        init,
        payer = upgrade_authority,
        space = Config::DISCRIMINATOR.len() + Config::INIT_SPACE,
        seeds = [CONFIG_SEED],
        bump
    )]
    pub config: Box<Account<'info, Config>>,

    #[account(constraint = program.programdata_address()? == Some(program_data.key()))]
    pub program: Program<'info, Opal>,

    #[account(
        constraint = program_data.upgrade_authority_address == Some(upgrade_authority.key())
            @ OpalError::NotUpgradeAuthority
    )]
    pub program_data: Account<'info, ProgramData>,

    #[account(address = params.treasury, token::mint = params.fee_mint)]
    pub treasury: Account<'info, TokenAccount>,

    pub system_program: Program<'info, System>,
}

pub fn handle_initialize_config(
    context: Context<InitializeConfigAccountConstraints>,
    params: ConfigParams,
) -> Result<()> {
    let config = &mut context.accounts.config;
    config.params = params;
    config.panel_members = [PanelMember::default(); PANEL_MEMBER_SLOTS as usize];
    config.default_panel_members = 0;
    config.bump = context.bumps.config;
    config.reserved = [0; CONFIG_RESERVED_BYTES];
    Ok(())
}
