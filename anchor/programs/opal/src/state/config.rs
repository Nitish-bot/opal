use {
    crate::{WORKFLOW_NAME_LENGTH, WORKFLOW_OWNER_LENGTH},
    anchor_lang::prelude::*,
};

#[account]
#[derive(InitSpace)]
pub struct Config {
    pub settings: ConfigSettings,
    pub bump: u8,
}

#[derive(AnchorSerialize, AnchorDeserialize, InitSpace, Clone, PartialEq, Debug)]
pub struct ConfigSettings {
    pub admin: Pubkey,
    pub fee_mint: Pubkey,
    pub fee_amount: u64,
    /// Token account of `fee_mint` that receives Fees.
    pub treasury: Pubkey,
    pub forwarder_program: Pubkey,
    pub forwarder_state: Pubkey,
    pub workflow_owner: [u8; WORKFLOW_OWNER_LENGTH],
    pub workflow_name: [u8; WORKFLOW_NAME_LENGTH],
}
