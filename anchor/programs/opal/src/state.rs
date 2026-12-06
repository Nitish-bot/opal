use anchor_lang::prelude::*;

#[account]
#[derive(InitSpace, PartialEq, Debug)]
pub struct Config {
    pub admin: Pubkey,
    pub fee_mint: Pubkey,
    pub fee_amount: u64,
    pub treasury: Pubkey,
    pub forwarder_program: Pubkey,
    pub forwarder_state: Pubkey,
    pub workflow_owner: [u8; 20],
    pub workflow_name: [u8; 10],
}
