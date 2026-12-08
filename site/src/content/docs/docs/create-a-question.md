---
title: Create a Question
description: Create an Opal Question alongside your market, choose its settings and bind your market to one of its Outcomes.
---

Create the Question when you create the market. First upload its [Specification](/docs/specification/) to Arweave, tagged `Content-Type: application/json`, and check that a gateway serves the file at its transaction ID. Then call `create_question` in the same transaction as your market, or from your own program through a CPI.

## The instruction

```rust
create_question(id: u64, settings: QuestionSettings)
```

The Question lives at the PDA with seeds `question`, the creator's address and `id` as little-endian bytes. The creator chooses `id`, so one creator can make as many Questions as it needs.

The creator signs: a keypair, or a PDA your program signs for with `invoke_signed`, which is then recorded as the creator. A payer, which may be the same signer, pays the account's rent and the [Fee](/docs/admin-and-fee/). Besides the creator, the payer and the Question, `create_question` takes these accounts:

- the Config, at the PDA with seed `config`;
- the Fee mint, as the Config names it;
- the payer's token account of the Fee mint;
- the treasury, as the Config names it;
- the token program and the System Program.

`create_question` moves the Config's Fee amount from the payer's token account to the treasury with `transfer_checked`, so it fails if the payer holds less than the Fee. With a Fee of zero it makes no transfer, but the payer still passes a token account of the Fee mint.

## Settings

`QuestionSettings` holds what you choose for the Question. A setting left as `None` takes its default.

| Field | What it sets | Allowed | Default |
| --- | --- | --- | --- |
| `specification` | The Specification's Arweave transaction ID (its 32 bytes), byte length and SHA-256 hash | 1 to 5,000 bytes | |
| `outcome_count` | How many Outcomes the Specification lists | 2 to 32 | |
| `ask_time` | The Ask time, in Unix seconds: when the first Attempt may run, usually when your market closes | | |
| `deadline` | The Deadline, in Unix seconds | 1 second to 100 years after the Ask time | 7 days after the Ask time |
| `attempt_interval` | Seconds between counted Attempts | 15 minutes to 10 days | 12 hours |
| `minimum_confidence` | The Minimum confidence: how sure the Panel must be, as a whole percent | 51 to 100 | 67 |
| `reviewer` | The Reviewer's address, if any | | None |
| `reviewer_can_overrule` | Whether the Reviewer may Overrule, not only Veto | Needs a Reviewer | |
| `review_window` | The Review window, in seconds | 1 second to 10 days, with a Reviewer; 0 without | |

Creation fails with:

- `InvalidOutcomeCount` unless there are 2 to 32 Outcomes;
- `InvalidSpecificationLength` unless the Specification is 1 to 5,000 bytes;
- `InvalidDeadline` unless the Deadline is 1 second to 100 years after the Ask time;
- `InvalidAttemptInterval` unless Attempts are 15 minutes to 10 days apart;
- `InvalidMinimumConfidence` unless the Minimum confidence is 51 to 100;
- `ReviewWithoutReviewer` for Overrule permission or a Review window without a Reviewer;
- `InvalidReviewWindow` for a Review window outside 1 second to 10 days with a Reviewer.

The Minimum confidence is how sure the Panel must be of its pick before it becomes the Answer. A higher value means fewer wrong Answers but more "no Answer" reports, and so more Questions ending Void.

## Transaction size

Onchain, the Question stores only the Specification's Arweave address, byte length and SHA-256 hash, plus how many Outcomes it lists. That keeps creation small: at its largest, with a separate creator and payer and every optional setting set, a test checks that the creation transaction stays within 700 bytes. It fits a 1,232-byte legacy transaction with room for your own market-creation instructions. If you need more room, use a v0 transaction with an address lookup table.

## Bind your market to an Outcome

Bind each market or bet to the Question's address and an Outcome's index. The Answer is exactly one Outcome, or Void:

- If the Answer is Outcome *i*, the market reads Yes.
- If the Answer is another Outcome, it reads No.
- If the Answer is Void, it reads Void.

If your list might miss the real result, add an "Other" Outcome. Without one, a result you didn't list ends as Void. What Void means for your funds is up to you; disclose it before users trade.

You can settle as soon as the Answer is final. [Read a Question and settle](/docs/read-a-question/) shows how to tell.
