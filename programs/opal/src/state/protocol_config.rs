use anchor_lang::prelude::*;

#[repr(C, packed)]
#[account(zero_copy(unsafe))]
pub struct ProtocolConfig {
    pub authority: Pubkey,
    /// Proposed next authority; the default key means none is pending.
    pub pending_authority: Pubkey,
    pub usdc_mint: Pubkey,
    pub treasury: Pubkey,
    pub resolver: Pubkey,
    pub participant_bond_usdc: u64,
    pub losing_bond_treasury_bps: u16,
    pub liveness_window_seconds: i64,
    pub llm_challenge_window_seconds: i64,
    pub resolver_deadline_seconds: i64,
    pub bump: u8,
}
