# Opal

Opal answers questions for markets on Solana. Integrator programs read the answers and settle their own markets. Opal holds no market funds.

## Integrating with Opal

Create the Question when you create the market. Upload its Specification to Arweave first: a JSON file of up to 16 KB with this shape.

```json
{
  "version": 1,
  "title": "Who wins the 2028 US presidential election?",
  "outcomes": [
    { "name": "Alice" },
    { "name": "Bob" },
    { "name": "Carol" },
    { "name": "Other", "description": "Any candidate not listed above" }
  ],
  "rules": "The winner is the candidate certified by ..."
}
```

A Yes/No Question lists two Outcomes, `{ "name": "Yes" }` and `{ "name": "No" }`. Every Question lists 2 to 32 Outcomes in a fixed order, and `description` is optional. On-chain, the Question stores only the file's Arweave address, byte length and SHA-256 hash, plus how many Outcomes it lists. That keeps Question creation small enough for an ordinary legacy or v0 transaction alongside your own market-creation instructions.

Bind each market or bet to the Question's address and an Outcome's index. The Answer is exactly one Outcome, or Void:

| The Question's Answer | What a market bound to Outcome *i* reads |
| --- | --- |
| Outcome *i* | Yes |
| Another Outcome | No |
| Void | Void |

If your list might miss the real result, add an "Other" Outcome. Without one, a result you didn't list ends as Void. What Void means for your funds is up to you; disclose it before users trade.

You can settle as soon as a Question is Resolved, or as soon as an Answered Question's Review window ends. At that point the Answer is final and the Reviewer can no longer change it. Anyone can update the stored state to Resolved.

## Prototype resolution

The prototype uses one Parallel Task API job per Attempt, with Chainlink CRE collecting the result and delivering it to Opal. A multi-model Panel and its Threshold come later. Per-Attempt logs stay in CRE monitoring for debugging.

An Attempt counts when Opal accepts the report for the current request, including a report that says it is too early to answer. A request can be renewed after 15 minutes without a report. Counted Attempts are spaced by the Integrator's configured interval, which defaults to 12 hours. After three counted Attempts without an Answer, the Question's Answer is Void, subject to its Review window. When fees apply, the Integrator pays one USDC Fee per Question at creation.

Opal accepts reports for a Pending Question only before its Deadline. At or after the Deadline, anyone can post Void for a Question that is still Pending, and its configured Review window begins when Void is posted. Any Review window already in progress continues to its original end time.
