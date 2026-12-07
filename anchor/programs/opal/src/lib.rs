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

    pub fn create_question(
        context: Context<CreateQuestionAccountConstraints>,
        id: u64,
        settings: QuestionSettings,
    ) -> Result<()> {
        instructions::create_question::handle_create_question(context, id, settings)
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
