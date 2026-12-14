//! The Attempt request lifecycle: requesting an Attempt, judging a report,
//! counting an Attempt, closing the request after an Uncounted run, and
//! closing the open request once an Answer is posted.

use {
    crate::{error::OpalError, PanelConfig, Question, QuestionState, SECONDS_PER_MINUTE},
    anchor_lang::prelude::*,
};

/// Counted Attempts a Question gets before its Answer is Void.
#[constant]
pub const MAX_COUNTED_ATTEMPTS: u8 = 3;

/// Attempt requests a Question gets, renewals included. The request after the
/// last gives the Question a Void Answer decided by `RequestsExceeded`.
#[constant]
pub const MAX_ATTEMPT_REQUESTS: u32 = 10;

/// Seconds an Attempt request stays open without a report. After that, anyone
/// can renew it with a new request number, which counts no Attempt. A request
/// goes without a report when its run stops before reporting.
#[constant]
pub const RENEWAL_DELAY: i64 = SECONDS_PER_MINUTE as i64;

/// A single Panel member's pick in an `AttemptResult` report.
#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq, Debug)]
pub enum MemberPick {
    /// An Outcome index and confidence in basis points.
    Outcome { index: u8, confidence: u16 },
    /// The member concluded there is not enough evidence yet or refused.
    Unknown,
    /// The member failed to produce a valid reply.
    Failed,
}

/// What the workflow reports for an Attempt request, through Chainlink's
/// forwarder.
#[derive(AnchorSerialize, AnchorDeserialize, Clone, PartialEq, Eq, Debug)]
pub enum Report {
    /// The run asked the Panel and reports each selected member's pick in slot
    /// order.
    AttemptResult {
        request_number: u32,
        picks: Vec<MemberPick>,
    },
    /// The Specification failed its checks or no Arweave gateway served matching
    /// bytes, so Opal counts an Attempt without calling the Panel.
    SpecificationRejected { request_number: u32 },
    /// The run failed through Opal's or Arweave's fault before asking the
    /// Panel, so Opal closes the request without counting an Attempt.
    UncountedRun { request_number: u32 },
}

impl Report {
    pub fn get_request_number(&self) -> u32 {
        match self {
            Report::AttemptResult { request_number, .. }
            | Report::SpecificationRejected { request_number }
            | Report::UncountedRun { request_number } => *request_number,
        }
    }
}

/// A Question's Attempts and Attempt requests.
#[derive(AnchorSerialize, AnchorDeserialize, InitSpace, Clone, Default, PartialEq, Debug)]
pub struct Attempts {
    pub counted: u8,
    /// The number of the latest Attempt request, or 0 before the first.
    pub request_number: u32,
    /// When the open Attempt request was made, or `None` if no request is open.
    pub requested_at: Option<i64>,
    pub last_counted_at: Option<i64>,
}

/// What an Attempt request led to.
pub enum AttemptRequestResult {
    /// It opened the request with this number.
    Opened(u32),
    /// The Question has had every Attempt request it gets, so its Answer is
    /// Void.
    LimitReached,
}

/// Why Opal ignores a report. An ignored report succeeds, so the forwarder
/// doesn't retry it.
pub enum ReportIgnoreReason {
    NotPending,
    NotForOpenRequest,
    DeadlinePassed,
}

impl ReportIgnoreReason {
    pub fn get_reason(&self) -> &'static str {
        match self {
            ReportIgnoreReason::NotPending => "the Question isn't Pending",
            ReportIgnoreReason::NotForOpenRequest => "it isn't for the open Attempt request",
            ReportIgnoreReason::DeadlinePassed => "the Question's Deadline has passed",
        }
    }
}

impl Attempts {
    /// Opens an Attempt request at `now`, renewing an open one that has gone
    /// `RENEWAL_DELAY` without a report. Refuses while a request is open.
    /// Once the Question has had `MAX_ATTEMPT_REQUESTS`, opens none and
    /// returns `LimitReached`, without waiting for the Attempt interval, which
    /// only spaces out Attempts. Otherwise refuses until the Attempt interval
    /// has passed since the last counted Attempt.
    pub fn request(
        &mut self,
        panel_config: &PanelConfig,
        now: i64,
    ) -> Result<AttemptRequestResult> {
        if let Some(requested_at) = self.requested_at {
            let renewable_at = requested_at
                .checked_add(RENEWAL_DELAY)
                .ok_or(OpalError::Overflow)?;
            require!(now >= renewable_at, OpalError::RequestStillOpen);
        }
        if self.request_number == MAX_ATTEMPT_REQUESTS {
            return Ok(AttemptRequestResult::LimitReached);
        }
        if let Some(last_counted_at) = self.last_counted_at {
            let next_attempt_at = panel_config.get_next_attempt_at(last_counted_at)?;
            require!(now >= next_attempt_at, OpalError::AttemptIntervalNotPassed);
        }
        self.request_number = self
            .request_number
            .checked_add(1)
            .ok_or(OpalError::Overflow)?;
        self.requested_at = Some(now);
        Ok(AttemptRequestResult::Opened(self.request_number))
    }

    /// Counts the Attempt for the open request at `now` and closes the
    /// request. Returns whether the Question has run out of counted Attempts.
    pub fn count(&mut self, now: i64) -> Result<bool> {
        self.counted = self.counted.checked_add(1).ok_or(OpalError::Overflow)?;
        self.last_counted_at = Some(now);
        self.close_request();
        Ok(self.counted == MAX_COUNTED_ATTEMPTS)
    }

    /// Closes the open request, if any, so no report for it changes the
    /// Question. Posting any Answer and an Uncounted run call it. It counts no
    /// Attempt and leaves the Attempt interval running from the last counted
    /// Attempt, so a new request can follow at once.
    pub fn close_request(&mut self) {
        self.requested_at = None;
    }
}

/// Judges a report of any kind that lands at `now`: Opal accepts it only for
/// the open request of a Pending Question, before its Deadline. Returns the
/// Question's Attempts, to count the report's Attempt on or close the request.
pub fn judge_report<'a>(
    question: &'a mut Question,
    report: &Report,
    now: i64,
) -> std::result::Result<&'a mut Attempts, ReportIgnoreReason> {
    let request_number = report.get_request_number();
    if question.state != QuestionState::Pending {
        return Err(ReportIgnoreReason::NotPending);
    }
    // A Question without a Panel Step has no Attempts, so no request is open.
    let attempts = question
        .attempts
        .as_mut()
        .filter(|attempts| {
            attempts.requested_at.is_some() && request_number == attempts.request_number
        })
        .ok_or(ReportIgnoreReason::NotForOpenRequest)?;
    if now >= question.deadline {
        return Err(ReportIgnoreReason::DeadlinePassed);
    }
    Ok(attempts)
}
