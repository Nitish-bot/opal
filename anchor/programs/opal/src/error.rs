use anchor_lang::prelude::*;

#[error_code]
pub enum OpalError {
    #[msg("Only the program's upgrade authority can initialize the Config")]
    NotUpgradeAuthority,
    #[msg("Only the Admin can update the Config")]
    NotAdmin,
    #[msg("A time, duration or count is too large")]
    Overflow,
    #[msg("Attempts can't be requested before the Question's Ask time")]
    BeforeAskTime,
    #[msg("Attempts can't be requested at or after the Question's Deadline")]
    AtOrAfterDeadline,
    #[msg("The Question has used all three of its counted Attempts")]
    NoAttemptsLeft,
    #[msg("The Question isn't Pending")]
    QuestionNotPending,
    #[msg("The Question's Attempt interval hasn't passed since its last counted Attempt")]
    AttemptIntervalNotPassed,
    #[msg("Another Attempt request is open and less than 15 minutes old")]
    RequestStillOpen,
    #[msg("A Question can't be voided before its Deadline")]
    BeforeDeadline,
    #[msg("The report didn't come from the forwarder state in the Config")]
    WrongForwarderState,
    #[msg("The report wasn't signed by the forwarder's authority for Opal")]
    WrongForwarderAuthority,
    #[msg("The report's metadata isn't the 64 bytes CRE sends")]
    InvalidReportMetadata,
    #[msg("The report came from a workflow owner the Config doesn't trust")]
    WrongWorkflowOwner,
    #[msg("The report came from a workflow name the Config doesn't trust")]
    WrongWorkflowName,
    #[msg("The report's payload isn't 5 bytes: a request number, then an Answer")]
    InvalidReportPayload,
}
