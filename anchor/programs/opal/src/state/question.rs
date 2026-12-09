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
    // TODO(jewl-labs/opal#97): the Route would read better as an enum whose
    // variants carry their Steps' configurations, but `cre generate-bindings
    // solana` refuses an IDL with an enum whose variants carry data:
    // smartcontractkit/cre-cli#649. Until it doesn't, each Step's
    // configuration is an `Option` that only Opal writes, to match the Route.
    /// `Some` on every Route with a Panel Step.
    pub panel_config: Option<PanelConfig>,
    /// `Some` only on the Reviewed panel.
    pub review_config: Option<ReviewConfig>,
    /// `Some` only on the Trusted attester.
    pub attest_config: Option<AttestConfig>,
    pub counted_attempts: u8,
    /// The number of the latest Attempt request, or 0 before the first.
    pub request_number: u32,
    /// When the open Attempt request was made, or `None` if no request is open.
    pub requested_at: Option<i64>,
    pub last_counted_attempt_at: Option<i64>,
    /// The Outcome index the Answer names, or `VOID_ANSWER` if it is Void.
    /// `None` while Pending.
    // TODO(jewl-labs/opal#97): this would read better as an enum with an
    // `Outcome(u8)` variant, but `cre generate-bindings solana` can't generate
    // TypeScript for enums whose variants carry data yet:
    // smartcontractkit/cre-cli#649. Switch back once it can, unless this
    // index-or-`VOID_ANSWER` shape keeps serving well.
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
    /// the Independent panel and the Trusted attester the Question becomes
    /// Resolved, final at once. On the Reviewed panel it becomes Answered,
    /// final when the Review window that starts now ends.
    pub fn post_answer(
        &mut self,
        address: Pubkey,
        answer: u8,
        decided_by: Decider,
        now: i64,
    ) -> Result<()> {
        let (state, final_at) = match self.route {
            Route::IndependentPanel | Route::TrustedAttester => (QuestionState::Resolved, now),
            Route::ReviewedPanel => {
                let review_window = i64::try_from(self.get_review_config()?.review_window)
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

    /// Refuses unless the Question is Pending and `now` is from its Ask time
    /// until just before its Deadline: when an Attempt can be requested, or
    /// the Attester can post.
    pub fn require_open_for_answer(&self, now: i64) -> Result<()> {
        require!(now >= self.ask_time, OpalError::BeforeAskTime);
        require!(now < self.deadline, OpalError::AtOrAfterDeadline);
        require!(
            self.state == QuestionState::Pending,
            OpalError::QuestionNotPending
        );
        Ok(())
    }

    /// Whether the Answer is final at `now`, whether or not anyone has
    /// recorded Resolved yet.
    pub fn is_final(&self, now: i64) -> bool {
        self.final_at.is_some_and(|final_at| now >= final_at)
    }

    /// The Panel configuration, which only a Question on a Route with a Panel
    /// Step has.
    pub fn get_panel_config(&self) -> Result<&PanelConfig> {
        self.panel_config
            .as_ref()
            .ok_or_else(|| OpalError::NoPanelStep.into())
    }

    /// The Review configuration, which only a Question on the Reviewed panel has.
    pub fn get_review_config(&self) -> Result<&ReviewConfig> {
        self.review_config
            .as_ref()
            .ok_or_else(|| OpalError::NotReviewedPanel.into())
    }

    /// The Attest configuration, which only a Question on the Trusted attester
    /// has.
    pub fn get_attest_config(&self) -> Result<&AttestConfig> {
        self.attest_config
            .as_ref()
            .ok_or_else(|| OpalError::NotTrustedAttester.into())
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
    /// Attest alone: the Attester the Integrator names posts the Answer, final
    /// at once.
    TrustedAttester,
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
    Attester,
}

/// What an Integrator chooses for a Question on every Route.
#[derive(AnchorSerialize, AnchorDeserialize, Clone, PartialEq, Debug)]
pub struct QuestionConfig {
    pub specification: Specification,
    pub outcome_count: u8,
    pub ask_time: i64,
    /// Defaults to 7 days after the Ask time.
    pub deadline: Option<i64>,
}

/// The Panel configuration on a Route with a Panel Step. An Integrator that
/// gives none gets `DEFAULT_ATTEMPT_INTERVAL` and `DEFAULT_MINIMUM_CONFIDENCE`.
#[derive(AnchorSerialize, AnchorDeserialize, InitSpace, Clone, PartialEq, Debug)]
pub struct PanelConfig {
    /// Seconds between counted Attempts, from 15 minutes to 10 days.
    pub attempt_interval: u64,
    /// Whole percent, from 51 to 100.
    pub minimum_confidence: u8,
}

/// The Review configuration on the Reviewed panel.
#[derive(AnchorSerialize, AnchorDeserialize, InitSpace, Clone, PartialEq, Debug)]
pub struct ReviewConfig {
    pub reviewer: Pubkey,
    pub reviewer_can_overrule: bool,
    /// Seconds after the Answer is posted during which the Reviewer can act,
    /// from 1 second to 10 days.
    pub review_window: u64,
}

/// The Attest configuration on the Trusted attester.
#[derive(AnchorSerialize, AnchorDeserialize, InitSpace, Clone, PartialEq, Debug)]
pub struct AttestConfig {
    /// The address that posts the Answer, signing directly or through a CPI.
    /// Opal checks nothing about its Answer but that it names an Outcome or
    /// Void: checking the Specification's rules is up to the Attester.
    pub attester: Pubkey,
}
