use anchor_lang::prelude::*;

#[event]
pub struct ResolverUpdated {
    pub old_resolver: Pubkey,
    pub new_resolver: Pubkey,
}
