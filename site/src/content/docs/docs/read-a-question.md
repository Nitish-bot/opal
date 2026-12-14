---
title: Read a Question and settle
description: Read an Opal Question account with Opal's types, and settle on its Answer once it is final.
---

## Read the account

Read the Question account with Opal's types, not by byte offset. Opal's IDL is committed at [`anchor/idls/opal.json`](https://github.com/jewl-labs/opal/blob/main/anchor/idls/opal.json).

- **In an Anchor program,** depend on Opal's crate with its `cpi` feature. That gives you a typed `Account<'info, opal::Question>`, which checks the account's owner and discriminator, and the read that tells you when to settle. Opal's crate pins `anchor-lang` 1.2.2 in its [`Cargo.toml`](https://github.com/jewl-labs/opal/blob/main/anchor/programs/opal/Cargo.toml), so your program needs the same version.

  ```toml
  opal = { git = "https://github.com/jewl-labs/opal", rev = "<commit>", features = ["cpi"] }
  ```

  Without Opal's crate, copy the IDL into an `idls/` folder and use `declare_program!(opal)`. That gives you a typed `Account<'info, opal::accounts::Question>` with the same checks, but not the read.
- **Anywhere else,** `anchor codama generate` builds JavaScript, Rust or Go clients from the same IDL.

The Question's creator, state and Route come first in the account, so an indexer can filter on them at fixed offsets: the Route's byte is the first byte of `route`, at offset 41. Nothing after it has a fixed offset.

## The fields that matter

| Field | What it holds |
| --- | --- |
| `state` | `Pending`, `Answered` or `Resolved` |
| `route` | The `RouteConfig` the Question was created with: `IndependentPanel`, `ReviewedPanel` or `TrustedAttester`, with the configuration of each of its Steps. On a Route with the Panel, `panel` holds the fixed `PanelConfig` (with Opal's defaults filled in at creation if `None` was passed) |
| `answer` | Empty while Pending. After that, `Outcome` with the index of the Outcome that is the Answer, counted from 0 in the Specification's order, or `Void` |
| `decided_by` | Who or what decided the Answer, a `Decider` listed [below](#who-decided-the-answer) |
| `posted_at` | When the Answer was posted, in Unix seconds |
| `final_at` | Empty while Pending. After that, when the Answer becomes final, in Unix seconds |
| `attempts` | On a Route with the Panel, counted Attempts, the latest request number, when the open request was made and when the last Attempt was counted. Empty on the Trusted attester |

The `AnswerPosted` event carries the same `answer`, with the Question's address and `decided_by`. On a Route with the Panel, `ReportAccepted` is emitted for every report Opal accepts for a Question's open Attempt request, with the Question's address and the `Report`: an `AttemptResult` carrying the request number and every selected Panel member's `MemberPick`, a `SpecificationRejected` carrying the request number alone, or an `UncountedRun` carrying the request number alone.

## When to settle

Settle with one read, `get_final_answer`. It returns nothing while the Question is Pending and nothing before `final_at`, and the Answer once `final_at` has passed: `Answer::Outcome` with an Outcome index, or `Answer::Void`.

Check that the Question is the one your program tied to what it built, such as a market. `Account<'info, opal::Question>` checks only that Opal owns the account and that it is a Question, so any other final Question would pass it. Store the Question's address when you create the market, and require it with `address`:

```rust
#[derive(Accounts)]
pub struct SettleAccountConstraints<'info> {
    pub market: Account<'info, Market>,
    #[account(address = market.question)]
    pub question: Account<'info, opal::Question>,
}
```

Then read the Answer:

```rust
use opal::Answer;

let now = Clock::get()?.unix_timestamp;
let answer = question
    .get_final_answer(now)
    .ok_or(MarketError::AnswerNotFinal)?;
match answer {
    Answer::Outcome(index) => { /* act on that Outcome */ }
    Answer::Void => { /* whatever Void means for what you built */ }
}
```

`Market`, `market.question` and `MarketError::AnswerNotFinal` stand for your own program's account, field and error. With `declare_program!(opal)` instead of Opal's crate, the same check is:

```rust
question.answer.filter(|_| question.final_at.is_some_and(|final_at| now >= final_at))
```

Opal sets `final_at` when it posts an Answer:

- On the Independent panel and the Trusted attester, it is the time the Answer is posted, so the Answer is final at once and the Question becomes Resolved.
- On the Reviewed panel, it is the time the Answer is posted plus the Review window. The Question becomes Answered, and the Reviewer can still change the Answer until then.
- A Veto or an Overrule sets it to the time the Reviewer acts, and the Question becomes Resolved at once.

You can settle as soon as `final_at` has passed. On the Reviewed panel the stored state may still say Answered then: anyone can update it to Resolved with `finalize`, but the Answer is final from `final_at` whether or not anyone calls it.

## Who decided the Answer

`decided_by` holds a `Decider`, so you and your users can tell whose decision or whose failure the Answer is:

- **`Panel`:** the Panel picked an Outcome, and Opal accepted the report.
- **`Reviewer`:** on the Reviewed panel, the Reviewer Vetoed, which posts Void, or Overruled with an Outcome.
- **`Attester`:** on the Trusted attester, the Attester posted an Outcome or Void.
- **`AttemptsExceeded`:** Void, because the Question had three counted Attempts without an Answer, as [the Question lifecycle](/docs/question-lifecycle/) describes.
- **`DeadlineExceeded`:** Void, because the Deadline passed while the Question was Pending and anyone called `void_after_deadline`.
- **`RequestsExceeded`:** Void, because the Question used up its 10 Attempt requests, `MAX_ATTEMPT_REQUESTS` in the IDL, without an Answer. Every Attempt request counts toward the 10, whether its run counts an Attempt or not, and this Void comes when they run out without an Answer. The failure is Opal's, so this Void is neither the Integrator's fault nor the Panel's. [The Question lifecycle](/docs/question-lifecycle/#2-attempt-requests) says when it is posted.
