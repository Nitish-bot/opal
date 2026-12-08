---
title: Read a Question and settle
description: Read an Opal Question account with types from its IDL, and know when its Answer is final so you can settle.
---

## Read the account

Read the Question account with types generated from Opal's IDL, not by byte offset. The IDL is committed at [`anchor/idls/opal.json`](https://github.com/jewl-labs/opal/blob/main/anchor/idls/opal.json).

- **In an Anchor program,** copy the IDL into an `idls/` folder and use `declare_program!(opal)`. That gives you a typed `Account<'info, opal::accounts::Question>` and checks the account's owner and discriminator.
- **Anywhere else,** `anchor codama generate` builds JavaScript, Rust or Go clients from the same IDL.

The Question's creator and state come first in the account, so an indexer can filter on them at fixed offsets.

## The fields that matter

| Field | What it holds |
| --- | --- |
| `state` | `Pending`, `Answered` or `Resolved` |
| `answer` | Empty while Pending. After that, the index of the Outcome that is the Answer, or `VOID_ANSWER` (255) if the Answer is Void |
| `decided_by` | Who posted the Answer: `Panel`, `Reviewer`, `AttemptsExceeded` or `DeadlineExceeded` |
| `posted_at` | When the Answer was posted, in Unix seconds |
| `review_window` | The Review window, in seconds; 0 without a Reviewer |

A Question has at most 32 Outcomes, so no index reaches 255. The `AnswerPosted` event carries the same `answer` value, with the Question's address and `decided_by`.

## When to settle

The Answer is final when:

```
state == Resolved || (state == Answered && now >= posted_at + review_window)
```

You can settle as soon as a Question is Resolved, or as soon as an Answered Question's Review window ends. At that point the Answer is final and the Reviewer can no longer change it. The stored state may still say Answered: anyone can update it to Resolved with `finalize`, but the Answer is final from the window's end whether or not anyone calls it.

A Question with no Reviewer becomes Resolved as soon as its Answer is posted. A Veto or an Overrule resolves the Question at once.

An SDK with helpers for this is planned.
