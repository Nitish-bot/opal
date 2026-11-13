use anchor_lang::prelude::*;

#[error_code]
pub enum OpalError {
    #[msg("Invalid assertion state for this transition")]
    InvalidState,
    #[msg("Operation deadline has already passed")]
    DeadlinePassed,
    #[msg("Operation deadline has not been reached yet")]
    DeadlineNotReached,
    #[msg("Assertion has already been disputed")]
    AssertionAlreadyDisputed,
    #[msg("Vote dispute already exists")]
    VoteDisputeAlreadyExists,
    #[msg("LLM outcome is missing")]
    LlmOutcomeMissing,
    #[msg("Invalid outcome code")]
    InvalidOutcomeCode,
    #[msg("Math overflow")]
    MathOverflow,
    #[msg("Caller is not authorized")]
    Unauthorized,
    #[msg("Token mint does not match protocol config")]
    InvalidMint,
    #[msg("Protocol config invariants are invalid")]
    ConfigInvariantViolation,
    #[msg("Dispute has already been settled")]
    AlreadySettled,
    #[msg("Challenge deadline is missing")]
    MissingChallengeDeadline,
    #[msg("Assertion statement is empty")]
    StatementEmpty,
    #[msg("Assertion statement exceeds max length")]
    StatementTooLong,
    #[msg("Assertion statement must be printable ASCII")]
    InvalidStatementCharacter,
    #[msg("Resolution spec ID must not be all zeros")]
    InvalidResolutionSpec,
    #[msg("Invalid treasury token account")]
    InvalidTreasuryAccount,
    #[msg("Invalid asserter token account")]
    InvalidAsserterTokenAccount,
    #[msg("Invalid disputer token account")]
    InvalidDisputerTokenAccount,
    #[msg("Insufficient balance in bond vault")]
    InsufficientVaultBalance,
    #[msg("Participant bond must be greater than zero")]
    InvalidParticipantBond,
    #[msg("Invalid window configuration")]
    InvalidWindowConfiguration,
}
