use {
    crate::{
        error::OpalError, judge_report, Answer, Config, ConfigParams, Decider, Question, Report,
        ReportAccepted, CONFIG_SEED, FORWARDER_AUTHORITY_SEED, WORKFLOW_NAME_LENGTH,
        WORKFLOW_OWNER_LENGTH,
    },
    anchor_lang::prelude::*,
};

/// The accounts Chainlink's forwarder passes, in this order. The forwarder
/// hashes the list into the signed report, so the workflow builds it in the
/// same order.
#[derive(Accounts)]
pub struct OnReportAccountConstraints<'info> {
    /// CHECK: Chainlink's forwarder program owns it; Opal only checks its address.
    #[account(address = config.params.forwarder_state @ OpalError::WrongForwarderState)]
    pub forwarder_state: UncheckedAccount<'info>,

    /// The forwarder's authority for Opal, a PDA that only the forwarder can
    /// sign for.
    #[account(
        address = get_forwarder_authority(&config.params) @ OpalError::WrongForwarderAuthority
    )]
    pub forwarder_authority: Signer<'info>,

    #[account(mut)]
    pub question: Account<'info, Question>,

    #[account(
        seeds = [CONFIG_SEED],
        bump = config.bump
    )]
    pub config: Box<Account<'info, Config>>,
}

/// The metadata CRE's forwarder passes with every report.
#[derive(AnchorDeserialize)]
struct ReportMetadata {
    /// Changes with every deploy, so Opal doesn't check it.
    _workflow_cid: [u8; 32],
    workflow_name: [u8; WORKFLOW_NAME_LENGTH],
    workflow_owner: [u8; WORKFLOW_OWNER_LENGTH],
    _report_id: [u8; 2],
}

fn get_forwarder_authority(params: &ConfigParams) -> Pubkey {
    Pubkey::find_program_address(
        &[
            FORWARDER_AUTHORITY_SEED,
            params.forwarder_state.as_ref(),
            crate::ID.as_ref(),
        ],
        &params.forwarder_program,
    )
    .0
}

/// Checks that the report came from the forwarder for the trusted workflow
/// and decodes it. Once the Attempts module accepts it, an Uncounted run
/// closes the request without counting an Attempt. An Attempt result counts
/// the Attempt and posts the Answer it gives, or a Void Answer if it gives
/// none and the Question has run out of counted Attempts.
pub fn handle_on_report(
    context: Context<OnReportAccountConstraints>,
    metadata: Vec<u8>,
    report: Vec<u8>,
) -> Result<()> {
    let params = &context.accounts.config.params;
    let metadata =
        ReportMetadata::try_from_slice(&metadata).map_err(|_| OpalError::InvalidReportMetadata)?;
    require!(
        metadata.workflow_owner == params.workflow_owner,
        OpalError::WrongWorkflowOwner
    );
    require!(
        metadata.workflow_name == params.workflow_name,
        OpalError::WrongWorkflowName
    );
    let report = Report::try_from_slice(&report).map_err(|_| OpalError::InvalidReport)?;

    let question = &mut context.accounts.question;
    let address = question.key();
    let now = Clock::get()?.unix_timestamp;
    let attempts = match judge_report(question, report, now) {
        Ok(attempts) => attempts,
        Err(ignored) => {
            msg!("Ignoring the report: {}", ignored.get_reason());
            return Ok(());
        }
    };
    emit!(ReportAccepted {
        question: address,
        report,
    });
    let answer = match report {
        Report::UncountedRun { .. } => {
            attempts.close_request();
            msg!("Uncounted run: the request is closed without counting an Attempt");
            return Ok(());
        }
        Report::AttemptResult { answer, .. } => answer,
    };
    let out_of_attempts = attempts.count(now)?;
    // `NO_ANSWER`, or any index the Question has no Outcome at, means "no
    // Answer".
    if answer < question.outcome_count {
        let outcome = Answer::Outcome(answer);
        question.post_answer(address, outcome, Decider::Panel, now)?;
    } else if out_of_attempts {
        question.post_answer(address, Answer::Void, Decider::AttemptsExceeded, now)?;
    } else {
        msg!("No Answer: the Attempt is counted and the Question stays Pending");
    }
    Ok(())
}
