//! The Panel: LLMs answer the Question in Attempts, each started by an
//! Attempt request. A Question has Attempts only if its Route has a Panel Step.

use {
    crate::{error::OpalError, time::add_seconds, SECONDS_PER_DAY, SECONDS_PER_HOUR},
    anchor_lang::prelude::*,
};

/// The Attempt interval of a Question created without Panel configuration.
#[constant]
pub const DEFAULT_ATTEMPT_INTERVAL: u64 = 12 * SECONDS_PER_HOUR;

/// The minimum confidence of a Question created without Panel configuration.
#[constant]
pub const DEFAULT_MINIMUM_CONFIDENCE: u8 = 67;

/// The shortest Attempt interval: with it, the next Attempt can be requested
/// as soon as one is counted.
#[constant]
pub const MIN_ATTEMPT_INTERVAL: u64 = 0;

#[constant]
pub const MAX_ATTEMPT_INTERVAL: u64 = 10 * SECONDS_PER_DAY;

/// Whole percent.
#[constant]
pub const MIN_MINIMUM_CONFIDENCE: u8 = 51;

/// Whole percent.
#[constant]
pub const MAX_MINIMUM_CONFIDENCE: u8 = 100;

/// The Panel configuration on a Route with a Panel Step. A Question created
/// without one stores none, and gets `DEFAULT_ATTEMPT_INTERVAL` and
/// `DEFAULT_MINIMUM_CONFIDENCE` whenever they're read, so a program upgrade
/// that changes a default changes it for existing Questions too.
#[derive(AnchorSerialize, AnchorDeserialize, InitSpace, Clone, PartialEq, Debug)]
pub struct PanelConfig {
    /// Seconds between counted Attempts, from `MIN_ATTEMPT_INTERVAL` to
    /// `MAX_ATTEMPT_INTERVAL`.
    pub attempt_interval: u64,
    /// Whole percent, from `MIN_MINIMUM_CONFIDENCE` to `MAX_MINIMUM_CONFIDENCE`.
    pub minimum_confidence: u8,
}

impl Default for PanelConfig {
    fn default() -> Self {
        PanelConfig {
            attempt_interval: DEFAULT_ATTEMPT_INTERVAL,
            minimum_confidence: DEFAULT_MINIMUM_CONFIDENCE,
        }
    }
}

impl PanelConfig {
    /// The Panel configuration a Question stores, if it is in range.
    pub fn new_checked(panel_config: PanelConfig) -> Result<Self> {
        require!(
            (MIN_ATTEMPT_INTERVAL..=MAX_ATTEMPT_INTERVAL).contains(&panel_config.attempt_interval),
            OpalError::InvalidAttemptInterval
        );
        require!(
            (MIN_MINIMUM_CONFIDENCE..=MAX_MINIMUM_CONFIDENCE)
                .contains(&panel_config.minimum_confidence),
            OpalError::InvalidMinimumConfidence
        );
        Ok(panel_config)
    }

    /// When an Attempt can next be requested, after one counted at
    /// `last_counted_attempt_at`.
    pub fn get_next_attempt_at(&self, last_counted_attempt_at: i64) -> Result<i64> {
        add_seconds(last_counted_attempt_at, self.attempt_interval)
    }
}
