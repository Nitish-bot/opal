use {
    crate::{
        create_question_on_route, get_checked_panel_settings, CreateQuestionAccountConstraints,
        PanelSettings, QuestionSettings, Route,
    },
    anchor_lang::prelude::*,
};

/// Creates a Question on the Independent panel, whose Answer is final as soon
/// as it is posted. Without Panel settings, it takes the defaults.
pub fn handle_create_independent_panel_question(
    context: Context<CreateQuestionAccountConstraints>,
    id: u64,
    question_settings: QuestionSettings,
    panel_settings: Option<PanelSettings>,
) -> Result<()> {
    let panel_settings = get_checked_panel_settings(panel_settings)?;
    create_question_on_route(
        context,
        id,
        Route::IndependentPanel,
        question_settings,
        Some(panel_settings),
        None,
    )
}
