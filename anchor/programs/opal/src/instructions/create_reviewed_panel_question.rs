use {
    crate::{
        create_question, CreateQuestionAccountConstraints, PanelConfig, QuestionConfig,
        ReviewConfig, RouteConfig,
    },
    anchor_lang::prelude::*,
};

/// Creates a Question on the Reviewed panel, whose Reviewer can Veto it, or
/// Overrule its Answer if allowed, until the Review window ends. Without Panel
/// configuration, it takes the defaults.
pub fn handle_create_reviewed_panel_question(
    context: Context<CreateQuestionAccountConstraints>,
    id: u64,
    question_config: QuestionConfig,
    panel_config: Option<PanelConfig>,
    review_config: ReviewConfig,
) -> Result<()> {
    let route_config = RouteConfig::ReviewedPanel {
        panel: PanelConfig::new_checked(panel_config.unwrap_or_default())?,
        review: ReviewConfig::new_checked(review_config)?,
    };
    create_question(context, id, question_config, route_config)
}
