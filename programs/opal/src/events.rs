use anchor_lang::prelude::*;

#[event]
pub struct AuthorityProposed {
    pub authority: Pubkey,
    pub pending_authority: Pubkey,
}

#[event]
pub struct AuthorityTransferred {
    pub old_authority: Pubkey,
    pub new_authority: Pubkey,
}

#[event]
pub struct ResolverUpdated {
    pub old_resolver: Pubkey,
    pub new_resolver: Pubkey,
}
