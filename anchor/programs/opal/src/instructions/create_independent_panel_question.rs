use {
    crate::{
        create_question, get_checked_panel_config, CreateQuestionAccountConstraints, PanelConfig,
        QuestionConfig, RouteConfig,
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
    let panel_config = get_checked_panel_config(panel_config)?;
    create_question(
        context,
        id,
        question_config,
        RouteConfig::IndependentPanel(panel_config),
    )
}
