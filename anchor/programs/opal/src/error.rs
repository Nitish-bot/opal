use anchor_lang::prelude::*;

#[error_code]
pub enum OpalError {
    #[msg("Only the program's upgrade authority can initialize the Config")]
    NotUpgradeAuthority,
    #[msg("Only the Admin can update the Config")]
    NotAdmin,
    #[msg("A time or duration is too large")]
    TimeOverflow,
    #[msg("Attempts can't be requested before the Question's Ask time")]
    BeforeAskTime,
    #[msg("The Question has used every Attempt request number")]
    TooManyRequests,
    #[msg("The Question has already counted the most Attempts it can")]
    TooManyAttempts,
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
