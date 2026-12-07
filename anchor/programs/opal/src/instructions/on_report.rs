use {
    crate::{
        error::OpalError, Answer, Config, ConfigSettings, Decider, Question, QuestionState,
        CONFIG_SEED, FORWARDER_AUTHORITY_SEED, MAX_COUNTED_ATTEMPTS, WORKFLOW_NAME_LENGTH,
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
    #[account(address = config.settings.forwarder_state @ OpalError::WrongForwarderState)]
    pub forwarder_state: UncheckedAccount<'info>,

    /// The forwarder's authority for Opal, a PDA that only the forwarder can
    /// sign for.
    #[account(
        address = get_forwarder_authority(&config.settings) @ OpalError::WrongForwarderAuthority
    )]
    pub forwarder_authority: Signer<'info>,

    #[account(mut)]
    pub question: Account<'info, Question>,

    #[account(
        seeds = [CONFIG_SEED],
        bump = config.bump
    )]
    pub config: Account<'info, Config>,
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

/// What the workflow reports: the number of the Attempt request it answers,
/// then an Outcome index, or 255 for "no Answer".
#[derive(AnchorDeserialize)]
struct ReportPayload {
    request_number: u32,
    answer: u8,
}

fn get_forwarder_authority(settings: &ConfigSettings) -> Pubkey {
    Pubkey::find_program_address(
        &[
            FORWARDER_AUTHORITY_SEED,
            settings.forwarder_state.as_ref(),
            crate::ID.as_ref(),
        ],
        &settings.forwarder_program,
    )
    .0
}

pub fn handle_on_report(
    context: Context<OnReportAccountConstraints>,
    metadata: Vec<u8>,
    report: Vec<u8>,
) -> Result<()> {
    let settings = &context.accounts.config.settings;
    let metadata =
        ReportMetadata::try_from_slice(&metadata).map_err(|_| OpalError::InvalidReportMetadata)?;
    require!(
        metadata.workflow_owner == settings.workflow_owner,
        OpalError::WrongWorkflowOwner
    );
    require!(
        metadata.workflow_name == settings.workflow_name,
        OpalError::WrongWorkflowName
    );
    let payload =
        ReportPayload::try_from_slice(&report).map_err(|_| OpalError::InvalidReportPayload)?;

    let question = &mut context.accounts.question;
    let now = Clock::get()?.unix_timestamp;
    // Reports that change nothing succeed, so the forwarder doesn't retry them.
    if question.state != QuestionState::Pending {
        msg!("Ignoring the report: the Question isn't Pending");
        return Ok(());
    }
    if question.requested_at.is_none() || payload.request_number != question.request_number {
        msg!("Ignoring the report: it isn't for the open Attempt request");
        return Ok(());
    }
    if now >= question.deadline {
        msg!("Ignoring the report: the Question's Deadline has passed");
        return Ok(());
    }

    question.counted_attempts = question
        .counted_attempts
        .checked_add(1)
        .ok_or(OpalError::Overflow)?;
    question.last_counted_attempt_at = Some(now);
    question.requested_at = None;

    // 255, or any index the Question has no Outcome at, means "no Answer".
    let address = question.key();
    if payload.answer < question.outcome_count {
        question.post_answer(
            address,
            Answer::Outcome(payload.answer),
            Decider::Panel,
            now,
        );
    } else if question.counted_attempts == MAX_COUNTED_ATTEMPTS {
        question.post_answer(address, Answer::Void, Decider::AttemptsExceeded, now);
    } else {
        msg!("No Answer: the Attempt is counted and the Question stays Pending");
    }
    Ok(())
}
