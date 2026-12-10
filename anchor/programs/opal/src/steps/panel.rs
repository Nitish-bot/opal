//! The Panel: LLMs answer the Question in Attempts, each started by an
//! Attempt request. A Question has Attempts only if its Route has a Panel Step.

use {
    crate::{error::OpalError, SECONDS_PER_DAY, SECONDS_PER_HOUR, SECONDS_PER_MINUTE},
    anchor_lang::prelude::*,
};

/// The Attempt interval of a Question created without Panel configuration.
#[constant]
pub const DEFAULT_ATTEMPT_INTERVAL: u64 = 12 * SECONDS_PER_HOUR;

/// The minimum confidence of a Question created without Panel configuration.
#[constant]
pub const DEFAULT_MINIMUM_CONFIDENCE: u8 = 67;

/// Seconds between counted Attempts.
pub const ATTEMPT_INTERVAL_RANGE: std::ops::RangeInclusive<u64> =
    15 * SECONDS_PER_MINUTE..=10 * SECONDS_PER_DAY;

/// Whole percents.
pub const MINIMUM_CONFIDENCE_RANGE: std::ops::RangeInclusive<u8> = 51..=100;

/// The Panel configuration on a Route with a Panel Step. An Integrator that
/// gives none gets `DEFAULT_ATTEMPT_INTERVAL` and `DEFAULT_MINIMUM_CONFIDENCE`.
#[derive(AnchorSerialize, AnchorDeserialize, InitSpace, Clone, PartialEq, Debug)]
pub struct PanelConfig {
    /// Seconds between counted Attempts, from 15 minutes to 10 days.
    pub attempt_interval: u64,
    /// Whole percent, from 51 to 100.
    pub minimum_confidence: u8,
}

impl PanelConfig {
    /// The Panel configuration a Question stores: the defaults if the
    /// Integrator gives none, or the one it gives if it is in range.
    pub fn new_checked(panel_config: Option<PanelConfig>) -> Result<Self> {
        let panel_config = panel_config.unwrap_or(PanelConfig {
            attempt_interval: DEFAULT_ATTEMPT_INTERVAL,
            minimum_confidence: DEFAULT_MINIMUM_CONFIDENCE,
        });
        require!(
            ATTEMPT_INTERVAL_RANGE.contains(&panel_config.attempt_interval),
            OpalError::InvalidAttemptInterval
        );
        require!(
            MINIMUM_CONFIDENCE_RANGE.contains(&panel_config.minimum_confidence),
            OpalError::InvalidMinimumConfidence
        );
        Ok(panel_config)
    }

    /// When an Attempt can next be requested, after one counted at
    /// `last_counted_attempt_at`.
    pub fn get_next_attempt_at(&self, last_counted_attempt_at: i64) -> Result<i64> {
        let attempt_interval =
            i64::try_from(self.attempt_interval).map_err(|_| OpalError::Overflow)?;
        let next_attempt_at = last_counted_attempt_at
            .checked_add(attempt_interval)
            .ok_or(OpalError::Overflow)?;
        Ok(next_attempt_at)
    }
}
