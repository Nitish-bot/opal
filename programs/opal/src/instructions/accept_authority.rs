use crate::{
    constants::PROTOCOL_CONFIG_SEED, errors::OpalError, events::AuthorityTransferred,
    state::ProtocolConfig, utils::is_pubkey_default,
};
use anchor_lang::prelude::*;

#[derive(Accounts)]
pub struct AcceptAuthority<'info> {
    pub new_authority: Signer<'info>,

    #[account(
        mut,
        seeds = [PROTOCOL_CONFIG_SEED],
        bump = protocol_config.load()?.bump,
    )]
    pub protocol_config: AccountLoader<'info, ProtocolConfig>,
}

// Moves only `ProtocolConfig.authority`: the program's upgrade authority and the treasury
// token account's owner are separate keys.
pub fn handler(ctx: Context<AcceptAuthority>) -> Result<()> {
    let mut config = ctx.accounts.protocol_config.load_mut()?;
    require!(
        !is_pubkey_default(&config.pending_authority)
            && ctx.accounts.new_authority.key() == config.pending_authority,
        OpalError::Unauthorized
    );

    let old_authority = config.authority;
    config.authority = config.pending_authority;
    config.pending_authority = Pubkey::default();

    emit!(AuthorityTransferred {
        old_authority,
        new_authority: ctx.accounts.new_authority.key(),
    });

    Ok(())
}
