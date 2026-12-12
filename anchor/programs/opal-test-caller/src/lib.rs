//! Test-only: stands in for an Integrator's program, creating Opal Questions
//! by forwarding Opal's creation instruction through a CPI that its PDA signs
//! as the creator, posting Answers through a CPI that another of its PDAs
//! signs as the Attester, and settling on a Question's final Answer.

use {
    anchor_lang::{
        prelude::*,
        solana_program::{instruction::Instruction, program::invoke_signed},
    },
    opal::{
        cpi::accounts::{
            AttestAccountConstraints as OpalAttestAccounts,
            CreateQuestionAccountConstraints as OpalAccounts,
        },
        program::Opal,
        Answer, Question,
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

    /// Forwards `instruction_data`, Opal's `create_question` instruction on
    /// any Route, unchanged to Opal, with this program's creator PDA signing
    /// as the Question's creator.
    // TODO(jewl-labs/opal#51): forwarding whatever instruction the caller
    // gives, signed by this program's PDA, would let anyone act as that PDA in
    // a deployed program. It is accepted here only because this program is
    // never deployed, and goes when the Predict fork replaces this program.
    pub fn create_question(
        context: Context<CreateQuestionAccountConstraints>,
        instruction_data: Vec<u8>,
    ) -> Result<()> {
        let signer_seeds: &[&[&[u8]]] = &[&[CREATOR_SEED, &[context.bumps.creator]]];
        let accounts = &context.accounts;
        let opal_accounts = OpalAccounts {
            creator: accounts.creator.to_account_info(),
            payer: accounts.payer.to_account_info(),
            question: accounts.question.to_account_info(),
            config: accounts.config.to_account_info(),
            route_settings: accounts.route_settings.to_account_info(),
            fee_mint: accounts.fee_mint.to_account_info(),
            payer_token_account: accounts.payer_token_account.to_account_info(),
            treasury: accounts.treasury.to_account_info(),
            token_program: accounts.token_program.to_account_info(),
            system_program: accounts.system_program.to_account_info(),
        };
        let instruction = Instruction {
            program_id: accounts.opal_program.key(),
            accounts: opal_accounts.to_account_metas(None),
            data: instruction_data,
        };
        invoke_signed(
            &instruction,
            &opal_accounts.to_account_infos(),
            signer_seeds,
        )?;
        Ok(())
    }

    pub fn attest(context: Context<AttestAccountConstraints>, answer: Answer) -> Result<()> {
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

    /// Stands in for an Integrator settling its market: refuses until the
    /// Question's Answer is final, then returns that Answer.
    pub fn settle(context: Context<SettleAccountConstraints>) -> Result<Answer> {
        let now = Clock::get()?.unix_timestamp;
        context
            .accounts
            .question
            .get_final_answer(now)
            .ok_or_else(|| TestCallerError::AnswerNotFinal.into())
    }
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
    pub route_settings: UncheckedAccount<'info>,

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

/// `Account` checks that Opal owns the account and that it is a Question. An
/// Integrator's program also checks that it is the Question tied to its market,
/// which this test caller has none of.
#[derive(Accounts)]
pub struct SettleAccountConstraints<'info> {
    pub question: Account<'info, Question>,
}

#[error_code]
pub enum TestCallerError {
    #[msg("The Question's Answer isn't final")]
    AnswerNotFinal,
}
