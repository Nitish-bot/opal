use {
    crate::{
        create_question_on_route, error::OpalError, get_checked_panel_settings,
        CreateQuestionAccountConstraints, PanelSettings, QuestionSettings, ReviewSettings, Route,
        REVIEW_WINDOW_RANGE,
    },
    anchor_lang::prelude::*,
};

/// Creates a Question on the Reviewed panel, whose Reviewer can Veto it, or
/// Overrule its Answer if allowed, until the Review window ends. Without Panel
/// settings, it takes the defaults.
pub fn handle_create_reviewed_panel_question(
    context: Context<CreateQuestionAccountConstraints>,
    id: u64,
    question_settings: QuestionSettings,
    panel_settings: Option<PanelSettings>,
    review_settings: ReviewSettings,
) -> Result<()> {
    let panel_settings = get_checked_panel_settings(panel_settings)?;
    require!(
        REVIEW_WINDOW_RANGE.contains(&review_settings.review_window),
        OpalError::InvalidReviewWindow
    );
    create_question_on_route(
        context,
        id,
        Route::ReviewedPanel,
        question_settings,
        Some(panel_settings),
        Some(review_settings),
    )
}
