use {
    crate::{error::OpalError, AnswerPosted},
    anchor_lang::prelude::*,
};

/// A Question, at the PDA with seeds `question`, its creator and the creator's
/// 64-bit ID. The creator and the state come first, at fixed offsets, so
/// indexers can filter on them.
#[account]
#[derive(InitSpace, PartialEq, Debug)]
pub struct Question {
    pub creator: Pubkey,
    pub state: QuestionState,
    pub id: u64,
    pub specification: Specification,
    pub outcome_count: u8,
    pub reviewer: Option<Pubkey>,
    pub reviewer_can_overrule: bool,
    /// Seconds after the Answer is posted during which the Reviewer can act.
    pub review_window: u64,
    /// Whole percent, from 51 to 100.
    pub minimum_confidence: u8,
    pub ask_time: i64,
    pub deadline: i64,
    /// Seconds between counted Attempts.
    pub attempt_interval: u64,
    pub counted_attempts: u8,
    /// The number of the latest Attempt request, or 0 before the first.
    pub request_number: u32,
    /// When the open Attempt request was made, or `None` if no request is open.
    pub requested_at: Option<i64>,
    pub last_counted_attempt_at: Option<i64>,
    /// The Outcome index the Answer names, or `VOID_ANSWER` if it is Void.
    /// `None` while Pending.
    // This would read better as an enum with an `Outcome(u8)` variant, but
    // `cre generate-bindings solana` can't generate TypeScript for enums whose
    // variants carry data yet: smartcontractkit/cre-cli#649. Switch back once
    // it can, unless this index-or-`VOID_ANSWER` shape keeps serving well.
    pub answer: Option<u8>,
    pub decided_by: Option<Decider>,
    pub posted_at: Option<i64>,
    pub bump: u8,
}

impl Question {
    /// Posts a Pending Question's Answer at `now` and emits `AnswerPosted`. A
    /// Question with a Reviewer becomes Answered, so its Review window starts
    /// now; one without becomes Resolved at once.
    pub fn post_answer(&mut self, address: Pubkey, answer: u8, decided_by: Decider, now: i64) {
        self.answer = Some(answer);
        self.decided_by = Some(decided_by);
        self.posted_at = Some(now);
        self.state = if self.reviewer.is_some() {
            QuestionState::Answered
        } else {
            QuestionState::Resolved
        };

        emit!(AnswerPosted {
            question: address,
            answer,
            decided_by,
        });
    }

    /// Sets the Answer the Reviewer chose at `now`, final at once. No request
    /// can be answered any more, so none is open.
    pub fn post_reviewer_answer(&mut self, answer: u8, now: i64) {
        self.answer = Some(answer);
        self.decided_by = Some(Decider::Reviewer);
        self.posted_at = Some(now);
        self.state = QuestionState::Resolved;
        self.requested_at = None;
    }

    /// Whether the Answer is final at `now`: the Question is Resolved, or it is
    /// Answered and its Review window has ended, whether or not anyone has
    /// recorded Resolved yet.
    pub fn is_final(&self, now: i64) -> Result<bool> {
        Ok(match self.state {
            QuestionState::Pending => false,
            QuestionState::Answered => self
                .get_review_window_end()?
                .is_some_and(|review_window_end| now >= review_window_end),
            QuestionState::Resolved => true,
        })
    }

    /// When the Review window ends, or `None` before an Answer is posted.
    fn get_review_window_end(&self) -> Result<Option<i64>> {
        let review_window = i64::try_from(self.review_window).map_err(|_| OpalError::Overflow)?;
        self.posted_at
            .map(|posted_at| {
                posted_at
                    .checked_add(review_window)
                    .ok_or_else(|| OpalError::Overflow.into())
            })
            .transpose()
    }
}

#[derive(AnchorSerialize, AnchorDeserialize, InitSpace, Clone, Copy, PartialEq, Eq, Debug)]
pub enum QuestionState {
    Pending,
    Answered,
    Resolved,
}

/// The Question's Specification file on Arweave.
#[derive(AnchorSerialize, AnchorDeserialize, InitSpace, Clone, PartialEq, Debug)]
pub struct Specification {
    /// The 32 bytes behind the 43-character base64url Arweave transaction ID.
    pub arweave_transaction_id: [u8; 32],
    /// Byte length.
    pub length: u32,
    pub sha256: [u8; 32],
}

#[derive(AnchorSerialize, AnchorDeserialize, InitSpace, Clone, Copy, PartialEq, Eq, Debug)]
pub enum Decider {
    Panel,
    Reviewer,
    /// The Question ran out of Attempts.
    AttemptsExceeded,
    /// The Deadline passed while the Question was Pending.
    DeadlineExceeded,
}

/// What an Integrator chooses when creating a Question. `None` takes the
/// default.
#[derive(AnchorSerialize, AnchorDeserialize, Clone, PartialEq, Debug)]
pub struct QuestionSettings {
    pub specification: Specification,
    pub outcome_count: u8,
    pub ask_time: i64,
    /// Defaults to 7 days after the Ask time.
    pub deadline: Option<i64>,
    /// Defaults to 12 hours.
    pub attempt_interval: Option<u64>,
    /// Defaults to 67.
    pub minimum_confidence: Option<u8>,
    pub reviewer: Option<Pubkey>,
    pub reviewer_can_overrule: bool,
    pub review_window: u64,
}
