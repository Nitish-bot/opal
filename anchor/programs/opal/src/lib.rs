pub mod constants;
pub mod error;
pub mod events;
pub mod instructions;
pub mod state;

use anchor_lang::prelude::*;

pub use constants::*;
pub use events::*;
pub use instructions::*;
pub use state::*;

declare_id!("9iMe8yvEiixTTcxpJaFWk5SALaPoXfeG2MtoVd4CWQji");

#[program]
pub mod opal {
    use super::*;

    pub fn initialize_config(
        context: Context<InitializeConfigAccountConstraints>,
        settings: ConfigSettings,
    ) -> Result<()> {
        instructions::admin::initialize_config::handle_initialize_config(context, settings)
    }

    pub fn update_config(
        context: Context<UpdateConfigAccountConstraints>,
        settings: ConfigSettings,
    ) -> Result<()> {
        instructions::admin::update_config::handle_update_config(context, settings)
    }

    // One creation instruction per Route, so that none takes settings its
    // Route doesn't use. One instruction taking a Route enum whose variants
    // carry their settings might replace them, once `cre generate-bindings
    // solana` accepts such enums: smartcontractkit/cre-cli#649,
    // jewl-labs/opal#97.
    pub fn create_independent_panel_question(
        context: Context<CreateQuestionAccountConstraints>,
        id: u64,
        question_settings: QuestionSettings,
        panel_settings: Option<PanelSettings>,
    ) -> Result<()> {
        instructions::create_independent_panel_question::handle_create_independent_panel_question(
            context,
            id,
            question_settings,
            panel_settings,
        )
    }

    pub fn create_reviewed_panel_question(
        context: Context<CreateQuestionAccountConstraints>,
        id: u64,
        question_settings: QuestionSettings,
        panel_settings: Option<PanelSettings>,
        review_settings: ReviewSettings,
    ) -> Result<()> {
        instructions::create_reviewed_panel_question::handle_create_reviewed_panel_question(
            context,
            id,
            question_settings,
            panel_settings,
            review_settings,
        )
    }

    pub fn request_attempt(context: Context<RequestAttemptAccountConstraints>) -> Result<()> {
        instructions::request_attempt::handle_request_attempt(context)
    }

    /// Receives a report from Chainlink's forwarder, which calls it by Anchor's
    /// discriminator for the name `on_report`.
    pub fn on_report(
        context: Context<OnReportAccountConstraints>,
        metadata: Vec<u8>,
        report: Vec<u8>,
    ) -> Result<()> {
        instructions::on_report::handle_on_report(context, metadata, report)
    }

    pub fn void_after_deadline(
        context: Context<VoidAfterDeadlineAccountConstraints>,
    ) -> Result<()> {
        instructions::void_after_deadline::handle_void_after_deadline(context)
    }

    pub fn veto(context: Context<VetoAccountConstraints>) -> Result<()> {
        instructions::veto::handle_veto(context)
    }

    pub fn overrule(context: Context<OverruleAccountConstraints>, outcome: u8) -> Result<()> {
        instructions::overrule::handle_overrule(context, outcome)
    }

    pub fn finalize(context: Context<FinalizeAccountConstraints>) -> Result<()> {
        instructions::finalize::handle_finalize(context)
    }
}
