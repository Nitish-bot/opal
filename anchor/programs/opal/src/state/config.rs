use {
    crate::{Route, WORKFLOW_NAME_LENGTH, WORKFLOW_OWNER_LENGTH},
    anchor_lang::prelude::*,
};

#[account]
#[derive(InitSpace)]
pub struct Config {
    pub params: ConfigParams,
    pub bump: u8,
}

#[derive(AnchorSerialize, AnchorDeserialize, InitSpace, Clone, PartialEq, Debug)]
pub struct ConfigParams {
    pub admin: Pubkey,
    pub fee_mint: Pubkey,
    pub independent_panel_fee: u64,
    pub reviewed_panel_fee: u64,
    pub trusted_attester_fee: u64,
    /// Token account of `fee_mint` that receives Fees.
    pub treasury: Pubkey,
    pub forwarder_program: Pubkey,
    pub forwarder_state: Pubkey,
    pub workflow_owner: [u8; WORKFLOW_OWNER_LENGTH],
    pub workflow_name: [u8; WORKFLOW_NAME_LENGTH],
}

impl ConfigParams {
    pub fn get_fee(&self, route: Route) -> u64 {
        match route {
            Route::IndependentPanel => self.independent_panel_fee,
            Route::ReviewedPanel => self.reviewed_panel_fee,
            Route::TrustedAttester => self.trusted_attester_fee,
        }
    }
}
