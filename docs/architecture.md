# Architecture

Opal settles prediction-market questions written in natural language.

- **Every market gets a proposal.** An off-chain engine proposes an outcome for every market and tags it with a confidence class.
- **The class sets the path.** It decides how long the proposal waits before it is final, and whether the operator must rule first.
- **The operator is bounded.** The market's operator can overrule the engine, but only within limits the program enforces.

**Recorded finality.** Every wrong final outcome traces to a public on-chain act or omission by a named key, or to an error in a named source. Opal records it; it does not make it expensive. That is the claim, and it is weaker than "trustless".

## Why this shape

- **Propose everywhere, triage by confidence.** An engine that abstained when unsure would automate only the structured markets that data feeds already settle. Proposing on every market turns the operator's job from deciding everything into checking a short flagged queue.
- **The operator keeps the final say.** Venues, and especially regulated ones, won't hand settlement to a third party. Opal bounds their discretion instead of removing it.
- **Rules come before trading.** Outcomes, sources and fallbacks (tie, postponed, cancelled) are committed when the market is registered. That removes the after-the-fact decrees that cause most resolution disputes.
- **Limits live in the program, not the operator's settings.** A stolen operator key can at most void a market to its declared fallback, and a flip waits out a timelock that everyone can see.

## Components

| Component | Path             | Role                                                                                                                                            |
| --------- | ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Spec      | `spec/`          | The Resolution Spec v2 format and its linter. A market is registered only with a spec that lints clean. Published as a free SDK                 |
| Engine    | `engine/`        | Fetches sources, extracts facts, applies the rule, classifies, writes a receipt, and posts the proposal. Also runs in shadow mode with no chain |
| Program   | `programs/opal/` | Holds markets and their state machine, and enforces windows, operator limits and freezes. Holds no tokens                                       |
| Client    | `clients/ts/`    | The Kit client generated from the program's IDL. Every TypeScript consumer uses it                                                              |
| Web       | `web/`           | The operator queue, market pages, receipts and the override log                                                                                 |

```
creator ── spec v2 ──▶ lint ──▶ register_market(spec id + hash, outcomes, fallback, windows)
                                         │ resolves_at passes
engine: fetch → canonicalise → extract → reconcile → rule → classify → receipt
                                         │ post_proposal(class, payouts, receipt hash)
program: class A/B → review window → final
         class C   → operator rules (then a review window) or the fallback applies
consumers read the market once it is final
```

## Roles

| Role               | Can                                                                            | Bounded by                                                                                              |
| ------------------ | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| Engine key         | post one proposal per market, after `resolves_at`                              | its receipts, and the operator's review                                                                 |
| Operator creator   | register markets                                                               | spec lint, and window floors in the program                                                             |
| Operator overrider | rule on Class C markets, void, queue one flip                                  | window floors, the flip timelock, freezes. If creator = overrider, the market is labelled self-resolved |
| Operator admin     | rotate the creator and overrider keys                                          | —                                                                                                       |
| Config authority   | set the engine key and the floors, freeze or unfreeze an operator              | upgrade-authority-gated init, two-step transfer                                                         |
| Anyone             | finalize, escalate a market with no proposal, apply a fallback, execute a flip | deadlines                                                                                               |

## Resolution Spec v2

The spec is JSON stored off-chain. The program keeps only its ID and hash. It declares:

- the question, a template, 2–8 outcomes and `resolvesAt`;
- named sources, each with an extraction rule (JSON pointer, CSS selector or capped text) and the organisation that runs it;
- typed fields to extract, and a rule: code (`map`, `threshold`) where possible, a rubric for a model panel otherwise;
- a fallback for each declared non-answer (tie, postponed, cancelled), plus a terminal fallback. A fallback is an outcome or a payout vector.

**Never declarable: a missing source or an uncovered case.** Both always escalate to the operator. Why: if a missing source triggered a fallback, an attacker could take the source down to force a 50/50 payout.

**Lint rules are mechanical and public:**

- schema and size;
- payout vectors that sum to 100%;
- every fallback declared;
- HTTPS only, with no user-editable hosts;
- the rule covers every value of its field.

**Class A eligibility** needs at least two independently run sources and a template other than `prose`.

## Engine

1. **Fetch** each source several times, at hidden random times inside a declared span.
2. **Canonicalise** with fixed code: extraction rule, hidden content stripped, normalised, capped.
3. **Extract** with two model families, one source per call, into typed facts or an explicit non-answer. Each extraction carries verbatim quotes, checked byte for byte.
4. **Reconcile** in code. All extractions must agree, or the market is escalated with a typed reason.
5. **Apply the rule** in code, or with a panel of three model families judging independently.
6. **Classify:**
   - **A:** unanimous, above the template's threshold, every source agrees, no non-answer.
   - **B:** a proposal that falls short of A.
   - **C:** a non-answer with no fallback, an uncovered case, conflicting sources, a prose template, or a stake above the floor.
7. **Receipt:** canonical JSON of the inputs, models, outputs and quotes. Its hash goes on-chain with the proposal.

**Models sit behind one interface.** The default is open-weight models on OpenAI-compatible endpoints, with pinned model IDs recorded in every receipt.

**Shadow mode** runs the pipeline on already-resolved markets and reports class shares and Class A accuracy. It is how the engine earns the right to post (see the roadmap).

## Program

- **Accounts:**
  - one config;
  - one operator account per admin;
  - one market account per registered market, keyed by operator and a creator-chosen nonce.

  Nothing is ever closed: integrators bind irreversible actions to a market address.

- **Outcomes are payout vectors** in basis points summing to 10,000. A single outcome is one-hot; a 50/50 split is an ordinary vector.
- **States:** `Registered → Proposed | Escalated → (FlipQueued) → Final`.
  - **Class A or B** goes to `Proposed` with that class's window.
  - **Class C**, or no proposal by the engine deadline, goes to `Escalated`. The operator must rule within the ruling window; its ruling becomes a `Proposed` with a review window. If it doesn't rule, the terminal fallback applies.
- **Operator powers:**
  - **Void:** instant, to the declared fallback.
  - **Flip:** once per market, only against an engine proposal, never to the fallback, and only after the flip timelock.
- **Freeze:** the config authority can freeze an operator instantly. While it is frozen, none of its markets moves, and their clocks pause for exactly as long as the freeze lasts.
- **Deadlines:** an action due before a deadline needs `now < deadline`; a finalizer needs `now >= deadline`. Finalizing is permissionless and deterministic.
- **Consumers:** read a market's payouts only when its state is `Final`, at `finalized` commitment.

## Parameters

| Parameter                                   | v1 value |
| ------------------------------------------- | -------- |
| Outcomes per market                         | 2–8      |
| Class A review window floor                 | 2 h      |
| Class B and post-ruling review window floor | 24 h     |
| Ruling window floor (Class C)               | 48 h     |
| Flip timelock floor                         | 12 h     |
| Engine deadline after `resolves_at`         | 24 h     |
| Spec size                                   | ≤ 16 KiB |
| Fetches per source                          | ≥ 3      |

Floors are set in the config at initialization. Each market picks its own windows, at or above the floors.

## Not in v1

- k-of-n engine keys;
- spec admission signatures;
- a guardian or co-signer for flips;
- bonded reviews (v1 holds no tokens);
- Arweave receipts;
- TEE inference;
- spec fuzzing;
- an EVM adapter;
- a self-authenticating tier for signed or on-chain sources.
