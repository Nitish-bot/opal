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

    // TODO(jewl-labs/opal#97): one creation instruction per Route, so that
    // none takes configurations its Route doesn't use. One instruction taking
    // a Route enum whose variants carry their configurations might replace
    // them, once `cre generate-bindings solana` accepts such enums:
    // smartcontractkit/cre-cli#649.
    pub fn create_independent_panel_question(
        context: Context<CreateQuestionAccountConstraints>,
        id: u64,
        question_config: QuestionConfig,
        panel_config: Option<PanelConfig>,
    ) -> Result<()> {
        instructions::create_independent_panel_question::handle_create_independent_panel_question(
            context,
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
        instructions::create_reviewed_panel_question::handle_create_reviewed_panel_question(
            context,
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
        instructions::create_trusted_attester_question::handle_create_trusted_attester_question(
            context,
            id,
            question_config,
            attest_config,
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

    pub fn attest(context: Context<AttestAccountConstraints>, answer: Answer) -> Result<()> {
        instructions::attest::handle_attest(context, answer)
    }

    pub fn finalize(context: Context<FinalizeAccountConstraints>) -> Result<()> {
        instructions::finalize::handle_finalize(context)
    }
}
