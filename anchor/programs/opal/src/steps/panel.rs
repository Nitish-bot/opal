//! The Panel: Panel members answer the Question in Attempts, each started by
//! an Attempt request. A Question has Attempts only if its Route has a Panel
//! Step.

use {
    crate::{
        error::OpalError, time::add_seconds, Config, MemberPick, MAX_OUTCOME_COUNT,
        SECONDS_PER_DAY, SECONDS_PER_HOUR,
    },
    anchor_lang::prelude::*,
};

/// The Attempt interval of a Question created without Panel configuration.
#[constant]
pub const DEFAULT_ATTEMPT_INTERVAL: u64 = 12 * SECONDS_PER_HOUR;

/// The minimum confidence of a Question created without Panel configuration,
/// in basis points.
#[constant]
pub const DEFAULT_MINIMUM_CONFIDENCE: u16 = 6_700;

/// The shortest Attempt interval: with it, the next Attempt can be requested
/// as soon as one is counted.
#[constant]
pub const MIN_ATTEMPT_INTERVAL: u64 = 0;

#[constant]
pub const MAX_ATTEMPT_INTERVAL: u64 = 10 * SECONDS_PER_DAY;

/// Basis points.
#[constant]
pub const MIN_MINIMUM_CONFIDENCE: u16 = 5_100;

/// Basis points.
#[constant]
pub const MAX_MINIMUM_CONFIDENCE: u16 = 10_000;

/// The Panel configuration on a Route with a Panel Step. A Question created
/// without one gets Opal's defaults filled in at creation, so its Panel
/// configuration stays fixed for its lifetime.
#[derive(AnchorSerialize, AnchorDeserialize, InitSpace, Clone, Copy, PartialEq, Eq, Debug)]
pub struct PanelConfig {
    /// Seconds between counted Attempts, from `MIN_ATTEMPT_INTERVAL` to
    /// `MAX_ATTEMPT_INTERVAL`.
    pub attempt_interval: u64,
    /// Basis points, from `MIN_MINIMUM_CONFIDENCE` to `MAX_MINIMUM_CONFIDENCE`.
    pub minimum_confidence: u16,
    /// Bitmask of selected slots in the Config's Panel member list.
    pub members: u32,
    /// Picks at or above `minimum_confidence` needed for an Outcome to win,
    /// from a majority of selected members up to all of them.
    pub threshold: u8,
}

impl PanelConfig {
    /// Minimum majority Threshold for `member_count` members.
    pub fn majority_threshold(member_count: u8) -> Result<u8> {
        member_count
            .checked_div(2)
            .and_then(|half| half.checked_add(1))
            .ok_or_else(|| OpalError::Overflow.into())
    }

    /// The Panel configuration a Question stores, if every field and selected
    /// member slot in `config` is valid.
    pub fn new_checked(panel_config: PanelConfig, config: &Config) -> Result<Self> {
        require!(
            (MIN_ATTEMPT_INTERVAL..=MAX_ATTEMPT_INTERVAL).contains(&panel_config.attempt_interval),
            OpalError::InvalidAttemptInterval
        );
        require!(
            (MIN_MINIMUM_CONFIDENCE..=MAX_MINIMUM_CONFIDENCE)
                .contains(&panel_config.minimum_confidence),
            OpalError::InvalidMinimumConfidence
        );
        let member_count = config.validate_panel_members(panel_config.members)?;
        let min_threshold = Self::majority_threshold(member_count)?;
        require!(
            (min_threshold..=member_count).contains(&panel_config.threshold),
            OpalError::InvalidThreshold
        );
        Ok(panel_config)
    }

    /// The default Panel configuration built from `config`'s default members
    /// and a majority Threshold, checked against `config`.
    pub fn from_defaults(config: &Config) -> Result<Self> {
        let member_count = config.validate_panel_members(config.default_panel_members)?;
        Self::new_checked(
            PanelConfig {
                attempt_interval: DEFAULT_ATTEMPT_INTERVAL,
                minimum_confidence: DEFAULT_MINIMUM_CONFIDENCE,
                members: config.default_panel_members,
                threshold: Self::majority_threshold(member_count)?,
            },
            config,
        )
    }

    /// When an Attempt can next be requested, after one counted at
    /// `last_counted_attempt_at`.
    pub fn get_next_attempt_at(&self, last_counted_attempt_at: i64) -> Result<i64> {
        add_seconds(last_counted_attempt_at, self.attempt_interval)
    }

    /// Evaluates each member's pick against `minimum_confidence` and
    /// `threshold`, refusing malformed picks with `InvalidReport`.
    pub fn decide(&self, picks: &[MemberPick], outcome_count: u8) -> Result<PanelDecision> {
        let member_count = self.members.count_ones() as usize;
        require!(picks.len() == member_count, OpalError::InvalidReport);

        let mut votes = [0u8; MAX_OUTCOME_COUNT as usize];
        let mut failed_count = 0u8;
        let mut max_votes = 0u8;

        for pick in picks {
            match pick {
                MemberPick::Outcome { index, confidence } => {
                    require!(*index < outcome_count, OpalError::InvalidReport);
                    require!(
                        *confidence <= MAX_MINIMUM_CONFIDENCE,
                        OpalError::InvalidReport
                    );
                    if *confidence >= self.minimum_confidence {
                        let count = votes
                            .get_mut(*index as usize)
                            .ok_or(OpalError::InvalidReport)?;
                        *count = count.checked_add(1).ok_or(OpalError::Overflow)?;
                        max_votes = max_votes.max(*count);
                    }
                }
                MemberPick::Unknown => {}
                MemberPick::Failed => {
                    failed_count = failed_count.checked_add(1).ok_or(OpalError::Overflow)?;
                }
            }
        }

        if let Some(winner) = votes
            .iter()
            .take(outcome_count as usize)
            .position(|&count| count >= self.threshold)
        {
            return Ok(PanelDecision::Answer(winner as u8));
        }
        let max_possible = max_votes
            .checked_add(failed_count)
            .ok_or(OpalError::Overflow)?;
        if max_possible >= self.threshold {
            Ok(PanelDecision::Uncounted)
        } else {
            Ok(PanelDecision::NoAnswer)
        }
    }
}

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum PanelDecision {
    Answer(u8),
    NoAnswer,
    Uncounted,
}
