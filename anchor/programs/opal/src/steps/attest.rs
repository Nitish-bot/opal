//! Attest: the Attester the Integrator names posts the Answer, an Outcome or
//! Void. Any address can be the Attester, so there is no range to check.

use anchor_lang::prelude::*;

/// The Attest configuration on a Route with an Attest Step.
#[derive(AnchorSerialize, AnchorDeserialize, InitSpace, Clone, PartialEq, Debug)]
pub struct AttestConfig {
    /// The address that posts the Answer, signing directly or through a CPI.
    /// Opal checks nothing about its Answer but that it names an Outcome or
    /// Void: checking the Specification's rules is up to the Attester.
    pub attester: Pubkey,
}
