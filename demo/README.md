# Opal Demo

The **Demo** at `demo.opalhq.xyz` lets visitors run live **Questions** across Opal's **Routes** on Solana devnet. A visitor picks a preset or custom **Specification**, selects the **Independent panel**, the **Reviewed panel** or the **Trusted attester**, and tracks the **Question** onchain through creation, **Attempt** requests, and **Review** or **Attest** **Steps**.

The Demo backend sponsors the devnet SOL transaction costs and each **Route**'s USDC **Fee** so visitors need no wallet or devnet funds. **Specifications** are stored on Arweave, each **Question** and its **Answer** live onchain on Solana devnet, and the CRE runner answers **Attempt** requests offchain.

## Local Development

From `demo/`:

```
npm install
```

Create `demo/.dev.vars` with the local Worker environment variables:

```
DEVNET_RPC_URL=https://devnet.helius-rpc.com/?api-key=<key>
DEMO_PAYER_PRIVATE_KEY=<solana-keypair-json-or-base58>
TURNSTILE_SECRET_KEY=<turnstile-secret-key>
```

Use Cloudflare's Turnstile test secret key (`1x0000000000000000000000000000000AA`) locally when testing without a live Turnstile widget.

Run the local Worker dev server, tests and production build from `demo/`:

```
npm run dev
npm test
npm run build
```

`npm test` runs the Effect v4 Worker tests and the fast in-process UI end-to-end suite across every **Route** and **Step** (**Question** creation, **Attempt** requests, **Panel** results, **Review** and **Attest**).

To run the manual live devnet check against `demo/.dev.vars`:

```
npm run test:devnet
```

Pass `--live-runner` to verify live devnet **Attempt** execution through the running CRE runner:

```
npm run test:devnet -- --live-runner
```

## Pre-Uploading Default Specifications

Default preset **Specifications** are uploaded to Arweave ahead of time so preset **Questions** start without waiting on a fresh upload and gateway propagation. From `demo/`, run:

```
bun run scripts/upload-presets.ts
```

## Deploying the Demo to Cloudflare Workers

Set the Worker secrets from `demo/`:

```
npx wrangler secret put DEVNET_RPC_URL
npx wrangler secret put DEMO_PAYER_PRIVATE_KEY
npx wrangler secret put TURNSTILE_SECRET_KEY
```

Bind `RATE_LIMIT_KV` in `wrangler.jsonc` when deploying with KV-backed rate limiting, or leave it unbound to run without KV rate limits.

Fund the sponsored `DEMO_PAYER_PRIVATE_KEY` wallet on Solana devnet with both devnet SOL (for transaction and account rent costs) and Circle devnet USDC (`4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU`, via `faucet.circle.com`) to pay each **Route**'s **Fee**. Do not use Opal's Admin wallet as the Demo payer: the Admin's USDC account is the treasury, and `create_question` refuses a payer whose USDC account is the treasury.

Deploy the Worker from `demo/`:

```
npm run build
npx wrangler deploy
```

## Deploying the CRE Runner on Oracle Cloud Always Free

Until the workflow runs on a Chainlink CRE DON, a long-running CRE runner container watches Solana devnet for `AttemptRequested` events and executes each **Attempt** offchain.

Provision an Always Free Ampere A1 ARM64 (`VM.Standard.A1.Flex`) compute instance in Oracle Cloud Infrastructure (for example, 2 OCPUs and 12 GB RAM on Ubuntu). Free-tier accounts often hit out-of-capacity errors on Ampere A1 shapes; upgrading the account to Pay-As-You-Go unlocks instant capacity while remaining at $0/month as long as usage stays within the Always Free bounds (up to 4 Ampere A1 OCPUs and 24 GB RAM total).

Install Docker on the VM, clone the repository with its `cre-cli` submodule, and build the multi-arch container image from the repository root:

```
git clone --recurse-submodules https://github.com/jewl-labs/opal.git
cd opal
docker build -f workflow/Dockerfile -t opal-cre-runner .
```

Create an env file outside the repository (for example `/etc/opal-runner.env` with `chmod 600`) containing the required runtime variables:

- `DEVNET_RPC_URL`: Solana devnet RPC URL (use a dedicated provider such as Helius, since the public devnet RPC rate-limits catch-up).
- `CRE_SOLANA_PRIVATE_KEY`: Funded Solana devnet wallet used to broadcast **Attempt** reports.
- `CRE_ETH_PRIVATE_KEY`: Ethereum private key required by the CRE CLI runtime.
- `PARALLEL_API_KEY`: API key for the `parallel-decisions` **Panel member**.
- `EXA_API_KEY`: API key for the `exa-decisions` **Panel member**.
- `CRE_API_KEY`: CRE API key for non-interactive CLI authentication.

Run the container with automatic restarts and port `8080` bound locally for health checks:

```
docker run -d \
  --name opal-cre-runner \
  --restart unless-stopped \
  --env-file /etc/opal-runner.env \
  -p 127.0.0.1:8080:8080 \
  opal-cre-runner
```

`workflow/Dockerfile` sets `HEALTH_PORT=8080` by default and runs `bun devnet/runner.ts` directly so the container neither recompiles `cre-cli` at startup nor looks for `workflow/.env`. Verify the runner is healthy:

```
curl -fsS http://127.0.0.1:8080/health
```

The endpoint returns `200 OK` JSON with `status`, `target`, `startedAt`, `uptimeSeconds`, `lastEventAt` and `lastRunError`.
