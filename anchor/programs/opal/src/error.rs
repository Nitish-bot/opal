use anchor_lang::prelude::*;

#[error_code]
pub enum OpalError {
    #[msg("Only the program's upgrade authority can initialize the Config")]
    NotUpgradeAuthority,
    #[msg("Only the Admin can update the Config or a Route's account")]
    NotAdmin,
    #[msg("A time, duration or count is too large")]
    Overflow,
    #[msg("The Question's Ask time hasn't come")]
    BeforeAskTime,
    #[msg("The Question's Deadline has been reached")]
    AtOrAfterDeadline,
    #[msg("The Question isn't Pending")]
    QuestionNotPending,
    #[msg("The Question's Attempt interval hasn't passed since its last counted Attempt")]
    AttemptIntervalNotPassed,
    #[msg("Another Attempt request is still open")]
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
    #[msg("The Question's Outcome count is out of range")]
    InvalidOutcomeCount,
    #[msg("The Specification's byte length is out of range")]
    InvalidSpecificationLength,
    #[msg("The Deadline is out of range")]
    InvalidDeadline,
    #[msg("The Attempt interval is out of range")]
    InvalidAttemptInterval,
    #[msg("The minimum confidence is out of range")]
    InvalidMinimumConfidence,
    #[msg("The Review window is out of range")]
    InvalidReviewWindow,
    #[msg("The Question's Route has no Review Step")]
    NoReviewStep,
    #[msg("The Question's Route has no Panel Step")]
    NoPanelStep,
    #[msg("Only the Question's Reviewer can Veto or Overrule it")]
    NotReviewer,
    #[msg("The Question's Answer is final")]
    AnswerFinal,
    #[msg("The Question isn't Answered")]
    QuestionNotAnswered,
    #[msg("The Question's Reviewer isn't allowed to Overrule")]
    OverruleNotAllowed,
    #[msg("The Question has no Outcome at that index")]
    InvalidOutcome,
    #[msg("The Question's Review window hasn't ended")]
    ReviewWindowOpen,
    #[msg("The Question's Route has no Attest Step")]
    NoAttestStep,
    #[msg("Only the Question's Attester can post its Answer")]
    NotAttester,
    #[msg("The Ask time is in the past")]
    AskTimeInPast,
    #[msg("The Route account is another Route's")]
    WrongRouteSettings,
}
