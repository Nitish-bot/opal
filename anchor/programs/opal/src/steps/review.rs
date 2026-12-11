//! Review: once an Answer is posted, the Reviewer can Veto or Overrule it
//! until the Review window ends. The Reviewer can also Veto a Pending Question.

use {
    crate::{error::OpalError, time::add_seconds, SECONDS_PER_DAY},
    anchor_lang::prelude::*,
};

/// The shortest Review window: with it, an Answer is final when it is posted,
/// so the Reviewer can only Veto while the Question is Pending.
#[constant]
pub const MIN_REVIEW_WINDOW: u64 = 0;

#[constant]
pub const MAX_REVIEW_WINDOW: u64 = 10 * SECONDS_PER_DAY;

/// The Review configuration on a Route with a Review Step.
#[derive(AnchorSerialize, AnchorDeserialize, InitSpace, Clone, PartialEq, Debug)]
pub struct ReviewConfig {
    pub reviewer: Pubkey,
    pub reviewer_can_overrule: bool,
    /// Seconds after the Answer is posted during which the Reviewer can act,
    /// from `MIN_REVIEW_WINDOW` to `MAX_REVIEW_WINDOW`.
    pub review_window: u64,
}

impl ReviewConfig {
    /// The Review configuration a Question stores, if it is in range.
    pub fn new_checked(review_config: ReviewConfig) -> Result<Self> {
        require!(
            (MIN_REVIEW_WINDOW..=MAX_REVIEW_WINDOW).contains(&review_config.review_window),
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
