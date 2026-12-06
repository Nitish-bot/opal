use anchor_lang::prelude::*;

#[error_code]
pub enum OpalError {
    #[msg("Only the program's upgrade authority can initialize the Config")]
    NotUpgradeAuthority,
    #[msg("Only the Admin can update the Config")]
    NotAdmin,
    #[msg("The treasury must be a token account of the Fee mint")]
    TreasuryMintMismatch,
}
