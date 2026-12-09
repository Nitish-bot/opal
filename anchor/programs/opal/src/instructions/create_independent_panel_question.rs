use {
    crate::{
        create_question_on_route, get_checked_panel_config, CreateQuestionAccountConstraints,
        PanelConfig, QuestionConfig, Route,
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
    create_question_on_route(
        context,
        id,
        Route::IndependentPanel,
        question_config,
        Some(panel_config),
        None,
    )
}
