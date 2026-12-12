---
title: Read a Question and settle
description: Read an Opal Question account with types from its IDL, and know when its Answer is final so you can settle.
---

## Read the account

Read the Question account with types generated from Opal's IDL, not by byte offset. The IDL is committed at [`anchor/idls/opal.json`](https://github.com/jewl-labs/opal/blob/main/anchor/idls/opal.json).

- **In an Anchor program,** copy the IDL into an `idls/` folder and use `declare_program!(opal)`. That gives you a typed `Account<'info, opal::accounts::Question>` and checks the account's owner and discriminator.
- **Anywhere else,** `anchor codama generate` builds JavaScript, Rust or Go clients from the same IDL.

The Question's creator, state and Route come first in the account, so an indexer can filter on them at fixed offsets: the Route's byte is the first byte of `route`, at offset 41. Nothing after it has a fixed offset.

## The fields that matter

| Field | What it holds |
| --- | --- |
| `state` | `Pending`, `Answered` or `Resolved` |
| `route` | The `RouteConfig` the Question was created with: `IndependentPanel`, `ReviewedPanel` or `TrustedAttester`, with the configuration of each of its Steps. A `panel` of `None` means Opal's current defaults |
| `answer` | Empty while Pending. After that, `Outcome` with the index of the Outcome that is the Answer, counted from 0 in the Specification's order, or `Void` |
| `decided_by` | Who posted the Answer: `Panel`, `Reviewer`, `AttemptsExceeded`, `DeadlineExceeded`, `Attester` or `RequestsExceeded` |
| `posted_at` | When the Answer was posted, in Unix seconds |
| `final_at` | Empty while Pending. After that, when the Answer becomes final, in Unix seconds |
| `attempts` | On a Route with the Panel, counted Attempts, the latest request number, when the open request was made and when the last Attempt was counted. Empty on the Trusted attester |

The `AnswerPosted` event carries the same `answer`, with the Question's address and `decided_by`. On a Route with the Panel, `ReportAccepted` is emitted for every report Opal accepts for a Question's open Attempt request, with the Question's address and the `Report`: an `AttemptResult`, with the request number and the Answer byte, which counted an Attempt, or an `UncountedRun`, with the request number alone, after which anyone can request a new Attempt at once.

## When to settle

The Answer is final once `final_at` has passed:

```rust
question.final_at.is_some_and(|final_at| now >= final_at)
```

Opal sets `final_at` when it posts an Answer:

- On the Independent panel and the Trusted attester, it is the time the Answer is posted, so the Answer is final at once and the Question becomes Resolved.
- On the Reviewed panel, it is the time the Answer is posted plus the Review window. The Question becomes Answered, and the Reviewer can still change the Answer until then.
- A Veto or an Overrule sets it to the time the Reviewer acts, and the Question becomes Resolved at once.

You can settle as soon as `final_at` has passed. On the Reviewed panel the stored state may still say Answered then: anyone can update it to Resolved with `finalize`, but the Answer is final from `final_at` whether or not anyone calls it.

An SDK with helpers for this is planned.
