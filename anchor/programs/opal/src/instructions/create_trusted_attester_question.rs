use {
    crate::{
        create_question, AttestConfig, CreateQuestionAccountConstraints, QuestionConfig,
        RouteConfig,
    },
    anchor_lang::prelude::*,
};

/// Creates a Question on the Trusted attester, whose Attester posts its
/// Answer, final at once. No Attempts run for it.
pub fn handle_create_trusted_attester_question(
    context: Context<CreateQuestionAccountConstraints>,
    id: u64,
    question_config: QuestionConfig,
    attest_config: AttestConfig,
) -> Result<()> {
    let route_config = RouteConfig::TrustedAttester {
        attest: attest_config,
    };
    create_question(context, id, question_config, route_config)
}
