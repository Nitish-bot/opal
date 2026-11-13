# Architecture

What the program does today, and what is left to build. The target rules are in [protocol.md](protocol.md); terms are in [glossary.md](glossary.md).

## Status

| Capability                                            | Status   | Notes                                                                                     |
| ----------------------------------------------------- | -------- | ----------------------------------------------------------------------------------------- |
| Create assertion, bond vault, undisputed finalization | Built    | The bond is the fixed Participant Bond, `participant_bond_usdc`.                          |
| First dispute, resolver verdict, LLM finalization     | Built    | The dispute bond is the same Participant Bond.                                            |
| Challenge to `PendingVote`                            | Built    | Locks the third bond. Nothing moves the Assertion further until the vote stage exists.    |
| Push settlement (`settlement.rs`)                     | Built    | All pre-vote payouts go through it.                                                       |
| Off-chain resolver service                            | To build | Lives in [jewl-labs/opal-resolver](https://github.com/jewl-labs/opal-resolver), not here. |
| Vote stage                                            | Gated    | [vote-stage.md](vote-stage.md). Waits on the MagicBlock feasibility spike.                |

Nothing is officially deployed, so account layouts can still change freely. The off-chain resolver reads `ProtocolConfig`, so coordinate layout changes with it.

## Accounts

All program accounts are zero-copy (`#[account(zero_copy(unsafe))]` with `#[repr(C, packed)]`) and use primitive fields with sentinels (see [AGENTS.md](../AGENTS.md)).

| Account                | Seeds                            | Holds                                                                                                                                                                    |
| ---------------------- | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `ProtocolConfig`       | `["protocol_config"]`            | authority, pending authority, `usdc_mint`, treasury token account, resolver key, Participant Bond, Treasury Share bps, liveness and challenge windows, resolver deadline |
| `AssertionAccount`     | `["assertion", asserter, nonce]` | nonce, asserter, statement, `resolution_spec_id`, state, deadlines, outcome, bond, links to its dispute and round accounts                                               |
| Bond vault (SPL token) | `["bond_vault", assertion]`      | every bond for the Assertion; its authority is the Assertion PDA                                                                                                         |
| `LlmDisputeAccount`    | `["llm_dispute", assertion]`     | disputer, bond, `settlement_resolution` (blocks double settlement)                                                                                                       |
| `LlmResolutionRound`   | `["llm_round", assertion]`       | verdict, request and resolve times, resolver and challenge deadlines                                                                                                     |
| `VoteDisputeAccount`   | `["vote_dispute", assertion]`    | disputer, bond, the challenged verdict                                                                                                                                   |

Dispute and round accounts are seeded by the Assertion key, so Anchor's seeds constraint already ties them to their Assertion; handlers don't re-check the stored links. Nothing is ever closed.

## Instructions

| Instruction                     | Caller            | Requires                                                                                               | Effect                                                                                                            |
| ------------------------------- | ----------------- | ------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| `initialize_protocol_config`    | upgrade authority | sane bps and windows, resolver not default                                                             | creates the singleton config                                                                                      |
| `create_assertion`              | asserter + payer  | statement of 1–280 printable ASCII bytes, non-zero spec ID, configured mint                            | creates the Assertion and vault, deposits the bond, sets the liveness deadline                                    |
| `dispute_assertion`             | any wallet        | `Asserted`, before the liveness deadline; a second dispute fails in Anchor's `init` ("already in use") | deposits the Participant Bond, creates the dispute and round, sets the resolver deadline, `PendingLLM`            |
| `submit_llm_resolution`         | resolver key      | `PendingLLM`, before the resolver deadline, outcome 0, 1 or 3                                          | records the verdict, sets the challenge deadline, `AssertedLLM`                                                   |
| `challenge_llm_resolution`      | any wallet        | `AssertedLLM`, before the challenge deadline                                                           | deposits the Participant Bond, creates the vote dispute, `PendingVote`                                            |
| `finalize_undisputed`           | anyone            | `Asserted`, no dispute, at or after the liveness deadline                                              | settles `Undisputed`, `Resolved` with `True`                                                                      |
| `finalize_llm_resolution`       | anyone            | `AssertedLLM`, at or after the challenge deadline                                                      | settles `LlmVerdict`, `Resolved` with the verdict                                                                 |
| `finalize_resolver_unavailable` | anyone            | `PendingLLM`, at or after the resolver deadline                                                        | settles `ResolverUnavailable`: both bonds refund in full, no outcome                                              |
| `update_resolver`               | config authority  | new key not default, differs from the current one                                                      | replaces the resolver key, emits `ResolverUpdated`                                                                |
| `propose_authority`             | config authority  | none; the default key clears a pending proposal                                                        | sets the pending authority, emits `AuthorityProposed`                                                             |
| `accept_authority`              | pending authority | signer is the pending authority                                                                        | moves `ProtocolConfig.authority` only (not the upgrade authority or treasury owner), emits `AuthorityTransferred` |

States in code: `Asserted` 0, `PendingLLM` 1, `AssertedLLM` 2, `PendingVote` 3, `Resolved` 5, `ResolverUnavailable` 6. Value 4 is reserved for the vote stage's `Voting`.

## Settlement

`programs/opal/src/settlement.rs` is the only code that moves funds out of a bond vault. Handlers do their state and deadline checks, then make one call:

```rust
settle(Settlement::LlmVerdict { outcome }, &positions, treasury_bps, treasury, accounts, signer_seeds)?;
```

`settle` checks the recipient token-account owners, the treasury key (when the instruction takes a treasury account) and vault coverage before moving anything, then transfers each non-zero leg signed by the Assertion PDA. The private `plan` function computes the payouts, and its unit tests pin the numbers and check that payouts always sum to the bonds. When the fee and bond rules change, the change goes in `plan` and its test table. The vote stage does not extend this module: its payouts are claims ([vote-stage.md](vote-stage.md)).

## Testing

- `cargo test -p opal`: pure unit tests, currently the settlement planner. Put new pure logic (validators, lifecycle rules) behind a function that is tested here.
- `anchor test`: `tests/opal.test.ts` on surfpool. Deadlines are crossed with surfpool's `surfnet_timeTravel` cheatcode, not sleeps. Negative tests assert the exact error name. Seeds, states and outcomes are read from the IDL (`#[constant]` in `constants.rs`).
- CI (`.github/workflows/ci.yml`) runs prettier, `cargo fmt --check` and `cargo test` in one job, and `anchor build` plus `anchor test` in another.

## Known gaps

- **`anchor build` warns about a program-ID mismatch** when `target/deploy/opal-keypair.json` differs from `declare_id!`. It does not affect tests.
