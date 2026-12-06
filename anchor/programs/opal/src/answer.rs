use {
    crate::{Answer, AnswerPosted, Decider, Question, QuestionState},
    anchor_lang::prelude::*,
};

/// Posts a Pending Question's Answer at `now` and emits `AnswerPosted`. A
/// Question with a Reviewer becomes Answered, so its Review window starts now;
/// one without becomes Resolved at once.
pub fn post_answer(
    question: &mut Account<Question>,
    answer: Answer,
    decided_by: Decider,
    now: i64,
) {
    question.answer = Some(answer);
    question.decided_by = Some(decided_by);
    question.posted_at = Some(now);
    question.state = if question.reviewer.is_some() {
        QuestionState::Answered
    } else {
        QuestionState::Resolved
    };

    emit!(AnswerPosted {
        question: question.key(),
        answer,
        decided_by,
    });
}
