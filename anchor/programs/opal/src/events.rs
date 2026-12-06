use {
    crate::{Answer, Decider},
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

#[event]
#[derive(PartialEq, Debug)]
pub struct AnswerPosted {
    pub question: Pubkey,
    pub answer: Answer,
    pub decided_by: Decider,
}
