use {
    crate::{Answer, Decider, Report},
    anchor_lang::prelude::*,
};

/// Emitted when anyone requests an Attempt. The CRE workflow's Solana log
/// trigger starts one run for each.
#[event]
#[derive(PartialEq, Debug)]
pub struct AttemptRequested {
    pub question: Pubkey,
    pub request_number: u32,
}

/// Emitted when the Reviewer Vetoes a Question, whose Answer is then Void.
#[event]
#[derive(PartialEq, Debug)]
pub struct Vetoed {
    pub question: Pubkey,
}

/// Emitted when the Reviewer Overrules a Question, whose Answer is then the
/// Outcome at index `outcome`.
#[event]
#[derive(PartialEq, Debug)]
pub struct Overruled {
    pub question: Pubkey,
    pub outcome: u8,
}

/// Emitted when anyone records an Answered Question as Resolved after its
/// Review window has ended.
#[event]
#[derive(PartialEq, Debug)]
pub struct Finalized {
    pub question: Pubkey,
}

#[event]
#[derive(PartialEq, Debug)]
pub struct AnswerPosted {
    pub question: Pubkey,
    pub answer: Answer,
    pub decided_by: Decider,
}

/// Emitted when Opal accepts a report for a Question's open Attempt request:
/// an Attempt result, which counted an Attempt, or an Uncounted run, after
/// which a new request can be made at once.
#[event]
#[derive(PartialEq, Debug)]
pub struct ReportAccepted {
    pub question: Pubkey,
    pub report: Report,
}
