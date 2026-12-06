use anchor_lang::prelude::*;

/// Opal's settings: who the Admin is, how the Fee is paid, and which
/// Chainlink forwarder and CRE workflow Opal accepts reports from.
#[account]
#[derive(InitSpace)]
pub struct Config {
    pub admin: Pubkey,
    pub fee_mint: Pubkey,
    pub fee_amount: u64,
    /// Token account of `fee_mint` that receives Fees.
    pub treasury: Pubkey,
    pub forwarder_program: Pubkey,
    pub forwarder_state: Pubkey,
    pub workflow_owner: [u8; 20],
    pub workflow_name: [u8; 10],
    pub bump: u8,
}

/// The Config settings passed in as instruction data. The Fee mint and
/// treasury are passed as accounts instead, so their mints can be checked.
#[derive(AnchorSerialize, AnchorDeserialize, Clone)]
pub struct ConfigSettings {
    pub admin: Pubkey,
    pub fee_amount: u64,
    pub forwarder_program: Pubkey,
    pub forwarder_state: Pubkey,
    pub workflow_owner: [u8; 20],
    pub workflow_name: [u8; 10],
}

impl Config {
    pub fn apply(&mut self, settings: ConfigSettings, fee_mint: Pubkey, treasury: Pubkey) {
        self.admin = settings.admin;
        self.fee_mint = fee_mint;
        self.fee_amount = settings.fee_amount;
        self.treasury = treasury;
        self.forwarder_program = settings.forwarder_program;
        self.forwarder_state = settings.forwarder_state;
        self.workflow_owner = settings.workflow_owner;
        self.workflow_name = settings.workflow_name;
    }
}
