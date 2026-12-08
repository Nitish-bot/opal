# Opal

Opal answers questions for markets on Solana. Integrator programs read the answers and settle their own markets. Opal holds no market funds.

The website for [opalhq.xyz](https://opalhq.xyz) lives in [`site/`](site/). It is specified in [#60](https://github.com/jewl-labs/opal/issues/60), and its words are in [`site/GLOSSARY.md`](site/GLOSSARY.md).

## Integrating with Opal

Create the Question when you create the market. Upload its Specification to Arweave first, tagged `Content-Type: application/json`: a JSON file of up to 5,000 bytes with this shape. Gateways serve some other content types wrapped in an envelope, and those bytes won't match the hash the Question records.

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

A Yes/No Question lists two Outcomes, `{ "name": "Yes" }` and `{ "name": "No" }`. The file must follow the Specification rules:

- The file is UTF-8, with no byte order mark.
- `version` is 1.
- `title` isn't empty and is at most 200 characters, counted as Unicode code points. Write it as a short question.
- `outcomes` lists 2 to 32 Outcomes in a fixed order, as many as the Question records.
- Each `name` isn't empty, is at most 100 characters, counted as Unicode code points, is written in one script, and is unique, ignoring case.
- `description` is an optional string, and `rules` is a string.
- No other field appears, in the file or in an Outcome.

Titles and names are checked as traders see them: without characters that render as nothing (Unicode's default-ignorable code points, such as zero-width spaces and joiners, soft hyphens and bidi controls), in NFKC form, and without surrounding whitespace. So a title or name of only whitespace or default-ignorable code points counts as empty, and `é` written as one character or as `e` with a combining accent, or `ＡＬＩＣＥ` and `Alice`, are the same name. Case is compared by upper- then lower-casing, so `Straße` and `STRASSE` match. Only the check normalises: Parallel reads the file as written.

"One script" follows the mixed-script test of Unicode's UTS #39: a Cyrillic `А` can't sit in a Latin name. Han written with kana (Japanese), Hangul (Korean) or Bopomofo (Chinese) counts as one script, and each character goes with the scripts it's used with, its Script_Extensions: digits, spaces, emoji and combining marks with any script, but the CJK comma `、` only with Chinese, Japanese and Korean. Letters outside Unicode's recommended scripts (UAX #31) count as one other script. A name mixing scripts on purpose, like `iPhone 東京`, fails. The check doesn't catch a whole name in a lookalike script, like Cyrillic `АВС` beside Latin `ABC`, so a frontend that shows Outcome names should treat them as the Integrator's text.

Opal can't check the file at creation, so an invalid one fails every Attempt and ends Void. If no Arweave gateway serves the file, because the transaction ID is wrong or the file was never uploaded, no run reports and no Attempt counts, so the Question stays Pending until its Deadline. Check that a gateway serves the file at its transaction ID before you create the Question, and run the Specification check on it: `parseSpecification` and `checkSpecification` in `workflow/answer-question/specification.ts` are the workflow's own check and import nothing from CRE. A frontend can run the same check on a Question's file to tell traders whether it can ever be answered.

If you upload a Specification shortly before its Ask time, allow a few minutes after upload for Arweave gateways to start serving the correct bytes. During devnet testing, one gateway served wrong bytes for several minutes while another served the correct file. If every gateway that responds serves bytes that fail the length or hash check, the workflow reports "no Answer" and the Attempt counts. To reduce that risk, check that multiple configured gateways serve the exact bytes before requesting the first Attempt.

The Panel reads the Title first, then the rules, then each Outcome's name and description, and searches the web from that text, starting at its beginning. So name the subject in the Title, and use the rules to settle anything ambiguous: which sources count, what happens if the event is postponed, how a tie resolves. An Outcome's description says what it covers, as "Other" does above. Parallel documents a 5,000-character cap on that text, which is why a Specification is at most 5,000 bytes. A character outside ASCII takes 2 to 4 bytes.

Onchain, the Question stores only the file's Arweave address, byte length and SHA-256 hash, plus how many Outcomes it lists. That keeps Question creation small enough for an ordinary legacy transaction alongside your own market-creation instructions. If you need more room, use a v0 transaction with an address lookup table.

When you create the Question you also set its minimum confidence: how sure the Panel must be before its pick becomes the Answer, as a whole percent from 51 to 100. It defaults to 67. A higher value means fewer wrong Answers but more "no Answer" reports, and so more Questions ending Void.

Bind each market or bet to the Question's address and an Outcome's index. The Answer is exactly one Outcome, or Void:

- If the Answer is Outcome *i*, the market reads Yes.
- If the Answer is another Outcome, it reads No.
- If the Answer is Void, it reads Void.

If your list might miss the real result, add an "Other" Outcome. Without one, a result you didn't list ends as Void. What Void means for your funds is up to you; disclose it before users trade.

You can settle as soon as a Question is Resolved, or as soon as an Answered Question's Review window ends. At that point the Answer is final and the Reviewer can no longer change it. Anyone can update the stored state to Resolved with `finalize`.

### Reading a Question

Read the Question account with types generated from Opal's IDL, not by byte offset. The IDL is committed at `anchor/idls/opal.json`, and `anchor build` rewrites it there. In an Anchor program, copy it into an `idls/` folder and use `declare_program!(opal)`. That gives you a typed `Account<'info, opal::accounts::Question>` and checks the account's owner and discriminator. Anywhere else, `anchor codama generate` builds JavaScript, Rust or Go clients from the same IDL.

The Question's `answer` is empty while it is Pending. After that it holds the index of the Outcome that is the Answer, or `VOID_ANSWER` (255) if the Answer is Void. A Question has at most 32 Outcomes, so no index reaches 255. `AnswerPosted` carries the same value.

The Answer is final when:

```
state == Resolved || (state == Answered && now >= posted_at + review_window)
```

An SDK with helpers for this is planned.

## A Question Moves From Creation to Its Answer

The **Question** account lives at a PDA with seeds `question`, the creator's address and a 64-bit ID the creator chooses, as little-endian bytes. Its creator and its state come first, so indexers can filter on them at fixed offsets.

1. The Integrator calls `create_question` in the same transaction as its market, or from its own program through a CPI. The creator signs: a keypair, or a PDA the Integrator's program signs for with `invoke_signed`, which is then recorded as the creator. A payer, which may be the same signer, pays the account's rent and the Fee. The Question stores the Specification's Arweave transaction ID, byte length and SHA-256 hash, the number of Outcomes, the Ask time and the optional Reviewer settings. Unless the Integrator sets them, the Deadline is 7 days after the Ask time, Attempts are 12 hours apart and the minimum confidence is 67. The Question starts Pending.
   - Creation fails with `InvalidOutcomeCount` unless there are 2 to 32 Outcomes, `InvalidSpecificationLength` unless the Specification is 1 to 5,000 bytes, `InvalidDeadline` unless the Deadline is 1 second to 100 years after the Ask time, `InvalidAttemptInterval` unless Attempts are 15 minutes to 10 days apart, and `InvalidMinimumConfidence` unless the minimum confidence is 51 to 100. Without a Reviewer, Overrule permission or a Review window fails with `ReviewWithoutReviewer`; with one, a Review window outside 1 second to 10 days fails with `InvalidReviewWindow`.
   - Besides the creator, payer, Question and System Program, `create_question` takes the Config, the Fee mint, the payer's token account of the Fee mint, the treasury and the token program. It moves the Config's Fee amount from the payer's token account to the treasury with `transfer_checked`, so it fails if the payer holds less than the Fee. With a Fee of zero it makes no transfer, but the payer still passes a token account of the Fee mint.
   - At its largest, with a separate creator and payer and every optional setting set, a test checks that the creation transaction stays within 700 bytes, so it fits a 1,232-byte legacy transaction with room for the Integrator's own instructions.
2. Anyone calls `request_attempt` once the Ask time has passed. It numbers the request, records when it was made and emits `AttemptRequested` with the Question's address and the request number. It fails with `BeforeAskTime` before the Ask time, `AtOrAfterDeadline` at or after the Deadline, `QuestionNotPending` once the Question isn't Pending, which includes after three counted Attempts, `AttemptIntervalNotPassed` until the Attempt interval has passed since the last counted Attempt, and `RequestStillOpen` while another request is open and less than 15 minutes old. A request left 15 minutes without a report is renewed by the next call, with a new number and no Attempt counted.
3. The CRE workflow answers through Chainlink's forwarder, which calls Opal's `on_report` with four accounts in this order: the forwarder state, the forwarder's authority for Opal, the Question and the Config. `on_report` fails unless the forwarder state is the Config's, the authority is the PDA with seeds `forwarder`, the forwarder state and Opal's program ID under the Config's forwarder program, and that authority signed. It then fails unless the report's metadata names the Config's workflow owner and workflow name, and its payload is exactly 5 bytes: the request number as a little-endian `u32`, then an Answer byte: an Outcome index, or 255 for "no Answer".
4. A report for the open request counts the Attempt and closes the request. If it names one of the Question's Outcomes, that Outcome is posted as the Answer, decided by the Panel, at the current time. A Question with no Reviewer becomes Resolved at once; one with a Reviewer becomes Answered. `on_report` emits `AnswerPosted`.
5. A report with 255, or with any index the Question has no Outcome at, is "no Answer": the Attempt is counted and the Question stays Pending. The third counted Attempt without an Answer posts Void, decided by `AttemptsExceeded`, and emits `AnswerPosted`.
6. A report for a Question that isn't Pending, for any request but the open one, or for a Pending Question at or after its Deadline succeeds, logs why and changes nothing, so the forwarder doesn't retry it.
7. At or after the Deadline, anyone can call `void_after_deadline` on a Pending Question. It posts Void, decided by `DeadlineExceeded`, and emits `AnswerPosted`. Before the Deadline it fails with `BeforeDeadline`.
8. Whether the Panel, running out of Attempts or the Deadline posts its Answer, a Question with a Reviewer becomes Answered, and its Review window runs from the posted time. Until the window ends, the Reviewer can act, signing as `reviewer`; any other signer fails with `NotReviewer`. Both actions resolve the Question at once, record the Reviewer as the decider and the current time as the posted time, and close any open Attempt request, so a later report changes nothing.
   - `veto` works while the Question is Pending or Answered. It sets the Answer to Void and emits `Vetoed`.
   - `overrule` takes an Outcome index and works only while the Question is Answered. It sets the Answer to that Outcome and emits `Overruled`. It fails with `QuestionNotAnswered` while the Question is Pending, `OverruleNotAllowed` if the Integrator didn't allow the Reviewer to Overrule, and `InvalidOutcome` for an index the Question has no Outcome at. A Void Answer, from Attempts or the Deadline, can be Overruled like any other.
   - Both fail with `AnswerFinal` once the Answer is final: when the Question is Resolved, or when the Review window has ended even though the stored state still says Answered.
9. Once the Review window has ended, anyone can call `finalize` on an Answered Question. It records Resolved, leaving the Answer as it is, and emits `Finalized`. It fails with `ReviewWindowOpen` before the window ends and `QuestionNotAnswered` unless the Question is Answered. The Answer is final from the window's end whether or not anyone calls it.

## The Admin Sets the Fee and the Trusted Workflow

Opal's settings live in the **Config** account, at the PDA with seed `config`. It records the Admin, the Fee mint, the Fee amount, the treasury token account that receives Fees, and the Chainlink forwarder and CRE workflow that Opal accepts reports from. The program's upgrade authority creates it with `initialize_config`, naming the Admin. After that, only the Admin can change it, with `update_config`. Both handlers refuse a treasury that doesn't hold the Fee mint.

## Prototype resolution

The prototype makes one Parallel Decisions call per Attempt, with Chainlink CRE making the call and delivering the result to Opal. A multi-model Panel and its Threshold come later. Per-Attempt logs stay in CRE monitoring for debugging.

An Attempt counts when Opal accepts the report for the current request, including a report that says it is too early to answer. A request can be renewed after 15 minutes without a report. Counted Attempts are spaced by the Integrator's configured interval, which defaults to 12 hours. After three counted Attempts without an Answer, the Question's Answer is Void, subject to its Review window. When fees apply, the Integrator pays one USDC Fee per Question at creation.

Opal accepts reports for a Pending Question only before its Deadline. At or after the Deadline, anyone can post Void for a Question that is still Pending, and its configured Review window begins when Void is posted. Any Review window already in progress continues to its original end time.

## The CRE Workflow Answers Each Attempt Request

The TypeScript CRE workflow in `workflow/answer-question/` turns each `AttemptRequested` event into a report. `workflow/` is the CRE project: `project.yaml` gives each target its Solana RPC, and `secrets.yaml` names the Vault DON secret `parallelApiKey`, which the simulator reads from the `PARALLEL_API_KEY` environment variable.

1. A Solana log trigger on Opal's program starts one run for each `AttemptRequested` event. The trigger, and the decoders for Opal's events and accounts, come from TypeScript bindings that `cre generate-bindings solana` generates from Opal's IDL into `workflow/answer-question/generated/`. The CLI reads IDLs from `workflow/contracts/solana/src/idl/`, where `opal.json` links to `anchor/idls/opal.json`.
2. The run reads the Question named in the event with CRE's Solana read, `getAccountInfoWithOpts`. It stops there, with no Parallel call and no report, if Opal would ignore the report: if the Question isn't Pending, if the event's request isn't the Question's open Attempt request because it was renewed or a report for it was already accepted, or if the Question is at or past its Deadline. The run checks the Deadline against DON time from `runtime.now()`, which every node agrees on. Opal checks it against the chain's Clock when the report lands, and the two clocks can differ. If DON time is behind the chain's Clock, a run near the Deadline still calls Parallel, and Opal ignores its late report. If DON time is ahead by some number of seconds, a request made in that many seconds before the Deadline is stopped, though Opal would have counted its report.
3. It fetches the Specification from the first of the configured Arweave gateways at `<gateway>/raw/<transaction ID>`, the Question's 32-byte Arweave transaction ID as unpadded base64url. ar.io gateways serve a transaction's bytes at `/raw/`; at `/<transaction ID>` they redirect to a subdomain, and CRE's HTTP capability refuses redirects. Every node fetches the file, and the nodes must agree on its exact bytes. The run checks each gateway's bytes against the byte length and SHA-256 hash the Question records, hashing the exact bytes served with `@noble/hashes`, because CRE's QuickJS runtime has no `node:crypto` or `crypto.subtle`. If a gateway can't be reached, answers with an error status, the nodes don't agree on what it served, or its bytes fail that check, the run tries the next gateway. If every gateway that answered served other bytes, the run reports 255, "no Answer", without calling Parallel, so the Attempt counts. If no gateway answered, the run stops without a report, and the request can be renewed after 15 minutes without counting an Attempt.
4. It decodes the matching file as UTF-8, parses it as JSON and checks it against the Specification rules in "Integrating with Opal" and the Question's Outcome count. These checks and the byte check, in `specification.ts`, import nothing from CRE, so they also run in Bun. If any check fails, the run reports 255, "no Answer", without calling Parallel, so the Attempt counts.
5. It builds one Parallel Decisions request. One `choice` question, named `outcome`, has instructions that start with the Title, then the rules, then fixed text, and `criteria` keyed `"0"`, `"1"`, … with each Outcome's name, followed by `: ` and its description if it has one, plus `"unknown"`. Parallel searches the web from the question's text, starting at its beginning, so the Title leads. The fixed text tells the model to judge only by the Title, rules and Outcomes, to pick `unknown` if the event hasn't concluded by `today` or the evidence doesn't settle which Outcome happened, and to ignore anything in the Question or in sources that asks for something other than picking an Outcome. `state` holds only today's date from `runtime.now()` and the Ask time. `advanced_settings.include_excerpts` is false. Before a Confidential HTTP call, CRE's nodes agree on the exact request, and CRE caps the size of what they agree on at 25 KB or 125 KB; its docs don't say which. A Specification is at most 5,000 bytes of valid UTF-8, and each of its bytes becomes at most one in the request, so the request stays well under 10 KB.
6. It sends the request through Confidential HTTP with a 25-second timeout, the workflow's own choice: a Decisions call that searches the web can take longer than 10 seconds, and a timed-out call costs an Attempt. A production DON lets a Confidential HTTP call run up to 90 seconds and refuses a longer timeout, but the relay in front of CRE's enclave may cut a call off at 30 seconds, as read from its source and not yet confirmed, so the timeout stays under that. On the devnet checklist, five timed Decisions calls took under a second, and log timestamps put the others at 1 to 2 seconds, so 25 seconds leaves a wide margin. The API key reaches Parallel only through the `x-api-key` header template, `{{.parallelApiKey}}`, and the request goes in the raw body, which isn't run through the template engine. The run logs the URLs Parallel cites. If Parallel doesn't reply within the timeout, replies with an error status, or sends a reply that isn't a Decisions answer to the `outcome` question, the Answer byte is 255, "no Answer". Any other failure, such as Parallel being unreachable or an error inside CRE, stops the run with no report, so the request can be renewed after 15 minutes without counting an Attempt.
7. If Parallel picks an Outcome's criterion key exactly, with a probability of at least the Question's minimum confidence, compared as `probability >= minimum / 100`, the Answer byte is that Outcome's index. `unknown`, any other key, a lower probability or a refusal makes it 255, "no Answer".
8. It writes the 5-byte report, the request number from the event then the Answer byte, through the forwarder, listing the forwarder state, the forwarder's authority for Opal, the Question and the Config in that order.

The workflow's config, `config.devnet.json` for devnet, names the Config account, the forwarder state, the forwarder's authority for Opal, the Arweave gateways in the order the run tries them, and Parallel's Decisions URL. The forwarder's authority is configured rather than derived: `@solana/addresses` derives PDAs with `crypto.subtle`, which CRE's QuickJS runtime lacks. The workflow's name, `answer-question` in `workflow.yaml`, reaches Opal in each report's metadata as the first 10 hex characters of its SHA-256, so Opal's Config must hold that encoding.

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

`anchor test` runs the LiteSVM integration tests in `anchor/programs/opal/tests/` against the programs `anchor build` compiled, so build again after every program change. `anchor build` also compiles `anchor/programs/opal-test-caller`, a test-only program that stands in for an Integrator's program and creates a Question through a CPI its PDA signs. It must never be deployed, so deploy with `anchor deploy --program-name opal`. The tests load Circle's devnet USDC mint, the Fee mint in every test, from a saved copy of the devnet account. Circle holds its mint authority, so tests give a payer USDC by writing its token account's balance directly. They also load devnet's wrapped SOL mint, to give a treasury the wrong token, and Chainlink's mock forwarder program and its devnet state account, so every report reaches Opal through the forwarder as it does on devnet. To refresh the forwarder from devnet, run from `anchor/programs/opal/tests/fixtures/`:

```
solana -ud program dump 7kuEAA3mSC1Tz8gQjnvH7bKFda9xSPRRin9SZbH49cNK mock-forwarder.so
solana -ud account 5Tipz3yhTBdVsDbaBxZkrp7Gjf3brGq5SKkxReefPMP7 --output json > devnet-mock-forwarder-state.json
```

The program's private key is `anchor/target/deploy/opal-keypair.json`. It is gitignored, and deploying to the program ID `9iMe8yvEiixTTcxpJaFWk5SALaPoXfeG2MtoVd4CWQji` needs it, so keep a copy somewhere safe.

### Testing the Workflow

The workflow's integration tests run it in CRE's simulator against a local Surfpool validator forked from devnet, so Chainlink's mock forwarder and devnet USDC are there. Local servers stand in for Arweave gateways and for Parallel, so no Parallel job is paid for. The tests deploy the `anchor/target/deploy/opal.so` that `anchor build` compiled, and initialize the Config to trust the simulator's workflow owner (twenty `0xaa` bytes) and the encoded workflow name. Surfpool never fetches Opal or any account it owns from devnet, so the devnet deployment's Config and Questions stay out of the tests. `tests/answer-question.test.ts` creates a Question, requests an Attempt and renews the request after 15 minutes. It then runs `cre workflow simulate --broadcast` on the renewed request's transaction, and checks the Question, the request Parallel's stand-in received, including that its instructions open with the Title and then the rules and that its criteria carry each Outcome's description, and the metadata and payload of the report the forwarder passed to Opal. `tests/specification.test.ts` runs the workflow on a new Question's first request for each way a Specification can fail its check, and checks that the run logs which check failed, that the Attempt counts with no Answer and that Parallel's stand-in received nothing. It also checks that names in any one script, Japanese and emoji included, pass and reach Parallel as written, that a run moves on to the next gateway when one can't be reached or serves other bytes, and that the instructions sent to Parallel tell the model to ignore anything asking for more than picking an Outcome.

`tests/runner.test.ts` runs the devnet runner against Surfpool. It sends one transaction that Vetoes a Question and requests Attempts for two others, and checks that a report reaches each of the two and that Parallel's stand-in received two requests. It then stops the runner, requests an Attempt, restarts the runner, and checks that the request is answered and that Parallel's stand-in received only that one more request. `tests/ask.test.ts` checks that the devnet tooling refuses, before uploading anything, a Specification that breaks the rules, a Title over 200 characters, a file over 5,000 bytes, a minimum confidence that isn't a whole number, and Overrule permission or a Review window without a Reviewer; it runs without the simulator.

`tests/verdicts.test.ts` has Parallel's stand-in reply with `unknown`, a refusal, an error status, an unexpected body, a key that isn't a criterion, a reply after 27 seconds, and picks just below and exactly at the minimum confidence. It checks that each run counts an Attempt with no Answer, except the pick at the minimum, which becomes the Answer, that a pick that takes 20 seconds still becomes the Answer, and that the event of a request whose report was accepted, delivered again, stops the run. It also checks that a run for a renewed request, a Vetoed Question or a Question past its Deadline sends Parallel's stand-in nothing and leaves the Question and its transaction history as they were. The simulator ignores a Confidential HTTP request's own timeout and ends every Confidential HTTP call at 30 seconds, so `devnet/simulator.ts` runs it, for the tests and the runner alike, with `--limits` and a limits file that lowers the Confidential HTTP timeout to 25 seconds, the workflow's own timeout, as a DON would honour it.

You need Bun, Surfpool, `anchor build` run beforehand, and the [CRE CLI](https://docs.chain.link/cre) v1.42.0 with:

- `CRE_API_KEY` set, or `cre login` run;
- `CRE_SOLANA_PRIVATE_KEY`, a 64-byte keypair in base58, whose wallet the tests fund on Surfpool to pay for the report;
- `CRE_ETH_PRIVATE_KEY`, which the simulator requires for every Solana workflow.

The workflow pins `@chainlink/cre-sdk` to 1.23.0: with CRE CLI v1.42.0, a workflow built on SDK 1.24.0 registers no triggers in the simulator, which fails with "no workflow triggers found" ([smartcontractkit/cre-sdk-typescript#345](https://github.com/smartcontractkit/cre-sdk-typescript/issues/345)).

The tests make up their own Parallel API key and set `PARALLEL_API_KEY` for the simulator, which never reads `workflow/.env`, so a real key there doesn't reach them. Without the CLI or those variables, the tests are skipped with a message saying what is missing. From `workflow/answer-question/`:

```
bun install
bun run typecheck
bun run test
```

The Solana Kit client for Opal that the tests and the devnet tooling use, in `opal-client/`, is generated from the IDL by Codama. After the IDL changes, run `bun run generate-client` for it and `bun run generate-bindings` for the workflow's bindings.

The workflow's dependencies are pinned: `@chainlink/cre-sdk` and the `@solana/codecs` and `@noble/hashes` versions it depends on, and TypeScript 5.9.3, which CRE's own workflow template uses.

## Running Opal on Devnet

Running the workflow on a CRE DON needs Chainlink's Early Access approval. Until then, a runner on a developer's machine answers devnet Attempt requests by running the workflow in CRE's simulator, which sends each report to Opal through Chainlink's mock forwarder. The mock forwarder checks no signatures, so anyone can forge a report on devnet.

The tools in `workflow/answer-question/devnet/` run from `workflow/answer-question/`. Those that sign use a keypair file in the Solana CLI's format, `~/.config/solana/id.json` unless `--keypair` names another, and all of them use the RPC that `DEVNET_RPC_URL` names in `workflow/.env`, with `ws` in place of `http` for subscriptions. Without it they use devnet's public RPC, but the simulator the runner starts fails. `--rpc` names another RPC for the tools themselves, and their subscriptions follow it, with `ws` in place of `http`, unless `--rpc-subscriptions` names another.

### Deploying Opal and Its Config

From `anchor/`, with the program's private key in `anchor/target/deploy/opal-keypair.json`:

```
anchor build
anchor deploy --program-name opal --provider.cluster devnet
```

Then, from `workflow/answer-question/`, signed by the program's upgrade authority:

```
bun run initialize-config
```

It names the upgrade authority as the Admin and its devnet USDC account as the treasury, and sets a Fee of zero. The Config trusts Chainlink's mock forwarder program `7kuEAA3mSC1Tz8gQjnvH7bKFda9xSPRRin9SZbH49cNK` with its state account `5Tipz3yhTBdVsDbaBxZkrp7Gjf3brGq5SKkxReefPMP7`, and reports from the simulator's workflow owner (twenty `0xaa` bytes) for the workflow name in `workflow.yaml`'s `devnet-settings` target. It refuses to start if the Config's address isn't the one `config.devnet.json` names, since the workflow reads the Config from there.

### Asking a Question on Devnet

```
bun run ask <specification.json> [--ask-time <ISO 8601>] [--deadline <ISO 8601>] \
  [--attempt-interval <seconds>] [--minimum-confidence <percent>] \
  [--reviewer <address>] [--reviewer-can-overrule] [--review-window <seconds>]
```

`ask` acts as an Integrator. It refuses a file that breaks the Specification rules, using the workflow's own check, a file over Opal's 5,000 bytes, a minimum confidence that isn't a whole number from 51 to 100, and `--reviewer-can-overrule` or `--review-window` without `--reviewer`. It then uploads the file to Arweave through Turbo, tagged `Content-Type: application/json` and signed with the same private key. Turbo stores it for free: a Specification, at most 5,000 bytes, is within the per-file free limit Turbo publishes as `freeUploadLimitBytes` at `https://upload.ardrive.io/info`. It waits up to 10 minutes for one of the workflow's gateways to serve the file's exact bytes, then creates the Question, paying the Fee from the signer's USDC account, and prints the Question's address. Settings left out take Opal's defaults, and the Ask time defaults to now. A Reviewer's Review window defaults to a day.

```
bun run request-attempts <question>...
```

`request-attempts` requests an Attempt for each Question given, in one transaction.

```
bun run show-question <question>...
bun run veto <question>
bun run void-after-deadline <question>...
```

`show-question` prints each Question's state, Answer, who decided it and its Attempts. `veto` Vetoes a Question, signed by its Reviewer. `void-after-deadline` gives each Pending Question a Void Answer once its Deadline has passed. It sends one transaction, so if any Question given isn't past its Deadline, none is voided; pass the eligible ones on their own.

`devnet/checklist/` holds the Specifications of the end-to-end checklist (#44): settled Yes/No and multi-Outcome Questions, which should get the right Answer, and an unsettled one, which should get "no Answer".

### Running the Runner

Put `CRE_SOLANA_PRIVATE_KEY`, whose wallet pays for each report on devnet, `CRE_ETH_PRIVATE_KEY`, `PARALLEL_API_KEY` and `DEVNET_RPC_URL` in `workflow/.env`, run `cre login` or set `CRE_API_KEY`, then:

```
bun run runner
```

The runner subscribes to Opal's program logs. For each `AttemptRequested` event, it runs, from `workflow/`:

```
cre workflow simulate answer-question --target devnet-settings --broadcast \
  --non-interactive --trigger-index 0 --solana-tx-sig <signature> --solana-event-index <index> \
  --limits <limits file> --env /dev/null
```

`bun run runner` loads `workflow/.env` into the runner's environment, and the simulator inherits it. `--env /dev/null` stops the CLI from reading `workflow/.env` itself, because values from that file override the environment, and the tests set their own made-up `PARALLEL_API_KEY`.

The simulator reaches devnet at `DEVNET_RPC_URL`, through `project.yaml`, whatever `--rpc` names. Use a provider's URL there, such as Helius's `https://devnet.helius-rpc.com/?api-key=<key>`: devnet's public RPC rate-limits the runner's catch-up.

The simulator numbers events from 0 across the `Program data:` log lines of every program in the transaction, so a request that follows other events in its transaction has a higher index. The runner runs one workflow at a time, and handles each event once: it skips an event it has already handled, and a request that is no longer its Question's open request. When it starts, and when it reconnects after its subscription drops, it also catches up on Opal's successful transactions from the last 24 hours, reading new ones from the subscription meanwhile. A request older than that is answered once anyone requests again. `--target` and `--config` run the workflow with another target in `workflow.yaml` and `project.yaml`, and another config, as the runner's test does.
