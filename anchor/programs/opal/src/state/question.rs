use {
    crate::{error::OpalError, AnswerPosted},
    anchor_lang::prelude::*,
};

/// A Question, at the PDA with seeds `question`, its creator and the creator's
/// 64-bit ID. The creator, the state and the Route come first, at fixed
/// offsets, so indexers can filter on them.
#[account]
#[derive(InitSpace, PartialEq, Debug)]
pub struct Question {
    pub creator: Pubkey,
    pub state: QuestionState,
    pub route: Route,
    pub id: u64,
    pub specification: Specification,
    pub outcome_count: u8,
    pub ask_time: i64,
    pub deadline: i64,
    // The Route would read better as an enum whose variants carry their Steps'
    // settings, but `cre generate-bindings solana` refuses an IDL with an enum
    // whose variants carry data: smartcontractkit/cre-cli#649. Until it
    // doesn't (jewl-labs/opal#97), each Step's settings are an `Option` that
    // only Opal writes, to match the Route.
    /// `Some` on both Panel Routes.
    pub panel_settings: Option<PanelSettings>,
    /// `Some` only on the Reviewed panel.
    pub review_settings: Option<ReviewSettings>,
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
    // it can (jewl-labs/opal#97), unless this index-or-`VOID_ANSWER` shape
    // keeps serving well.
    pub answer: Option<u8>,
    pub decided_by: Option<Decider>,
    pub posted_at: Option<i64>,
    /// When the Answer becomes final, so the Integrator can settle once
    /// `final_at <= now`. `None` while Pending.
    pub final_at: Option<i64>,
    pub bump: u8,
}

impl Question {
    /// Posts a Pending Question's Answer at `now` and emits `AnswerPosted`. On
    /// the Independent panel the Question becomes Resolved, final at once. On
    /// the Reviewed panel it becomes Answered, final when the Review window
    /// that starts now ends.
    pub fn post_answer(
        &mut self,
        address: Pubkey,
        answer: u8,
        decided_by: Decider,
        now: i64,
    ) -> Result<()> {
        let (state, final_at) = match self.route {
            Route::IndependentPanel => (QuestionState::Resolved, now),
            Route::ReviewedPanel => {
                let review_window = i64::try_from(self.get_review_settings()?.review_window)
                    .map_err(|_| OpalError::Overflow)?;
                let review_window_end =
                    now.checked_add(review_window).ok_or(OpalError::Overflow)?;
                (QuestionState::Answered, review_window_end)
            }
        };
        self.answer = Some(answer);
        self.decided_by = Some(decided_by);
        self.posted_at = Some(now);
        self.final_at = Some(final_at);
        self.state = state;

        emit!(AnswerPosted {
            question: address,
            answer,
            decided_by,
        });
        Ok(())
    }

    /// Sets the Answer the Reviewer chose at `now`, final at once. No request
    /// can be answered any more, so none is open.
    pub fn post_reviewer_answer(&mut self, answer: u8, now: i64) {
        self.answer = Some(answer);
        self.decided_by = Some(Decider::Reviewer);
        self.posted_at = Some(now);
        self.final_at = Some(now);
        self.state = QuestionState::Resolved;
        self.requested_at = None;
    }

    /// Whether the Answer is final at `now`, whether or not anyone has
    /// recorded Resolved yet.
    pub fn is_final(&self, now: i64) -> bool {
        self.final_at.is_some_and(|final_at| now >= final_at)
    }

    /// The Panel settings, which only a Question on a Panel Route has.
    pub fn get_panel_settings(&self) -> Result<&PanelSettings> {
        self.panel_settings
            .as_ref()
            .ok_or_else(|| OpalError::NotPanelRoute.into())
    }

    /// The Review settings, which only a Question on the Reviewed panel has.
    pub fn get_review_settings(&self) -> Result<&ReviewSettings> {
        self.review_settings
            .as_ref()
            .ok_or_else(|| OpalError::NotReviewedPanel.into())
    }
}

#[derive(AnchorSerialize, AnchorDeserialize, InitSpace, Clone, Copy, PartialEq, Eq, Debug)]
pub enum QuestionState {
    Pending,
    Answered,
    Resolved,
}

/// How a Question gets its Answer. The Integrator picks it by calling that
/// Route's creation instruction, and it never changes.
#[derive(AnchorSerialize, AnchorDeserialize, InitSpace, Clone, Copy, PartialEq, Eq, Debug)]
pub enum Route {
    /// The Panel alone: its Answer is final as soon as it is posted.
    IndependentPanel,
    /// The Panel, then Review.
    ReviewedPanel,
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

/// What an Integrator chooses for a Question on every Route.
#[derive(AnchorSerialize, AnchorDeserialize, Clone, PartialEq, Debug)]
pub struct QuestionSettings {
    pub specification: Specification,
    pub outcome_count: u8,
    pub ask_time: i64,
    /// Defaults to 7 days after the Ask time.
    pub deadline: Option<i64>,
}

/// The Panel's settings on a Panel Route. An Integrator that gives none gets
/// `DEFAULT_ATTEMPT_INTERVAL` and `DEFAULT_MINIMUM_CONFIDENCE`.
#[derive(AnchorSerialize, AnchorDeserialize, InitSpace, Clone, PartialEq, Debug)]
pub struct PanelSettings {
    /// Seconds between counted Attempts, from 15 minutes to 10 days.
    pub attempt_interval: u64,
    /// Whole percent, from 51 to 100.
    pub minimum_confidence: u8,
}

/// The Review settings on the Reviewed panel.
#[derive(AnchorSerialize, AnchorDeserialize, InitSpace, Clone, PartialEq, Debug)]
pub struct ReviewSettings {
    pub reviewer: Pubkey,
    pub reviewer_can_overrule: bool,
    /// Seconds after the Answer is posted during which the Reviewer can act,
    /// from 1 second to 10 days.
    pub review_window: u64,
}
