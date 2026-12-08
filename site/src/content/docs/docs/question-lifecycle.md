---
title: The Question lifecycle
description: How an Opal Question moves from creation to its final Answer, with every instruction, state, event and error.
---

A Question starts Pending. Once its Answer is posted, it becomes Resolved, or first Answered if it has a Reviewer. A Resolved Question's Answer never changes again.

## 1. Creation

The Integrator calls `create_question`, as [Create a Question](/docs/create-a-question/) describes. The Question stores the Specification's Arweave transaction ID, byte length and SHA-256 hash, the number of Outcomes, the Ask time, the Deadline, the Attempt interval, the Minimum confidence and the optional Reviewer settings. It starts Pending.

## 2. Attempt requests

Anyone calls `request_attempt` once the Ask time has passed. It numbers the request, records when it was made and emits `AttemptRequested` with the Question's address and the request number. It fails with:

- `BeforeAskTime` before the Ask time;
- `AtOrAfterDeadline` at or after the Deadline;
- `QuestionNotPending` once the Question isn't Pending, which includes after three counted Attempts;
- `AttemptIntervalNotPassed` until the Attempt interval has passed since the last counted Attempt;
- `RequestStillOpen` while another request is open and less than 15 minutes old.

A request left 15 minutes without a report is renewed by the next call, with a new number and no Attempt counted.

## 3. The Panel answers

Each Attempt request starts one run of Opal's Chainlink CRE workflow. For now the Panel is a single Parallel Decisions call: the run fetches the Specification from Arweave, checks its bytes against the hash the Question records and checks it against the [Specification rules](/docs/specification/). It then asks Parallel to pick an Outcome, or to say the event hasn't concluded or the evidence doesn't settle it. If Parallel picks an Outcome with a probability of at least the Question's Minimum confidence, the report names that Outcome. Otherwise, or if the file fails its checks, the report says "no Answer".

The workflow delivers its report through Chainlink's forwarder, which calls Opal's `on_report` with four accounts in this order: the forwarder state, the forwarder's authority for Opal, the Question and the Config. `on_report` fails with:

- `WrongForwarderState` unless the forwarder state is the one the [Config](/docs/admin-and-fee/) names;
- `WrongForwarderAuthority` unless the authority is the PDA with seeds `forwarder`, the forwarder state and Opal's program ID under the Config's forwarder program. That authority must also sign;
- `InvalidReportMetadata` unless the report's metadata is the 64 bytes CRE sends;
- `WrongWorkflowOwner` or `WrongWorkflowName` unless the metadata names the Config's workflow owner and workflow name;
- `InvalidReportPayload` unless its payload is exactly 5 bytes: the request number as a little-endian `u32`, then an Answer byte, an Outcome index or 255 for "no Answer".

## 4. A report arrives

A report for the open request counts the Attempt and closes the request.

- **It names one of the Question's Outcomes.** That Outcome is posted as the Answer, decided by `Panel`, at the current time. A Question with no Reviewer becomes Resolved at once; one with a Reviewer becomes Answered. `on_report` emits `AnswerPosted`.
- **It says "no Answer"**, or names an index the Question has no Outcome at. The Attempt is counted and the Question stays Pending. The third counted Attempt without an Answer posts Void, decided by `AttemptsExceeded`, and emits `AnswerPosted`.

An Attempt counts when Opal accepts its report, including a report that says it is too early to answer. Counted Attempts are spaced by the Question's Attempt interval.

A report for a Question that isn't Pending, for any request but the open one, or for a Pending Question at or after its Deadline succeeds, logs why and changes nothing, so the forwarder doesn't retry it.

## 5. The Deadline

At or after the Deadline, anyone can call `void_after_deadline` on a Pending Question. It posts Void, decided by `DeadlineExceeded`, and emits `AnswerPosted`. It fails with `BeforeDeadline` before the Deadline and `QuestionNotPending` once the Question isn't Pending.

## 6. Review

Whether the Panel, running out of Attempts or the Deadline posts its Answer, a Question with a Reviewer becomes Answered, and its Review window runs from the posted time. Until the window ends, the Reviewer can act, signing as `reviewer`; any other signer fails with `NotReviewer`. Both actions resolve the Question at once, record the Reviewer as the decider and the current time as the posted time, and close any open Attempt request, so a later report changes nothing.

- **`veto`** works while the Question is Pending or Answered. It sets the Answer to Void and emits `Vetoed`.
- **`overrule`** takes an Outcome index and works only while the Question is Answered. It sets the Answer to that Outcome and emits `Overruled`. It fails with `QuestionNotAnswered` while the Question is Pending, `OverruleNotAllowed` if the Integrator didn't allow the Reviewer to Overrule, and `InvalidOutcome` for an index the Question has no Outcome at. A Void Answer, from Attempts or the Deadline, can be Overruled like any other.

Both fail with `AnswerFinal` once the Answer is final: when the Question is Resolved, or when the Review window has ended even though the stored state still says Answered.

## 7. Finalize

Once the Review window has ended, anyone can call `finalize` on an Answered Question. It records Resolved, leaving the Answer as it is, and emits `Finalized`. It fails with `ReviewWindowOpen` before the window ends and `QuestionNotAnswered` unless the Question is Answered. The Answer is final from the window's end whether or not anyone calls it.

## Overflow

`create_question`, `request_attempt`, `on_report`, `veto`, `overrule` and `finalize` fail with `Overflow` if a time or count they compute doesn't fit its 64-bit type, as with an Ask time or Deadline near the largest timestamp.
