pub mod attempts;
pub mod constants;
pub mod error;
pub mod events;
pub mod instructions;
pub mod route;
pub mod state;
pub mod steps;
mod time;

use anchor_lang::prelude::*;

pub use attempts::*;
pub use constants::*;
pub use events::*;
pub use instructions::*;
pub use route::*;
pub use state::*;
pub use steps::*;

declare_id!("9iMe8yvEiixTTcxpJaFWk5SALaPoXfeG2MtoVd4CWQji");

#[program]
pub mod opal {
    use super::*;

    pub fn initialize_config(
        context: Context<InitializeConfigAccountConstraints>,
        params: ConfigParams,
    ) -> Result<()> {
        instructions::admin::initialize_config::handle_initialize_config(context, params)
    }

    pub fn update_config(
        context: Context<UpdateConfigAccountConstraints>,
        params: ConfigParams,
    ) -> Result<()> {
        instructions::admin::update_config::handle_update_config(context, params)
    }

    pub fn initialize_route_settings(
        context: Context<InitializeRouteSettingsAccountConstraints>,
        route: Route,
        params: RouteParams,
    ) -> Result<()> {
        instructions::admin::initialize_route_settings::handle_initialize_route_settings(
            context, route, params,
        )
    }

    pub fn update_route_settings(
        context: Context<UpdateRouteSettingsAccountConstraints>,
        params: RouteParams,
    ) -> Result<()> {
        instructions::admin::update_route_settings::handle_update_route_settings(context, params)
    }

    pub fn create_question(
        context: Context<CreateQuestionAccountConstraints>,
        id: u64,
        question_config: QuestionConfig,
        route: RouteConfig,
    ) -> Result<()> {
        instructions::create_question::handle_create_question(context, id, question_config, route)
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

    pub fn attest(context: Context<AttestAccountConstraints>, answer: Answer) -> Result<()> {
        instructions::attest::handle_attest(context, answer)
    }

    pub fn finalize(context: Context<FinalizeAccountConstraints>) -> Result<()> {
        instructions::finalize::handle_finalize(context)
    }
}
