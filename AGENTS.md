# Opal: agent guide

How to work in this repo. What Opal is and how it fits together lives in [docs/architecture.md](docs/architecture.md); the build order is in [docs/roadmap.md](docs/roadmap.md); terms are in [docs/glossary.md](docs/glossary.md). Read the architecture before building anything, and don't restate it here.

## Layout

```
spec/            @opal/spec: spec v2 schema, types and linter (TS, publishable)
engine/          @opal/engine: resolution pipeline, shadow harness, proposal poster (TS)
programs/opal/   Anchor program (Rust)
clients/ts/      Codama-generated @solana/kit client (generated, checked in)
web/             frontend (last phase)
docs/            architecture, glossary, roadmap
```

Commands are added here as each phase lands them.

## Working principles

- **Think first.** State your assumptions. If a request has more than one reading, say so instead of picking silently; if something is unclear, ask.
- **Simplest thing that works.** No speculative features, abstractions, config knobs or handling for cases that can't happen. If 200 lines could be 50, rewrite it.
- **Surgical changes.** Touch only what the task needs, match the surrounding style, and remove only the orphans your change creates.
- **Verify against a goal.** Turn the task into a check (a failing test, a passing command) and loop until it passes.
- **Docs hold architecture; code holds detail.** Change the docs when a component, boundary, trust assumption or rule changes. Don't copy field lists, signatures or error names into docs.

## Comments

Write a comment only when the code cannot say it: a non-obvious why, an invariant the types don't enforce, or a trap the next reader will fall into. Prefer a better name or a smaller function over a comment.

- No comments that narrate what the next line does, no section banners, no commented-out code.
- Doc comments on public items only when the name and types leave the contract unclear.
- A "why" is one line. Longer reasoning belongs in the docs or the commit message.

## Rust (program)

- **Anchor 1.x.** One instruction per file under `instructions/<concept>/` (`config/`, `operator/`, `market/`). Each file exports `handler`, its `Accounts` struct, and an `Args` struct only when it takes arguments.
- **Thin handlers.** Check signers, state and deadlines with `require!` first, then mutate. Rules shared by several handlers (payout validation, window floors, deadlines) are plain functions.
- **Zero-copy accounts:** `#[account(zero_copy(unsafe))]` with `#[repr(C, packed)]`, primitive fields only (`u8/u16/u64/i64/Pubkey/[u8; N]`). No `Option`, `bool` or enums in state; use sentinels (`Pubkey::default()`, `TIMESTAMP_NONE`, `255` for "none"). Drop a `load()` borrow before taking a `load_mut()`.
- **Constants, not magic numbers.** Seeds, states, classes, sources and sentinels live in `constants.rs`; mark the ones clients need `#[constant]` so they reach the IDL.
- **Checked math only** on amounts and timestamps, through the helpers in `utils.rs`.
- **Errors:** one `OpalError` enum, every variant with a `#[msg]`.
- **Events** for every state change an auditor would count.
- **Deadline boundary:** an action due before a deadline needs `now < deadline`; a finalizer needs `now >= deadline`.
- **Addresses:** PDAs that a client picks include a creator-chosen nonce, so nobody can front-run the address.
- **Tests** live in `programs/opal/tests/`, on LiteSVM with [solana-kite](https://docs.rs/solana-kite) helpers. Cross deadlines by setting the `Clock` sysvar, never by sleeping. Each test builds its own `LiteSVM`.

## TypeScript (spec, engine, clients, web)

- **Bun** for running, testing (`bun:test`) and workspaces. Strict `tsconfig`.
- **@solana/kit** types and the generated client only; no `@solana/web3.js`. Never hand-write account layouts or copy constants from Rust: import them from `clients/ts`.
- **Amounts** are `bigint`; JSON carries them as base-10 strings.
- **Tests** are flat and offline: fixtures and a fake model, never live network or LLM calls. Program-facing tests run on LiteSVM.
- Prettier: single quotes, 2-space indent, `trailingComma: "es5"`, width 100.

## Tests

Write minimal tests and no unit tests.

- **Test flows end to end** through public entry points: program instructions on LiteSVM, the linter's `lint`, the engine's pipeline run. Don't write tests for internal functions.
- **What to cover:** one happy path per flow, plus the rejections that guard a limit (signer checks, window floors, operator powers, freeze). Assert the exact error name.
- **What to skip:** tests that restate the code, exhaustive input tables, and coverage for its own sake.

## Git

- Remotes: `origin` is the fork, `upstream` is jewl-labs/opal. Update a branch by merging `upstream/main`; don't rebase.
- Commit messages are conventional, lower-case and short (`feat(program): add market freeze`). Add a body only when needed, in a sentence or two. No co-author trailers.
- Docs-only PRs stay docs-only. Each roadmap phase lands as its own PR.
