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
    #[msg("The Deadline must be after the Ask time")]
    DeadlineNotAfterAskTime,
    #[msg("The Attempt interval is too short")]
    AttemptIntervalTooShort,
    #[msg("The minimum confidence is out of range")]
    InvalidMinimumConfidence,
    #[msg("Overrule permission and a Review window need a Reviewer")]
    ReviewWithoutReviewer,
    #[msg("A Reviewer needs a Review window longer than zero")]
    ZeroReviewWindow,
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
}
