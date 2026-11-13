use crate::{
    constants::PROTOCOL_CONFIG_SEED, errors::OpalError, events::AuthorityProposed,
    state::ProtocolConfig,
};
use anchor_lang::prelude::*;

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Debug)]
pub struct ProposeAuthorityArgs {
    pub new_authority: Pubkey,
}

#[derive(Accounts)]
pub struct ProposeAuthority<'info> {
    pub authority: Signer<'info>,

    #[account(
        mut,
        seeds = [PROTOCOL_CONFIG_SEED],
        bump = protocol_config.load()?.bump,
    )]
    pub protocol_config: AccountLoader<'info, ProtocolConfig>,
}

// Overwrites any earlier proposal; proposing the default key clears it.
pub fn handler(ctx: Context<ProposeAuthority>, args: ProposeAuthorityArgs) -> Result<()> {
    let mut config = ctx.accounts.protocol_config.load_mut()?;
    require!(
        ctx.accounts.authority.key() == config.authority,
        OpalError::Unauthorized
    );

    config.pending_authority = args.new_authority;

    emit!(AuthorityProposed {
        authority: config.authority,
        pending_authority: args.new_authority,
    });

    Ok(())
}
