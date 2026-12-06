# Opal

Opal answers questions for markets on Solana. Integrator programs read the answers and settle their own markets. Opal holds no market funds.

## Integrating with Opal

Create the Question when you create the market. Upload its Specification to Arweave first: a JSON file of up to 16 KB (16,384 bytes) with this shape.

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

A Yes/No Question lists two Outcomes, `{ "name": "Yes" }` and `{ "name": "No" }`. Every Question lists 2 to 32 Outcomes in a fixed order. Each `name` is at most 100 characters and unique, ignoring case and surrounding spaces. `description` is optional, and any other field makes the file invalid. Opal can't check the file at creation, so an invalid one fails every Attempt and ends Void.

Onchain, the Question stores only the file's Arweave address, byte length and SHA-256 hash, plus how many Outcomes it lists. That keeps Question creation small enough for an ordinary legacy transaction alongside your own market-creation instructions. If you need more room, use a v0 transaction with an address lookup table.

When you create the Question you also set its minimum confidence: how sure the Panel must be before its pick becomes the Answer, as a whole percent from 51 to 100. It defaults to 67. A higher value means fewer wrong Answers but more "too early" reports, and so more Questions ending Void.

Bind each market or bet to the Question's address and an Outcome's index. The Answer is exactly one Outcome, or Void:

- If the Answer is Outcome *i*, the market reads Yes.
- If the Answer is another Outcome, it reads No.
- If the Answer is Void, it reads Void.

If your list might miss the real result, add an "Other" Outcome. Without one, a result you didn't list ends as Void. What Void means for your funds is up to you; disclose it before users trade.

You can settle as soon as a Question is Resolved, or as soon as an Answered Question's Review window ends. At that point the Answer is final and the Reviewer can no longer change it. Anyone can update the stored state to Resolved.

### Reading a Question

Read the Question account with types generated from Opal's IDL, not by byte offset. In an Anchor program, put the IDL in an `idls/` folder and use `declare_program!(opal)`. That gives you a typed `Account<'info, opal::accounts::Question>` and checks the account's owner and discriminator. Anywhere else, `anchor codama generate` builds JavaScript, Rust or Go clients from the same IDL.

The Answer is final when:

```
state == Resolved || (state == Answered && now >= posted_at + review_window)
```

An SDK with helpers for this is planned.

## The Admin Sets the Fee and the Trusted Workflow

Opal's settings live in the **Config** account, at the PDA with seed `config`. It records the Admin, the Fee mint, the Fee amount, the treasury token account that receives Fees, and the Chainlink forwarder and CRE workflow that Opal accepts reports from. The program's upgrade authority creates it with `initialize_config`, naming the Admin. After that, only the Admin can change it, with `update_config`. Both handlers refuse a treasury that doesn't hold the Fee mint.

## Prototype resolution

The prototype makes one Parallel Decisions call per Attempt, with Chainlink CRE making the call and delivering the result to Opal. A multi-model Panel and its Threshold come later. Per-Attempt logs stay in CRE monitoring for debugging.

An Attempt counts when Opal accepts the report for the current request, including a report that says it is too early to answer. A request can be renewed after 15 minutes without a report. Counted Attempts are spaced by the Integrator's configured interval, which defaults to 12 hours. After three counted Attempts without an Answer, the Question's Answer is Void, subject to its Review window. When fees apply, the Integrator pays one USDC Fee per Question at creation.

Opal accepts reports for a Pending Question only before its Deadline. At or after the Deadline, anyone can post Void for a Question that is still Pending, and its configured Review window begins when Void is posted. Any Review window already in progress continues to its original end time.

## Building and Testing

You need the Solana CLI 3.1.13 or newer (Anchor recommends 4.1.2) and Anchor CLI 1.2.2, which `anchor/Anchor.toml` pins (`avm install 1.2.2 && avm use 1.2.2`).

Two Rust compilers are involved:

- `anchor build` compiles the program for SBPF v3 with platform-tools v1.57, which brings its own Rust 1.95.
- The LiteSVM tests use the Rust that `anchor/rust-toolchain.toml` sets, 1.100.1, because LiteSVM's Agave crates need Rust 1.98.1 or newer.

So `rust-version` in `anchor/Cargo.toml` must stay at or below 1.95. Above that, `anchor build` refuses to compile the program.

From `anchor/`:

```
anchor build
anchor test
```

`anchor test` runs the LiteSVM integration tests in `anchor/programs/opal/tests/` against the program `anchor build` compiled, so build again after every program change. The tests load Circle's devnet USDC mint, the Fee mint in every test, from a saved copy of the devnet account. They also load devnet's wrapped SOL mint, to give a treasury the wrong token.

The program's private key is `anchor/target/deploy/opal-keypair.json`. It is gitignored, and deploying to the program ID `9iMe8yvEiixTTcxpJaFWk5SALaPoXfeG2MtoVd4CWQji` needs it, so keep a copy somewhere safe.
