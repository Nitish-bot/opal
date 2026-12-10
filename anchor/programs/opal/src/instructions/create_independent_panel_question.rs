use {
    crate::{
        create_question, CreateQuestionAccountConstraints, PanelConfig, QuestionConfig, RouteConfig,
    },
    anchor_lang::prelude::*,
};

/// Creates a Question on the Independent panel, whose Answer is final as soon
/// as it is posted. Without Panel configuration, it takes the defaults.
pub fn handle_create_independent_panel_question(
    context: Context<CreateQuestionAccountConstraints>,
    id: u64,
    question_config: QuestionConfig,
    panel_config: Option<PanelConfig>,
) -> Result<()> {
    let route_config = RouteConfig::IndependentPanel {
        panel: PanelConfig::new_checked(panel_config.unwrap_or_default())?,
    };
    create_question(context, id, question_config, route_config)
}
