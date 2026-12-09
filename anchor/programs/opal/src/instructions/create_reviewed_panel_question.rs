use {
    crate::{
        create_question_on_route, error::OpalError, get_checked_panel_config,
        CreateQuestionAccountConstraints, PanelConfig, QuestionConfig, ReviewConfig, Route,
        REVIEW_WINDOW_RANGE,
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
    let panel_config = get_checked_panel_config(panel_config)?;
    require!(
        REVIEW_WINDOW_RANGE.contains(&review_config.review_window),
        OpalError::InvalidReviewWindow
    );
    create_question_on_route(
        context,
        id,
        Route::ReviewedPanel,
        question_config,
        Some(panel_config),
        Some(review_config),
    )
}
