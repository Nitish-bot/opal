//! Review: once an Answer is posted, the Reviewer can Veto or Overrule it
//! until the Review window ends. The Reviewer can also Veto a Pending Question.

use {
    crate::{error::OpalError, time::add_seconds, SECONDS_PER_DAY},
    anchor_lang::prelude::*,
};

/// Seconds a Reviewer has to act once an Answer is posted.
pub const REVIEW_WINDOW_RANGE: std::ops::RangeInclusive<u64> = 1..=10 * SECONDS_PER_DAY;

/// The Review configuration on a Route with a Review Step.
#[derive(AnchorSerialize, AnchorDeserialize, InitSpace, Clone, PartialEq, Debug)]
pub struct ReviewConfig {
    pub reviewer: Pubkey,
    pub reviewer_can_overrule: bool,
    /// Seconds after the Answer is posted during which the Reviewer can act,
    /// from 1 second to 10 days.
    pub review_window: u64,
}

impl ReviewConfig {
    /// The Review configuration a Question stores, if it is in range.
    pub fn new_checked(review_config: ReviewConfig) -> Result<Self> {
        require!(
            REVIEW_WINDOW_RANGE.contains(&review_config.review_window),
            OpalError::InvalidReviewWindow
        );
        Ok(review_config)
    }

    /// When an Answer posted at `posted_at` becomes final: when the Review
    /// window that starts then ends.
    pub fn get_final_at(&self, posted_at: i64) -> Result<i64> {
        add_seconds(posted_at, self.review_window)
    }
}
