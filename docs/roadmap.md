# Roadmap

Engine first, web last. Build every phase in order without stopping; each ends on a check that passes. Tests follow [AGENTS.md](../AGENTS.md#tests): minimal flow tests, no unit tests.

## Phase 0: scaffold

The empty workspace with every tool wired, so later phases only add code.

**Deliverables:**

- A Cargo workspace (`programs/*`) and Bun workspaces (`spec`, `engine`, `clients/ts`).
- Pinned versions: Rust, Solana CLI, Anchor, LiteSVM and solana-kite, picked together to match Kite's compatibility line.
- rustfmt, clippy and prettier configs, and a `.gitignore`.
- An `anchor init`-style program skeleton with one no-op instruction.
- The Codama script that turns the IDL into `clients/ts`.
- CI with two jobs:
  - format, clippy, and the Rust and Bun tests;
  - `anchor build`, Codama, plus a check that the generated client is up to date.

**Exit:** CI is green. A LiteSVM + Kite test calls the no-op instruction. A Bun test imports the generated client.

## Phase 1: spec v2 and linter (`spec/`)

**Deliverables:**

- The JSON schema and TypeScript types.
- `lint(bytes) → { errors, warnings, classAEligible, specHash }`.
- A tiny CLI.
- Fixture specs for each template.

**Exit:** one test lints the fixtures: the valid ones pass, and one broken fixture per lint rule fails with that rule's error.

## Phase 2: engine in shadow mode (`engine/`)

**Deliverables:**

- The model interface, with an OpenAI-compatible adapter and a fake model for tests.
- Every pipeline stage through the receipt.
- The A/B/C classifier.
- A shadow harness: load resolved markets, draft and lint a spec for each, run the pipeline, compare with the real outcome, and write a report.

**Exit:**

- An offline test runs the whole pipeline on fixtures with the fake model and checks the class and receipt for an A, a B and a C case.
- The shadow harness runs against live endpoints when keys are set, and writes the report: class shares, Class A accuracy, the share a plain data feed could settle, and the share with signed or on-chain sources.

**Before going live** (it doesn't block the build), the shadow report on about 500 resolved markets should show at least 30% of the target customer's markets at Class A with zero errors, and Class A not almost entirely feed-settleable.

## Phase 3: program core (`programs/opal`)

**Deliverables:**

- **Config:** upgrade-authority-gated init with the engine key and floors; a two-step authority transfer; an engine-key update.
- **Operators:** register; rotate keys; freeze and unfreeze, with clock pause.
- **Markets:** register; post a proposal; escalate with no proposal; finalize; apply the fallback.
- Events for each.
- The regenerated client.

**Exit:** LiteSVM tests walk a market down each path to `Final` (Class A, Class B, Class C with fallback, no proposal), and reject a non-engine poster, a window below its floor and any action while frozen.

## Phase 4: operator powers

**Deliverables:** rule on an escalated market; void; queue a flip and execute it after the timelock.

**Exit:** LiteSVM tests cover a ruling, a void, and a flip executed after its timelock. They reject a second flip and a flip before the timelock, and check that unfreezing shifts deadlines by the frozen time.

## Phase 5: engine on-chain

**Deliverables:**

- The engine posts proposals through the generated client with the engine key.
- Receipts are stored and served.
- A TypeScript integration test runs the pipeline on fixtures, then posts, finalizes and reads back on LiteSVM.
- One surfpool end-to-end run.
- A devnet deploy script.

**Exit:** the integration test takes a fixture market from registration to `Final`, with the engine posting the proposal.

## Phase 6: web (`web/`)

**Deliverables:**

- The operator queue (Class B flagged, Class C to rule), with the engine's draft and receipt.
- Market pages.
- A public override log (voids, flips, rulings against the engine).
- Wallet connection through framework-kit.

**Exit:** the app builds and typechecks, and an operator can do every overrider action from the UI against a local validator.

## Later, when a customer asks

k-of-n engine keys, then in no particular order:

- spec admission signatures;
- a guardian or co-signer for flips;
- bonded reviews;
- Arweave receipts;
- an EVM adapter;
- a self-authenticating tier.

## Open questions

| Question                                                         | Needed by                     |
| ---------------------------------------------------------------- | ----------------------------- |
| Which design partner, and which market templates do they run?    | phase 2 (shadow set), phase 5 |
| Which model endpoints and families for extraction and the panel? | phase 2                       |
| Where do receipts live before Arweave?                           | phase 5                       |
| Who holds the config authority and engine key on devnet?         | phase 5                       |
