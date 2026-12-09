//! Test-only: stands in for an Integrator's program, creating Opal Questions
//! on each Route through a CPI that its PDA signs as the creator, and posting
//! Answers through a CPI that another of its PDAs signs as the Attester.

use {
    anchor_lang::prelude::*,
    opal::{
        cpi::accounts::{
            AttestAccountConstraints as OpalAttestAccounts,
            CreateQuestionAccountConstraints as OpalAccounts,
        },
        program::Opal,
        AttestConfig, PanelConfig, QuestionConfig, ReviewConfig,
    },
};

declare_id!("6ZQzy59FijvqXnwkg26gL7NPwjt5ty9wXAtvNj5tHu8");

#[constant]
pub const CREATOR_SEED: &[u8] = b"creator";

#[constant]
pub const ATTESTER_SEED: &[u8] = b"attester";

#[program]
pub mod opal_test_caller {
    use super::*;

    pub fn create_independent_panel_question(
        context: Context<CreateQuestionAccountConstraints>,
        id: u64,
        question_config: QuestionConfig,
        panel_config: Option<PanelConfig>,
    ) -> Result<()> {
        let signer_seeds: &[&[&[u8]]] = &[&[CREATOR_SEED, &[context.bumps.creator]]];
        opal::cpi::create_independent_panel_question(
            build_opal_context(context.accounts, signer_seeds),
            id,
            question_config,
            panel_config,
        )
    }

    pub fn create_reviewed_panel_question(
        context: Context<CreateQuestionAccountConstraints>,
        id: u64,
        question_config: QuestionConfig,
        panel_config: Option<PanelConfig>,
        review_config: ReviewConfig,
    ) -> Result<()> {
        let signer_seeds: &[&[&[u8]]] = &[&[CREATOR_SEED, &[context.bumps.creator]]];
        opal::cpi::create_reviewed_panel_question(
            build_opal_context(context.accounts, signer_seeds),
            id,
            question_config,
            panel_config,
            review_config,
        )
    }

    pub fn create_trusted_attester_question(
        context: Context<CreateQuestionAccountConstraints>,
        id: u64,
        question_config: QuestionConfig,
        attest_config: AttestConfig,
    ) -> Result<()> {
        let signer_seeds: &[&[&[u8]]] = &[&[CREATOR_SEED, &[context.bumps.creator]]];
        opal::cpi::create_trusted_attester_question(
            build_opal_context(context.accounts, signer_seeds),
            id,
            question_config,
            attest_config,
        )
    }

    pub fn attest(context: Context<AttestAccountConstraints>, answer: u8) -> Result<()> {
        let signer_seeds: &[&[&[u8]]] = &[&[ATTESTER_SEED, &[context.bumps.attester]]];
        let accounts = OpalAttestAccounts {
            attester: context.accounts.attester.to_account_info(),
            question: context.accounts.question.to_account_info(),
        };
        opal::cpi::attest(
            CpiContext::new_with_signer(
                context.accounts.opal_program.key(),
                accounts,
                signer_seeds,
            ),
            answer,
        )
    }
}

/// The CPI context for an Opal creation instruction, passing this
/// instruction's accounts on and signed by this program's creator PDA.
fn build_opal_context<'a, 'info>(
    accounts: &CreateQuestionAccountConstraints<'info>,
    signer_seeds: &'a [&'a [&'a [u8]]],
) -> CpiContext<'a, 'a, 'a, 'info, OpalAccounts<'info>> {
    let opal_accounts = OpalAccounts {
        creator: accounts.creator.to_account_info(),
        payer: accounts.payer.to_account_info(),
        question: accounts.question.to_account_info(),
        config: accounts.config.to_account_info(),
        fee_mint: accounts.fee_mint.to_account_info(),
        payer_token_account: accounts.payer_token_account.to_account_info(),
        treasury: accounts.treasury.to_account_info(),
        token_program: accounts.token_program.to_account_info(),
        system_program: accounts.system_program.to_account_info(),
    };
    CpiContext::new_with_signer(accounts.opal_program.key(), opal_accounts, signer_seeds)
}

/// Opal checks every account but the creator, so they pass through unchecked.
#[derive(Accounts)]
pub struct CreateQuestionAccountConstraints<'info> {
    /// CHECK: this program's PDA, which signs the CPI as the Question's creator.
    #[account(seeds = [CREATOR_SEED], bump)]
    pub creator: UncheckedAccount<'info>,

    #[account(mut)]
    pub payer: Signer<'info>,

    /// CHECK: Opal creates it.
    #[account(mut)]
    pub question: UncheckedAccount<'info>,

    /// CHECK: Opal checks it.
    pub config: UncheckedAccount<'info>,

    /// CHECK: Opal checks it.
    pub fee_mint: UncheckedAccount<'info>,

    /// CHECK: Opal checks it.
    #[account(mut)]
    pub payer_token_account: UncheckedAccount<'info>,

    /// CHECK: Opal checks it.
    #[account(mut)]
    pub treasury: UncheckedAccount<'info>,

    /// CHECK: Opal checks it.
    pub token_program: UncheckedAccount<'info>,

    pub system_program: Program<'info, System>,

    pub opal_program: Program<'info, Opal>,
}

#[derive(Accounts)]
pub struct AttestAccountConstraints<'info> {
    /// CHECK: this program's PDA, which signs the CPI as the Question's Attester.
    #[account(seeds = [ATTESTER_SEED], bump)]
    pub attester: UncheckedAccount<'info>,

    /// CHECK: Opal checks it.
    #[account(mut)]
    pub question: UncheckedAccount<'info>,

    pub opal_program: Program<'info, Opal>,
}
