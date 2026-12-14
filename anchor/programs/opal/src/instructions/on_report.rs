use {
    crate::{
        error::OpalError, judge_report, Answer, Config, ConfigParams, Decider, PanelDecision,
        Question, Report, ReportAccepted, CONFIG_SEED, FORWARDER_AUTHORITY_SEED,
        WORKFLOW_NAME_LENGTH, WORKFLOW_OWNER_LENGTH,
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
/// and decodes it. Once the Attempts module accepts it, an Uncounted run or an
/// Attempt result whose failed members could have reached the Threshold closes
/// the request without counting an Attempt. Otherwise Opal counts the Attempt
/// and posts the winning Outcome or a Void Answer if counted Attempts run out.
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
    let outcome_count = question.outcome_count;
    let maybe_panel_config = question.route.get_panel_config();
    let now = Clock::get()?.unix_timestamp;
    let attempts = match judge_report(question, &report, now) {
        Ok(attempts) => attempts,
        Err(ignored) => {
            msg!("Ignoring the report: {}", ignored.get_reason());
            return Ok(());
        }
    };
    let decision = match &report {
        Report::UncountedRun { .. } => PanelDecision::Uncounted,
        Report::SpecificationRejected { .. } => PanelDecision::NoAnswer,
        Report::AttemptResult { picks, .. } => {
            let panel_config = maybe_panel_config.ok_or(OpalError::NoPanelStep)?;
            panel_config.decide(picks, outcome_count)?
        }
    };
    emit!(ReportAccepted {
        question: address,
        report,
    });
    match decision {
        PanelDecision::Uncounted => {
            attempts.close_request();
            msg!("Uncounted run: the request is closed without counting an Attempt");
        }
        PanelDecision::Answer(outcome) => {
            attempts.count(now)?;
            question.post_answer(address, Answer::Outcome(outcome), Decider::Panel, now)?;
        }
        PanelDecision::NoAnswer => {
            if attempts.count(now)? {
                question.post_answer(address, Answer::Void, Decider::AttemptsExceeded, now)?;
            } else {
                msg!("No Answer: the Attempt is counted and the Question stays Pending");
            }
        }
    }
    Ok(())
}
