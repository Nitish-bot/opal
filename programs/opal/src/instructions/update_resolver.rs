use crate::{
    constants::PROTOCOL_CONFIG_SEED, errors::OpalError, events::ResolverUpdated,
    state::ProtocolConfig, utils::is_pubkey_default,
};
use anchor_lang::prelude::*;

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Debug)]
pub struct UpdateResolverArgs {
    pub new_resolver: Pubkey,
}

#[derive(Accounts)]
pub struct UpdateResolver<'info> {
    pub authority: Signer<'info>,

    #[account(
        mut,
        seeds = [PROTOCOL_CONFIG_SEED],
        bump = protocol_config.load()?.bump,
    )]
    pub protocol_config: AccountLoader<'info, ProtocolConfig>,
}

// Pending rounds keep their own Resolver Deadline snapshot, so a key change never extends one.
pub fn handler(ctx: Context<UpdateResolver>, args: UpdateResolverArgs) -> Result<()> {
    let mut config = ctx.accounts.protocol_config.load_mut()?;
    require!(
        ctx.accounts.authority.key() == config.authority,
        OpalError::Unauthorized
    );
    require!(
        !is_pubkey_default(&args.new_resolver) && args.new_resolver != config.resolver,
        OpalError::ConfigInvariantViolation
    );

    let old_resolver = config.resolver;
    config.resolver = args.new_resolver;

    emit!(ResolverUpdated {
        old_resolver,
        new_resolver: args.new_resolver,
    });

    Ok(())
}
