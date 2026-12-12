use {
    crate::{
        error::OpalError, AnswerPosted, Attempts, AttestConfig, PanelConfig, ReviewConfig,
        RouteConfig,
    },
    anchor_lang::prelude::*,
};

/// A Question, at the PDA with seeds `question`, its creator and the creator's
/// 64-bit ID. The creator, the state and the Route come first, at fixed
/// offsets, so indexers can filter on them: the Route's byte is the first byte
/// of `route`.
#[account]
#[derive(InitSpace, PartialEq, Debug)]
pub struct Question {
    pub creator: Pubkey,
    pub state: QuestionState,
    pub route: RouteConfig,
    pub id: u64,
    pub specification: Specification,
    pub outcome_count: u8,
    pub ask_time: i64,
    pub deadline: i64,
    /// `Some` if the Route has a Panel Step.
    pub attempts: Option<Attempts>,
    /// `None` while Pending.
    pub answer: Option<Answer>,
    pub decided_by: Option<Decider>,
    pub posted_at: Option<i64>,
    /// When the Answer becomes final, so the Integrator can settle once
    /// `final_at <= now`. `None` while Pending.
    pub final_at: Option<i64>,
    pub bump: u8,
}

impl Question {
    /// Posts a Pending Question's Answer at `now`, closes any open Attempt
    /// request and emits `AnswerPosted`. On a Route with a Review Step the
    /// Question becomes Answered, final when the Review window that starts
    /// now ends. On any other it becomes Resolved, final at once.
    pub fn post_answer(
        &mut self,
        address: Pubkey,
        answer: Answer,
        decided_by: Decider,
        now: i64,
    ) -> Result<()> {
        let (state, final_at) = match self.route.get_review_config() {
            Some(review_config) => (QuestionState::Answered, review_config.get_final_at(now)?),
            None => (QuestionState::Resolved, now),
        };
        self.answer = Some(answer);
        self.decided_by = Some(decided_by);
        self.posted_at = Some(now);
        self.final_at = Some(final_at);
        self.state = state;
        self.close_request();

        emit!(AnswerPosted {
            question: address,
            answer,
            decided_by,
        });
        Ok(())
    }

    /// Sets the Answer the Reviewer chose at `now`, final at once, and closes
    /// any open Attempt request.
    pub fn post_reviewer_answer(&mut self, answer: Answer, now: i64) {
        self.answer = Some(answer);
        self.decided_by = Some(Decider::Reviewer);
        self.posted_at = Some(now);
        self.final_at = Some(now);
        self.state = QuestionState::Resolved;
        self.close_request();
    }

    fn close_request(&mut self) {
        if let Some(attempts) = &mut self.attempts {
            attempts.close_request();
        }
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

    /// The Answer to settle on: `Some` once it is final at `now`, and `None`
    /// while the Question is Pending or before `final_at`. An Integrator's
    /// program settles from this alone.
    pub fn get_final_answer(&self, now: i64) -> Option<Answer> {
        self.answer.filter(|_| self.is_final(now))
    }

    /// The Panel configuration, the defaults if the Integrator gave none.
    /// Refuses unless the Route has a Panel Step.
    pub fn get_panel_config(&self) -> Result<PanelConfig> {
        self.route
            .get_panel_config()
            .ok_or_else(|| OpalError::NoPanelStep.into())
    }

    /// Refuses unless the Route has a Panel Step.
    pub fn get_attempts_mut(&mut self) -> Result<&mut Attempts> {
        self.attempts
            .as_mut()
            .ok_or_else(|| OpalError::NoPanelStep.into())
    }

    /// Refuses unless the Route has a Review Step.
    pub fn get_review_config(&self) -> Result<&ReviewConfig> {
        self.route
            .get_review_config()
            .ok_or_else(|| OpalError::NoReviewStep.into())
    }

    /// Refuses unless the Route has an Attest Step.
    pub fn get_attest_config(&self) -> Result<&AttestConfig> {
        self.route
            .get_attest_config()
            .ok_or_else(|| OpalError::NoAttestStep.into())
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

/// A Question's Answer: one of its Outcomes, or Void.
#[derive(AnchorSerialize, AnchorDeserialize, InitSpace, Clone, Copy, PartialEq, Eq, Debug)]
pub enum Answer {
    /// The Outcome at this index, counted from 0 in the Specification's order.
    Outcome(u8),
    Void,
}

#[derive(AnchorSerialize, AnchorDeserialize, InitSpace, Clone, Copy, PartialEq, Eq, Debug)]
pub enum Decider {
    Panel,
    Reviewer,
    /// The Question ran out of counted Attempts.
    AttemptsExceeded,
    /// The Deadline passed while the Question was Pending.
    DeadlineExceeded,
    Attester,
    /// The Question ran out of Attempt requests: Opal's fault, not the
    /// Integrator's or the Panel's.
    RequestsExceeded,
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
