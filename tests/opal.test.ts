import { describe, it, expect, beforeAll } from 'bun:test';
import {
  Connection,
  Keypair,
  PublicKey,
  SYSVAR_CLOCK_PUBKEY,
  SystemProgram,
} from '@solana/web3.js';
import * as anchor from '@anchor-lang/core';
import { Program, AnchorProvider, BN } from '@anchor-lang/core';
import type { IdlTypes } from '@anchor-lang/core';
import {
  createMint,
  getOrCreateAssociatedTokenAccount,
  getAccount,
  mintTo,
} from '@solana/spl-token';

import idl from '../target/idl/opal.json';
import type { Opal } from '../target/types/opal';

const TOKEN_PROGRAM_ID = new PublicKey('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA');
const BPF_UPGRADEABLE_LOADER_ID = new PublicKey('BPFLoaderUpgradeab1e11111111111111111111111');

// The program's ProgramData account, which records its upgrade authority.
function programDataAddress(programId: PublicKey): PublicKey {
  return PublicKey.findProgramAddressSync([programId.toBuffer()], BPF_UPGRADEABLE_LOADER_ID)[0];
}

// Seeds, states and outcomes are `#[constant]`s in constants.rs, read back from the IDL.
function idlConstant(name: string): string {
  const found = idl.constants.find((c) => c.name === name);
  if (!found) throw new Error(`constant ${name} is missing from the IDL`);
  return found.value;
}
const seed = (name: string) => Buffer.from(JSON.parse(idlConstant(name)) as number[]);
const code = (name: string) => Number(idlConstant(name));

const SEEDS = {
  PROTOCOL_CONFIG: seed('PROTOCOL_CONFIG_SEED'),
  ASSERTION: seed('ASSERTION_SEED'),
  BOND_VAULT: seed('BOND_VAULT_SEED'),
  LLM_DISPUTE: seed('LLM_DISPUTE_SEED'),
  VOTE_DISPUTE: seed('VOTE_DISPUTE_SEED'),
  LLM_ROUND: seed('LLM_ROUND_SEED'),
};

const STATE = {
  ASSERTED: code('ASSERTION_STATE_ASSERTED'),
  PENDING_LLM: code('ASSERTION_STATE_PENDING_LLM'),
  ASSERTED_LLM: code('ASSERTION_STATE_ASSERTED_LLM'),
  PENDING_VOTE: code('ASSERTION_STATE_PENDING_VOTE'),
  RESOLVED: code('ASSERTION_STATE_RESOLVED'),
  RESOLVER_UNAVAILABLE: code('ASSERTION_STATE_RESOLVER_UNAVAILABLE'),
};

const OUTCOME = {
  TRUE: code('OUTCOME_TRUE'),
  FALSE: code('OUTCOME_FALSE'),
  NO_CONSENSUS: code('OUTCOME_NO_CONSENSUS'),
  UNRESOLVABLE: code('OUTCOME_UNRESOLVABLE'),
  NONE: code('OUTCOME_NONE'),
};

// Windows are long on purpose: tests cross them with `advanceSeconds`, never by waiting.
const LIVENESS_SECONDS = 3600;
const CHALLENGE_SECONDS = 1800;
const RESOLVER_DEADLINE_SECONDS = 900;
const PARTICIPANT_BOND = 500;

type ConfigArgs = IdlTypes<Opal>['initializeProtocolConfigArgs'];

const CONFIG_DEFAULTS: Omit<ConfigArgs, 'resolver'> = {
  participantBondUsdc: new BN(PARTICIPANT_BOND),
  losingBondTreasuryBps: 2000,
  livenessWindowSeconds: new BN(LIVENESS_SECONDS),
  llmChallengeWindowSeconds: new BN(CHALLENGE_SECONDS),
  resolverDeadlineSeconds: new BN(RESOLVER_DEADLINE_SECONDS),
};

async function fund(connection: Connection, pk: PublicKey, lamports: number) {
  const sig = await connection.requestAirdrop(pk, lamports);
  await connection.confirmTransaction(sig, 'confirmed');
}

async function balanceOf(connection: Connection, ata: PublicKey) {
  const acc = await getAccount(connection, ata, 'confirmed');
  return Number(acc.amount);
}

// The on-chain Clock is in seconds; the sysvar stores `unix_timestamp` at byte offset 32.
async function chainTime(connection: Connection): Promise<number> {
  const info = await connection.getAccountInfo(SYSVAR_CLOCK_PUBKEY, 'confirmed');
  if (!info) throw new Error('clock sysvar not found');
  return Number(info.data.readBigInt64LE(32));
}

// Warps the surfpool clock forward so the on-chain time is at least `seconds` later.
// `surfnet_timeTravel` takes MILLISECONDS and only moves forward; it rejects a target
// the clock has already passed, so re-read and retry if the clock raced ahead of us.
async function advanceSeconds(connection: Connection, seconds: number) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const before = await chainTime(connection);
    const res = await fetch(connection.rpcEndpoint, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'surfnet_timeTravel',
        params: [{ absoluteTimestamp: (before + seconds) * 1000 }],
      }),
    });
    const body = (await res.json()) as { error?: { data?: string; message: string } };
    if (body.error) {
      if (String(body.error.data).includes('past timestamp')) continue;
      throw new Error(`surfnet_timeTravel failed: ${JSON.stringify(body.error)}`);
    }
    const after = await chainTime(connection);
    if (after < before + seconds) {
      throw new Error(`clock only reached ${after}, wanted ${before + seconds}`);
    }
    return;
  }
  throw new Error('surfnet_timeTravel kept targeting the past');
}

// Asserts the call is rejected with the named program error: an Opal error such as
// `DeadlineNotReached`, or an Anchor error such as `ConstraintSeeds`.
async function expectProgramError(call: Promise<unknown>, name: string) {
  let failure: unknown;
  try {
    await call;
  } catch (e) {
    failure = e;
  }
  if (failure === undefined) throw new Error(`expected ${name}, but the call succeeded`);

  if (failure instanceof anchor.AnchorError) {
    expect(failure.error.errorCode.code).toBe(name);
    return;
  }
  // Not an Anchor error (e.g. a System Program failure): match the name in the logs.
  const logs = (failure as { logs?: string[] }).logs ?? [];
  expect([String(failure), ...logs].join('\n')).toContain(name);
}

// A Resolution Spec ID is a raw 32-byte Arweave ID; any non-zero bytes pass the program.
function randomSpecId(): number[] {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)));
}

// Reads back the Anchor events a confirmed transaction emitted.
async function eventsOf(program: Program<Opal>, signature: string) {
  const tx = await program.provider.connection.getTransaction(signature, {
    commitment: 'confirmed',
    maxSupportedTransactionVersion: 0,
  });
  const parser = new anchor.EventParser(program.programId, program.coder);
  return [...parser.parseLogs(tx?.meta?.logMessages ?? [])];
}

function derivePDAs(asserter: PublicKey, nonce: BN, programId: PublicKey) {
  const [assertion] = PublicKey.findProgramAddressSync(
    [SEEDS.ASSERTION, asserter.toBuffer(), nonce.toArrayLike(Buffer, 'le', 8)],
    programId
  );
  const [bondVault] = PublicKey.findProgramAddressSync(
    [SEEDS.BOND_VAULT, assertion.toBuffer()],
    programId
  );
  const [llmDispute] = PublicKey.findProgramAddressSync(
    [SEEDS.LLM_DISPUTE, assertion.toBuffer()],
    programId
  );
  const [llmRound] = PublicKey.findProgramAddressSync(
    [SEEDS.LLM_ROUND, assertion.toBuffer()],
    programId
  );
  const [voteDispute] = PublicKey.findProgramAddressSync(
    [SEEDS.VOTE_DISPUTE, assertion.toBuffer()],
    programId
  );
  return { assertion, bondVault, llmDispute, llmRound, voteDispute };
}

type TokenEnv = {
  mint: PublicKey;
  mintAuthority: Keypair;
  treasury: Keypair;
  asserter: Keypair;
  asserterAta: PublicKey;
  llmDisputer: Keypair;
  llmDisputerAta: PublicKey;
  voteDisputer: Keypair;
  voteDisputerAta: PublicKey;
};

async function buildTokenEnv(connection: Connection): Promise<TokenEnv> {
  const mintAuthority = Keypair.generate();
  const treasury = Keypair.generate();
  const asserter = Keypair.generate();
  const llmDisputer = Keypair.generate();
  const voteDisputer = Keypair.generate();

  for (const kp of [mintAuthority, treasury, asserter, llmDisputer, voteDisputer]) {
    await fund(connection, kp.publicKey, 10_000_000_000);
  }

  const mint = await createMint(connection, mintAuthority, mintAuthority.publicKey, null, 6);

  const atas = await Promise.all([
    getOrCreateAssociatedTokenAccount(connection, mintAuthority, mint, treasury.publicKey),
    getOrCreateAssociatedTokenAccount(connection, mintAuthority, mint, asserter.publicKey),
    getOrCreateAssociatedTokenAccount(connection, mintAuthority, mint, llmDisputer.publicKey),
    getOrCreateAssociatedTokenAccount(connection, mintAuthority, mint, voteDisputer.publicKey),
  ]);

  for (const acc of atas) {
    await mintTo(connection, mintAuthority, mint, acc.address, mintAuthority, 1_000_000_000_000);
  }

  return {
    mint,
    mintAuthority,
    treasury,
    asserter,
    asserterAta: atas[1].address,
    llmDisputer,
    llmDisputerAta: atas[2].address,
    voteDisputer,
    voteDisputerAta: atas[3].address,
  };
}

type ProtocolEnv = {
  configPda: PublicKey;
  authority: Keypair;
  resolver: Keypair;
  treasuryAta: PublicKey;
};

// `args` override CONFIG_DEFAULTS; the resolver is always explicit.
async function initializeConfig(
  program: Program<Opal>,
  token: TokenEnv,
  authority: Keypair,
  args: Pick<ConfigArgs, 'resolver'> & Partial<ConfigArgs>,
  programData = programDataAddress(program.programId)
) {
  const [configPda] = PublicKey.findProgramAddressSync([SEEDS.PROTOCOL_CONFIG], program.programId);

  const treasuryAta = (
    await getOrCreateAssociatedTokenAccount(
      program.provider.connection,
      token.mintAuthority,
      token.mint,
      token.treasury.publicKey
    )
  ).address;

  await program.methods
    .initializeProtocolConfig({ ...CONFIG_DEFAULTS, ...args })
    .accounts({
      authority: authority.publicKey,
      protocolConfig: configPda,
      usdcMint: token.mint,
      treasuryUsdc: treasuryAta,
      program: program.programId,
      programData,
      systemProgram: SystemProgram.programId,
    })
    .signers([authority])
    .rpc({ commitment: 'confirmed' });

  return { configPda, treasuryAta };
}

class Assertion {
  constructor(
    public nonce: BN,
    public pdas: ReturnType<typeof derivePDAs>
  ) {}
}

type FinalizeAccounts = {
  llmDispute: PublicKey;
  asserterUsdc: PublicKey;
  llmDisputerUsdc: PublicKey;
  treasuryUsdc: PublicKey;
};

type Balances = { asserter: number; llmDisputer: number; treasury: number; vault: number };

class TestContext {
  constructor(
    public program: Program<Opal>,
    public provider: AnchorProvider,
    public connection: Connection,
    public token: TokenEnv,
    public proto: ProtocolEnv
  ) {}

  newAssertion(asserter = this.token.asserter.publicKey): Assertion {
    const nonce = new BN(crypto.getRandomValues(new Uint8Array(8)));
    return new Assertion(nonce, derivePDAs(asserter, nonce, this.program.programId));
  }

  async balances(a: Assertion): Promise<Balances> {
    return {
      asserter: await balanceOf(this.connection, this.token.asserterAta),
      llmDisputer: await balanceOf(this.connection, this.token.llmDisputerAta),
      treasury: await balanceOf(this.connection, this.proto.treasuryAta),
      vault: await balanceOf(this.connection, a.pdas.bondVault),
    };
  }

  async createAssertion(a: Assertion, statement: string, resolutionSpecId = randomSpecId()) {
    return this.program.methods
      .createAssertion({
        nonce: a.nonce,
        statement,
        resolutionSpecId,
      })
      .accounts({
        payer: this.token.asserter.publicKey,
        asserter: this.token.asserter.publicKey,
        protocolConfig: this.proto.configPda,
        usdcMint: this.token.mint,
        assertion: a.pdas.assertion,
        bondVault: a.pdas.bondVault,
        asserterUsdc: this.token.asserterAta,
        tokenProgram: TOKEN_PROGRAM_ID,
        systemProgram: SystemProgram.programId,
      })
      .signers([this.token.asserter])
      .rpc({ commitment: 'confirmed' });
  }

  async disputeAssertion(
    a: Assertion,
    disputer = this.token.llmDisputer,
    disputerUsdc = this.token.llmDisputerAta
  ) {
    return this.program.methods
      .disputeAssertion()
      .accounts({
        disputer: disputer.publicKey,
        protocolConfig: this.proto.configPda,
        usdcMint: this.token.mint,
        assertion: a.pdas.assertion,
        llmDispute: a.pdas.llmDispute,
        llmResolutionRound: a.pdas.llmRound,
        bondVault: a.pdas.bondVault,
        disputerUsdc,
        tokenProgram: TOKEN_PROGRAM_ID,
        systemProgram: SystemProgram.programId,
      })
      .signers([disputer])
      .rpc({ commitment: 'confirmed' });
  }

  async submitLlmResolution(a: Assertion, outcomeCode: number, resolver = this.proto.resolver) {
    return this.program.methods
      .submitLlmResolution({ outcomeCode })
      .accounts({
        resolver: resolver.publicKey,
        protocolConfig: this.proto.configPda,
        assertion: a.pdas.assertion,
        llmResolutionRound: a.pdas.llmRound,
      })
      .signers([resolver])
      .rpc({ commitment: 'confirmed' });
  }

  // `overrides` replaces any of the default accounts, e.g. to pass a wrong recipient.
  async finalizeLlmResolution(a: Assertion, overrides: Partial<FinalizeAccounts> = {}) {
    return this.program.methods
      .finalizeLlmResolution()
      .accounts({
        finalizer: this.provider.wallet.publicKey,
        protocolConfig: this.proto.configPda,
        usdcMint: this.token.mint,
        assertion: a.pdas.assertion,
        llmDispute: a.pdas.llmDispute,
        llmResolutionRound: a.pdas.llmRound,
        bondVault: a.pdas.bondVault,
        asserterUsdc: this.token.asserterAta,
        llmDisputerUsdc: this.token.llmDisputerAta,
        treasuryUsdc: this.proto.treasuryAta,
        tokenProgram: TOKEN_PROGRAM_ID,
        ...overrides,
      })
      .rpc({ commitment: 'confirmed' });
  }

  async challengeLlmResolution(a: Assertion) {
    return this.program.methods
      .challengeLlmResolution()
      .accounts({
        disputer: this.token.voteDisputer.publicKey,
        protocolConfig: this.proto.configPda,
        usdcMint: this.token.mint,
        assertion: a.pdas.assertion,
        llmResolutionRound: a.pdas.llmRound,
        voteDispute: a.pdas.voteDispute,
        bondVault: a.pdas.bondVault,
        disputerUsdc: this.token.voteDisputerAta,
        tokenProgram: TOKEN_PROGRAM_ID,
        systemProgram: SystemProgram.programId,
      })
      .signers([this.token.voteDisputer])
      .rpc({ commitment: 'confirmed' });
  }

  async updateResolver(newResolver: PublicKey, authority = this.proto.authority) {
    return this.program.methods
      .updateResolver({ newResolver })
      .accounts({ authority: authority.publicKey, protocolConfig: this.proto.configPda })
      .signers([authority])
      .rpc({ commitment: 'confirmed' });
  }

  async proposeAuthority(newAuthority: PublicKey, authority = this.proto.authority) {
    return this.program.methods
      .proposeAuthority({ newAuthority })
      .accounts({ authority: authority.publicKey, protocolConfig: this.proto.configPda })
      .signers([authority])
      .rpc({ commitment: 'confirmed' });
  }

  async acceptAuthority(newAuthority: Keypair) {
    return this.program.methods
      .acceptAuthority()
      .accounts({ newAuthority: newAuthority.publicKey, protocolConfig: this.proto.configPda })
      .signers([newAuthority])
      .rpc({ commitment: 'confirmed' });
  }

  // The treasury account is read-only here: a resolver timeout pays the treasury nothing.
  async finalizeResolverUnavailable(
    a: Assertion,
    overrides: Partial<
      Pick<FinalizeAccounts, 'asserterUsdc' | 'llmDisputerUsdc' | 'treasuryUsdc'>
    > = {}
  ) {
    return this.program.methods
      .finalizeResolverUnavailable()
      .accounts({
        finalizer: this.provider.wallet.publicKey,
        protocolConfig: this.proto.configPda,
        usdcMint: this.token.mint,
        assertion: a.pdas.assertion,
        llmDispute: a.pdas.llmDispute,
        llmResolutionRound: a.pdas.llmRound,
        bondVault: a.pdas.bondVault,
        asserterUsdc: this.token.asserterAta,
        llmDisputerUsdc: this.token.llmDisputerAta,
        treasuryUsdc: this.proto.treasuryAta,
        tokenProgram: TOKEN_PROGRAM_ID,
        ...overrides,
      })
      .rpc({ commitment: 'confirmed' });
  }

  async finalizeUndisputed(a: Assertion, overrides: Partial<FinalizeAccounts> = {}) {
    return this.program.methods
      .finalizeUndisputed()
      .accounts({
        finalizer: this.provider.wallet.publicKey,
        protocolConfig: this.proto.configPda,
        usdcMint: this.token.mint,
        assertion: a.pdas.assertion,
        bondVault: a.pdas.bondVault,
        asserterUsdc: this.token.asserterAta,
        treasuryUsdc: this.proto.treasuryAta,
        tokenProgram: TOKEN_PROGRAM_ID,
        ...overrides,
      })
      .rpc({ commitment: 'confirmed' });
  }

  fetchAssertion(a: Assertion) {
    return this.program.account.assertionAccount.fetch(a.pdas.assertion);
  }
  fetchLlmDispute(a: Assertion) {
    return this.program.account.llmDisputeAccount.fetch(a.pdas.llmDispute);
  }
  fetchLlmRound(a: Assertion) {
    return this.program.account.llmResolutionRound.fetch(a.pdas.llmRound);
  }

  // Creates, disputes and resolves via the LLM, then crosses the challenge window.
  async readyForLlmFinalize(a: Assertion, outcome: number) {
    await this.createAssertion(a, `LLM settlement, outcome ${outcome}`);
    await this.disputeAssertion(a);
    await this.submitLlmResolution(a, outcome);
    await advanceSeconds(this.connection, CHALLENGE_SECONDS + 1);
  }

  // Asserts a finalize call fails with `name` and moves no funds, including into the
  // vote disputer's account that the tests below pass as a wrong recipient.
  async expectRejectedWithoutTransfers(a: Assertion, call: () => Promise<unknown>, name: string) {
    const snapshot = async () => ({
      ...(await this.balances(a)),
      wrongRecipient: await balanceOf(this.connection, this.token.voteDisputerAta),
    });
    const before = await snapshot();
    await expectProgramError(call(), name);
    expect(await snapshot()).toEqual(before);
  }

  // Readies the assertion for LLM finalization, then finalizes after the challenge window.
  // Returns the balances just before and just after the final settlement.
  async settleViaLlm(a: Assertion, outcome: number) {
    await this.readyForLlmFinalize(a, outcome);

    const before = await this.balances(a);
    await this.finalizeLlmResolution(a);
    const after = await this.balances(a);
    return { before, after };
  }
}

// Every unit in the vault before settlement leaves it: recipients and treasury gain the bonds.
function expectConserved(before: Balances, after: Balances, bonds: number) {
  expect(before.vault).toBe(bonds);
  expect(after.vault).toBe(0);
  const gained =
    after.asserter -
    before.asserter +
    (after.llmDisputer - before.llmDisputer) +
    (after.treasury - before.treasury);
  expect(gained).toBe(bonds);
}

describe('opal', () => {
  let provider: AnchorProvider;
  let connection: Connection;
  let program: Program<Opal>;
  let token: TokenEnv;
  let proto: ProtocolEnv;
  let ctx: TestContext;

  beforeAll(async () => {
    provider = AnchorProvider.env();
    anchor.setProvider(provider);
    connection = provider.connection;
    program = anchor.workspace.Opal as Program<Opal>;
    token = await buildTokenEnv(connection);
  });

  // The config rejection tests run before the config exists, so the only way they can
  // reject is by failing validation (not because the PDA is already initialized).
  it('rejects initialization by a wallet that is not the upgrade authority', async () => {
    const authority = Keypair.generate();
    await fund(connection, authority.publicKey, 10_000_000_000);

    await expectProgramError(
      initializeConfig(program, token, authority, { resolver: Keypair.generate().publicKey }),
      'Unauthorized'
    );
  });

  it("rejects initialization with an account that is not the program's ProgramData", async () => {
    // The program account itself: owned by the upgradeable loader, but not ProgramData.
    await expectProgramError(
      initializeConfig(
        program,
        token,
        provider.wallet.payer,
        { resolver: Keypair.generate().publicKey },
        program.programId
      ),
      'AccountNotProgramData'
    );
  });

  // The remaining rejections sign with the upgrade authority, so they pass the gate and
  // reach argument validation.
  it('rejects a zero participant bond', async () => {
    await expectProgramError(
      initializeConfig(program, token, provider.wallet.payer, {
        resolver: Keypair.generate().publicKey,
        participantBondUsdc: new BN(0),
      }),
      'InvalidParticipantBond'
    );
  });

  it('rejects protocol config with default resolver', async () => {
    await expectProgramError(
      initializeConfig(program, token, provider.wallet.payer, { resolver: PublicKey.default }),
      'ConfigInvariantViolation'
    );
  });

  it('rejects protocol config with a non-positive window', async () => {
    await expectProgramError(
      initializeConfig(program, token, provider.wallet.payer, {
        resolver: Keypair.generate().publicKey,
        llmChallengeWindowSeconds: new BN(0),
      }),
      'InvalidWindowConfiguration'
    );
  });

  it('rejects protocol config with a non-positive resolver deadline', async () => {
    await expectProgramError(
      initializeConfig(program, token, provider.wallet.payer, {
        resolver: Keypair.generate().publicKey,
        resolverDeadlineSeconds: new BN(0),
      }),
      'InvalidWindowConfiguration'
    );
  });

  it('initializes protocol', async () => {
    const authority = provider.wallet.payer;
    const resolver = Keypair.generate();
    const { configPda, treasuryAta } = await initializeConfig(program, token, authority, {
      resolver: resolver.publicKey,
    });
    proto = { configPda, authority, resolver, treasuryAta };
    ctx = new TestContext(program, provider, connection, token, proto);

    const config = await program.account.protocolConfig.fetch(configPda);
    expect(config.resolver.toBase58()).toBe(resolver.publicKey.toBase58());
    expect(config.losingBondTreasuryBps).toBe(2000);
    expect(config.livenessWindowSeconds.toNumber()).toBe(LIVENESS_SECONDS);
    expect(config.llmChallengeWindowSeconds.toNumber()).toBe(CHALLENGE_SECONDS);
  });

  it('undisputed path: creates, waits, finalizes with correct payouts', async () => {
    const a = ctx.newAssertion();

    await ctx.createAssertion(a, 'Bitcoin > $100k by 2026');

    const acc = await ctx.fetchAssertion(a);
    expect(acc.state).toBe(STATE.ASSERTED);
    expect(acc.disputeCount).toBe(0);
    expect(acc.outcome).toBe(OUTCOME.NONE);

    await advanceSeconds(connection, LIVENESS_SECONDS + 1);

    const before = await ctx.balances(a);
    await ctx.finalizeUndisputed(a);
    const after = await ctx.balances(a);

    const resolved = await ctx.fetchAssertion(a);
    expect(resolved.state).toBe(STATE.RESOLVED);
    expect(resolved.outcome).toBe(OUTCOME.TRUE);
    expect(resolved.finalizedAt.toNumber()).toBeGreaterThan(0);

    // Undisputed: the whole bond comes back and the treasury takes nothing.
    expect(after.asserter - before.asserter).toBe(500);
    expect(after.treasury - before.treasury).toBe(0);
    expectConserved(before, after, PARTICIPANT_BOND);
  });

  it('llm resolution path: disputes, resolves via llm, pays winner', async () => {
    const a = ctx.newAssertion();

    await ctx.createAssertion(a, 'ETH flips BTC');
    await ctx.disputeAssertion(a);

    let acc = await ctx.fetchAssertion(a);
    expect(acc.state).toBe(STATE.PENDING_LLM);
    expect(acc.disputeCount).toBe(1);

    await ctx.submitLlmResolution(a, OUTCOME.FALSE);

    acc = await ctx.fetchAssertion(a);
    expect(acc.state).toBe(STATE.ASSERTED_LLM);

    const round = await ctx.fetchLlmRound(a);
    expect(round.outcome).toBe(OUTCOME.FALSE);
    expect(round.challengeDeadline.toNumber()).toBeGreaterThan(0);

    await advanceSeconds(connection, CHALLENGE_SECONDS + 1);

    const before = await ctx.balances(a);
    await ctx.finalizeLlmResolution(a);
    const after = await ctx.balances(a);

    const resolved = await ctx.fetchAssertion(a);
    expect(resolved.state).toBe(STATE.RESOLVED);
    expect(resolved.outcome).toBe(OUTCOME.FALSE);

    const dispute = await ctx.fetchLlmDispute(a);
    expect(dispute.settlementResolution).toBe(OUTCOME.FALSE);

    // Both bonds are 500; the treasury keeps 20% of the losing bond, 100.
    // The disputer was right: they get their 500 back plus the asserter's 500 minus 100.
    expect(after.llmDisputer - before.llmDisputer).toBe(500 + 400);
    expect(after.asserter - before.asserter).toBe(0);
    expect(after.treasury - before.treasury).toBe(100);
    expectConserved(before, after, 2 * PARTICIPANT_BOND);
  });

  it('llm resolution path: a True verdict pays the asserter', async () => {
    const a = ctx.newAssertion();
    const { before, after } = await ctx.settleViaLlm(a, OUTCOME.TRUE);

    const resolved = await ctx.fetchAssertion(a);
    expect(resolved.state).toBe(STATE.RESOLVED);
    expect(resolved.outcome).toBe(OUTCOME.TRUE);

    // The asserter keeps 500 and wins the disputer's 500 minus the treasury's 100.
    expect(after.asserter - before.asserter).toBe(500 + 400);
    expect(after.llmDisputer - before.llmDisputer).toBe(0);
    expect(after.treasury - before.treasury).toBe(100);
    expectConserved(before, after, 2 * PARTICIPANT_BOND);
  });

  it('llm resolution path: an Unresolvable verdict pays the disputer', async () => {
    const a = ctx.newAssertion();
    const { before, after } = await ctx.settleViaLlm(a, OUTCOME.UNRESOLVABLE);

    const resolved = await ctx.fetchAssertion(a);
    expect(resolved.state).toBe(STATE.RESOLVED);
    expect(resolved.outcome).toBe(OUTCOME.UNRESOLVABLE);

    const dispute = await ctx.fetchLlmDispute(a);
    expect(dispute.settlementResolution).toBe(OUTCOME.UNRESOLVABLE);

    // Same payout as False: the disputer gets 500 + (500 - 100), the treasury 100.
    expect(after.llmDisputer - before.llmDisputer).toBe(900);
    expect(after.asserter - before.asserter).toBe(0);
    expect(after.treasury - before.treasury).toBe(100);
    expectConserved(before, after, 2 * PARTICIPANT_BOND);
  });

  it('full escalation path: challenge moves the assertion to PendingVote', async () => {
    const a = ctx.newAssertion();

    await ctx.createAssertion(a, 'Solana TPS > 10000');
    await ctx.disputeAssertion(a);
    await ctx.submitLlmResolution(a, OUTCOME.TRUE);
    await ctx.challengeLlmResolution(a);

    const acc = await ctx.fetchAssertion(a);
    expect(acc.state).toBe(STATE.PENDING_VOTE);
    expect(acc.disputeCount).toBe(2);
    expect(acc.voteDispute.toBase58()).toBe(a.pdas.voteDispute.toBase58());

    // Asserter, LLM disputer and vote disputer each post one Participant Bond.
    expect(await balanceOf(connection, a.pdas.bondVault)).toBe(3 * PARTICIPANT_BOND);
  });

  it('creates an assertion for an asserter with no SOL, rent paid by another wallet', async () => {
    const asserter = Keypair.generate();
    const payer = Keypair.generate();
    await fund(connection, payer.publicKey, 10_000_000_000);
    const asserterUsdc = (
      await getOrCreateAssociatedTokenAccount(
        connection,
        token.mintAuthority,
        token.mint,
        asserter.publicKey
      )
    ).address;
    await mintTo(
      connection,
      token.mintAuthority,
      token.mint,
      asserterUsdc,
      token.mintAuthority,
      PARTICIPANT_BOND
    );

    const a = ctx.newAssertion(asserter.publicKey);
    const payerBefore = await connection.getBalance(payer.publicKey, 'confirmed');

    await program.methods
      .createAssertion({
        nonce: a.nonce,
        statement: 'Asserted by a wallet with no SOL',
        resolutionSpecId: randomSpecId(),
      })
      .accounts({
        payer: payer.publicKey,
        asserter: asserter.publicKey,
        protocolConfig: proto.configPda,
        usdcMint: token.mint,
        assertion: a.pdas.assertion,
        bondVault: a.pdas.bondVault,
        asserterUsdc,
        tokenProgram: TOKEN_PROGRAM_ID,
        systemProgram: SystemProgram.programId,
      })
      .signers([payer, asserter])
      .rpc({ commitment: 'confirmed' });

    const acc = await ctx.fetchAssertion(a);
    expect(acc.asserter.toBase58()).toBe(asserter.publicKey.toBase58());
    expect(await balanceOf(connection, a.pdas.bondVault)).toBe(PARTICIPANT_BOND);
    expect(await connection.getBalance(asserter.publicKey, 'confirmed')).toBe(0);

    // The provider wallet pays the transaction fee, so the payer's loss is exactly the rent.
    const rent = await Promise.all(
      [a.pdas.assertion, a.pdas.bondVault].map((pk) => connection.getBalance(pk, 'confirmed'))
    );
    const payerAfter = await connection.getBalance(payer.publicKey, 'confirmed');
    expect(payerBefore - payerAfter).toBe(rent[0] + rent[1]);
  });

  it('error: premature finalizeUndisputed', async () => {
    const a = ctx.newAssertion();
    await ctx.createAssertion(a, 'Test');

    await expectProgramError(ctx.finalizeUndisputed(a), 'DeadlineNotReached');
  });

  it('error: creating an assertion twice with the same asserter and nonce', async () => {
    const a = ctx.newAssertion();
    await ctx.createAssertion(a, 'First');

    // The assertion PDA is derived from (asserter, nonce), so it exists already.
    await expectProgramError(ctx.createAssertion(a, 'Second'), 'already in use');
  });

  it('error: an all-zero resolution spec ID', async () => {
    const a = ctx.newAssertion();
    await expectProgramError(
      ctx.createAssertion(a, 'No spec', new Array(32).fill(0)),
      'InvalidResolutionSpec'
    );
  });

  it('error: an empty statement', async () => {
    const a = ctx.newAssertion();
    await expectProgramError(ctx.createAssertion(a, ''), 'StatementEmpty');
  });

  it('error: a statement with a non-ASCII character', async () => {
    const a = ctx.newAssertion();
    await expectProgramError(
      ctx.createAssertion(a, 'Café opens on Monday'),
      'InvalidStatementCharacter'
    );
  });

  it('error: disputing after liveness deadline', async () => {
    const a = ctx.newAssertion();
    await ctx.createAssertion(a, 'Late dispute');
    await advanceSeconds(connection, LIVENESS_SECONDS + 1);

    await expectProgramError(ctx.disputeAssertion(a), 'DeadlinePassed');
  });

  it('error: submitLlmResolution before any dispute exists', async () => {
    const a = ctx.newAssertion();
    await ctx.createAssertion(a, 'No dispute');

    // The llm round PDA only exists once the assertion is disputed; until then it is an
    // empty System Program account.
    await expectProgramError(
      ctx.submitLlmResolution(a, OUTCOME.TRUE),
      'AccountOwnedByWrongProgram'
    );
  });

  it('error: submitLlmResolution from a non-resolver signer', async () => {
    const a = ctx.newAssertion();
    await ctx.createAssertion(a, 'Wrong signer');
    await ctx.disputeAssertion(a);

    await expectProgramError(
      ctx.submitLlmResolution(a, OUTCOME.TRUE, proto.authority),
      'Unauthorized'
    );
  });

  it('error: submitLlmResolution with an outcome the resolver cannot post', async () => {
    const a = ctx.newAssertion();
    await ctx.createAssertion(a, 'Too early');
    await ctx.disputeAssertion(a);

    // 2 is reserved for the vote-only outcome; 4 and 255 are not outcomes at all.
    for (const outcome of [OUTCOME.NO_CONSENSUS, 4, OUTCOME.NONE]) {
      await expectProgramError(ctx.submitLlmResolution(a, outcome), 'InvalidOutcomeCode');
    }
  });

  it('error: submitLlmResolution twice on the same round', async () => {
    const a = ctx.newAssertion();
    await ctx.createAssertion(a, 'Double submit');
    await ctx.disputeAssertion(a);
    await ctx.submitLlmResolution(a, OUTCOME.TRUE);

    await expectProgramError(ctx.submitLlmResolution(a, OUTCOME.FALSE), 'InvalidState');
  });

  it('accepts an Unresolvable verdict from the resolver', async () => {
    const a = ctx.newAssertion();
    await ctx.createAssertion(a, 'Undecidable claim');
    await ctx.disputeAssertion(a);
    await ctx.submitLlmResolution(a, OUTCOME.UNRESOLVABLE);

    const round = await ctx.fetchLlmRound(a);
    expect(round.outcome).toBe(OUTCOME.UNRESOLVABLE);

    const acc = await ctx.fetchAssertion(a);
    expect(acc.state).toBe(STATE.ASSERTED_LLM);
  });

  it('error: finalizeLlmResolution before the challenge deadline', async () => {
    const a = ctx.newAssertion();
    await ctx.createAssertion(a, 'Too soon');
    await ctx.disputeAssertion(a);
    await ctx.submitLlmResolution(a, OUTCOME.TRUE);

    await expectProgramError(ctx.finalizeLlmResolution(a), 'DeadlineNotReached');
  });

  it('error: challengeLlmResolution after challenge deadline', async () => {
    const a = ctx.newAssertion();
    await ctx.createAssertion(a, 'Missed challenge');
    await ctx.disputeAssertion(a);
    await ctx.submitLlmResolution(a, OUTCOME.TRUE);
    await advanceSeconds(connection, CHALLENGE_SECONDS + 1);

    await expectProgramError(ctx.challengeLlmResolution(a), 'DeadlinePassed');
  });

  it('error: disputing an already-disputed assertion', async () => {
    const a = ctx.newAssertion();
    await ctx.createAssertion(a, 'Double dispute');
    await ctx.disputeAssertion(a);

    // The dispute PDAs exist already, so `init` fails before the handler's state check runs.
    await expectProgramError(ctx.disputeAssertion(a), 'already in use');
  });

  it('error: mismatched llmDispute account', async () => {
    const a1 = ctx.newAssertion();
    const a2 = ctx.newAssertion();

    await ctx.createAssertion(a1, 'A1');
    await ctx.disputeAssertion(a1);
    await ctx.createAssertion(a2, 'A2');
    await ctx.disputeAssertion(a2);

    // finalizeLlmResolution for a1 with the llmDispute PDA that belongs to a2.
    await expectProgramError(
      ctx.finalizeLlmResolution(a1, { llmDispute: a2.pdas.llmDispute }),
      'ConstraintSeeds'
    );
  });

  // settle checks every payout recipient before moving funds. Each test swaps one slot for
  // another wallet's valid token account of the same mint (the vote disputer's).
  it('error: finalizeUndisputed with a wrong asserter token account', async () => {
    const a = ctx.newAssertion();
    await ctx.createAssertion(a, 'Wrong asserter recipient');
    await advanceSeconds(connection, LIVENESS_SECONDS + 1);

    await ctx.expectRejectedWithoutTransfers(
      a,
      () => ctx.finalizeUndisputed(a, { asserterUsdc: token.voteDisputerAta }),
      'InvalidAsserterTokenAccount'
    );
  });

  it('error: finalizeUndisputed with a wrong treasury token account', async () => {
    const a = ctx.newAssertion();
    await ctx.createAssertion(a, 'Wrong treasury recipient');
    await advanceSeconds(connection, LIVENESS_SECONDS + 1);

    await ctx.expectRejectedWithoutTransfers(
      a,
      () => ctx.finalizeUndisputed(a, { treasuryUsdc: token.voteDisputerAta }),
      'InvalidTreasuryAccount'
    );
  });

  it('error: finalizeLlmResolution with a wrong asserter token account', async () => {
    const a = ctx.newAssertion();
    await ctx.readyForLlmFinalize(a, OUTCOME.TRUE);

    await ctx.expectRejectedWithoutTransfers(
      a,
      () => ctx.finalizeLlmResolution(a, { asserterUsdc: token.voteDisputerAta }),
      'InvalidAsserterTokenAccount'
    );
  });

  it('error: finalizeLlmResolution with a wrong disputer token account', async () => {
    const a = ctx.newAssertion();
    await ctx.readyForLlmFinalize(a, OUTCOME.FALSE);

    await ctx.expectRejectedWithoutTransfers(
      a,
      () => ctx.finalizeLlmResolution(a, { llmDisputerUsdc: token.voteDisputerAta }),
      'InvalidDisputerTokenAccount'
    );
  });

  it('error: finalizeLlmResolution with a wrong treasury token account', async () => {
    const a = ctx.newAssertion();
    await ctx.readyForLlmFinalize(a, OUTCOME.FALSE);

    await ctx.expectRejectedWithoutTransfers(
      a,
      () => ctx.finalizeLlmResolution(a, { treasuryUsdc: token.voteDisputerAta }),
      'InvalidTreasuryAccount'
    );
  });

  // One wallet may hold several roles. Here the asserter also disputes, from the same token
  // account, so finalize passes that account as both the asserter and the disputer recipient.
  for (const [verdict, outcome] of [
    ['True', OUTCOME.TRUE],
    ['False', OUTCOME.FALSE],
  ] as const) {
    it(`one wallet asserts and disputes, then finalizes a ${verdict} verdict`, async () => {
      const a = ctx.newAssertion();
      const wallet = token.asserterAta;
      const walletBefore = await balanceOf(connection, wallet);
      const treasuryBefore = await balanceOf(connection, proto.treasuryAta);

      await ctx.createAssertion(a, `Self-disputed, ${verdict}`);
      await ctx.disputeAssertion(a, token.asserter, wallet);
      await ctx.submitLlmResolution(a, outcome);
      await advanceSeconds(connection, CHALLENGE_SECONDS + 1);
      await ctx.finalizeLlmResolution(a, { llmDisputerUsdc: wallet });

      // The wallet posted both bonds and lost exactly the treasury's 20% of the losing one.
      const treasuryShare = 100;
      expect(walletBefore - (await balanceOf(connection, wallet))).toBe(treasuryShare);
      expect((await balanceOf(connection, proto.treasuryAta)) - treasuryBefore).toBe(treasuryShare);
      expect(await balanceOf(connection, a.pdas.bondVault)).toBe(0);
    });
  }

  it('the treasury owner asserts, then finalizes undisputed', async () => {
    const a = ctx.newAssertion(token.treasury.publicKey);
    const treasuryBefore = await balanceOf(connection, proto.treasuryAta);

    await program.methods
      .createAssertion({
        nonce: a.nonce,
        statement: 'Asserted by the treasury owner',
        resolutionSpecId: randomSpecId(),
      })
      .accounts({
        payer: token.treasury.publicKey,
        asserter: token.treasury.publicKey,
        protocolConfig: proto.configPda,
        usdcMint: token.mint,
        assertion: a.pdas.assertion,
        bondVault: a.pdas.bondVault,
        asserterUsdc: proto.treasuryAta,
        tokenProgram: TOKEN_PROGRAM_ID,
        systemProgram: SystemProgram.programId,
      })
      .signers([token.treasury])
      .rpc({ commitment: 'confirmed' });
    await advanceSeconds(connection, LIVENESS_SECONDS + 1);

    // The treasury token account is both the asserter and the treasury recipient.
    await ctx.finalizeUndisputed(a, { asserterUsdc: proto.treasuryAta });

    expect(await balanceOf(connection, proto.treasuryAta)).toBe(treasuryBefore);
    expect(await balanceOf(connection, a.pdas.bondVault)).toBe(0);
  });

  it('resolver timeout: refunds both bonds in full after the resolver deadline', async () => {
    const a = ctx.newAssertion();
    const asserterBefore = await balanceOf(connection, token.asserterAta);
    const disputerBefore = await balanceOf(connection, token.llmDisputerAta);
    const treasuryBefore = await balanceOf(connection, proto.treasuryAta);

    await ctx.createAssertion(a, 'The resolver never answers');
    await ctx.disputeAssertion(a);
    await advanceSeconds(connection, RESOLVER_DEADLINE_SECONDS + 1);
    await ctx.finalizeResolverUnavailable(a);

    expect(await balanceOf(connection, token.asserterAta)).toBe(asserterBefore);
    expect(await balanceOf(connection, token.llmDisputerAta)).toBe(disputerBefore);
    expect(await balanceOf(connection, proto.treasuryAta)).toBe(treasuryBefore);
    expect(await balanceOf(connection, a.pdas.bondVault)).toBe(0);

    const acc = await ctx.fetchAssertion(a);
    expect(acc.state).toBe(STATE.RESOLVER_UNAVAILABLE);
    expect(acc.outcome).toBe(OUTCOME.NONE);
    expect(acc.finalizedAt.toNumber()).toBeGreaterThan(0);
  });

  it('error: finalizeResolverUnavailable before the resolver deadline', async () => {
    const a = ctx.newAssertion();
    await ctx.createAssertion(a, 'Resolver still has time');
    await ctx.disputeAssertion(a);

    await expectProgramError(ctx.finalizeResolverUnavailable(a), 'DeadlineNotReached');
  });

  it('error: submitLlmResolution after the resolver deadline', async () => {
    const a = ctx.newAssertion();
    await ctx.createAssertion(a, 'Resolver answers late');
    await ctx.disputeAssertion(a);
    await advanceSeconds(connection, RESOLVER_DEADLINE_SECONDS + 1);

    await expectProgramError(ctx.submitLlmResolution(a, OUTCOME.TRUE), 'DeadlinePassed');
  });

  it('error: finalizeResolverUnavailable once the resolver has posted a verdict', async () => {
    const a = ctx.newAssertion();
    await ctx.createAssertion(a, 'Resolver answered in time');
    await ctx.disputeAssertion(a);
    await ctx.submitLlmResolution(a, OUTCOME.TRUE);
    await advanceSeconds(connection, RESOLVER_DEADLINE_SECONDS + 1);

    await expectProgramError(ctx.finalizeResolverUnavailable(a), 'InvalidState');
  });

  it('error: finalizeResolverUnavailable twice', async () => {
    const a = ctx.newAssertion();
    await ctx.createAssertion(a, 'Timed out twice');
    await ctx.disputeAssertion(a);
    await advanceSeconds(connection, RESOLVER_DEADLINE_SECONDS + 1);
    await ctx.finalizeResolverUnavailable(a);

    await expectProgramError(ctx.finalizeResolverUnavailable(a), 'InvalidState');
  });

  it('error: finalizeResolverUnavailable with a wrong asserter token account', async () => {
    const a = ctx.newAssertion();
    await ctx.createAssertion(a, 'Timeout, wrong asserter recipient');
    await ctx.disputeAssertion(a);
    await advanceSeconds(connection, RESOLVER_DEADLINE_SECONDS + 1);

    await ctx.expectRejectedWithoutTransfers(
      a,
      () => ctx.finalizeResolverUnavailable(a, { asserterUsdc: token.voteDisputerAta }),
      'InvalidAsserterTokenAccount'
    );
  });

  it('error: finalizeResolverUnavailable with a wrong disputer token account', async () => {
    const a = ctx.newAssertion();
    await ctx.createAssertion(a, 'Timeout, wrong disputer recipient');
    await ctx.disputeAssertion(a);
    await advanceSeconds(connection, RESOLVER_DEADLINE_SECONDS + 1);

    await ctx.expectRejectedWithoutTransfers(
      a,
      () => ctx.finalizeResolverUnavailable(a, { llmDisputerUsdc: token.voteDisputerAta }),
      'InvalidDisputerTokenAccount'
    );
  });

  it('error: finalizeResolverUnavailable with a wrong treasury token account', async () => {
    const a = ctx.newAssertion();
    await ctx.createAssertion(a, 'Timeout, wrong treasury account');
    await ctx.disputeAssertion(a);
    await advanceSeconds(connection, RESOLVER_DEADLINE_SECONDS + 1);

    await ctx.expectRejectedWithoutTransfers(
      a,
      () => ctx.finalizeResolverUnavailable(a, { treasuryUsdc: token.voteDisputerAta }),
      'InvalidTreasuryAccount'
    );
  });

  it('one wallet asserts and disputes, then gets both bonds back on a resolver timeout', async () => {
    const a = ctx.newAssertion();
    const wallet = token.asserterAta;
    const walletBefore = await balanceOf(connection, wallet);

    await ctx.createAssertion(a, 'Self-disputed, resolver silent');
    await ctx.disputeAssertion(a, token.asserter, wallet);
    await advanceSeconds(connection, RESOLVER_DEADLINE_SECONDS + 1);
    await ctx.finalizeResolverUnavailable(a, { llmDisputerUsdc: wallet });

    expect(await balanceOf(connection, wallet)).toBe(walletBefore);
    expect(await balanceOf(connection, a.pdas.bondVault)).toBe(0);
  });

  it('the treasury owner asserts, then gets its bond back on a resolver timeout', async () => {
    const a = ctx.newAssertion(token.treasury.publicKey);
    const treasuryBefore = await balanceOf(connection, proto.treasuryAta);
    const disputerBefore = await balanceOf(connection, token.llmDisputerAta);

    await program.methods
      .createAssertion({
        nonce: a.nonce,
        statement: 'Asserted by the treasury owner, resolver silent',
        resolutionSpecId: randomSpecId(),
      })
      .accounts({
        payer: token.treasury.publicKey,
        asserter: token.treasury.publicKey,
        protocolConfig: proto.configPda,
        usdcMint: token.mint,
        assertion: a.pdas.assertion,
        bondVault: a.pdas.bondVault,
        asserterUsdc: proto.treasuryAta,
        tokenProgram: TOKEN_PROGRAM_ID,
        systemProgram: SystemProgram.programId,
      })
      .signers([token.treasury])
      .rpc({ commitment: 'confirmed' });
    await ctx.disputeAssertion(a);
    await advanceSeconds(connection, RESOLVER_DEADLINE_SECONDS + 1);

    // The treasury token account is the writable asserter recipient and the read-only treasury.
    await ctx.finalizeResolverUnavailable(a, { asserterUsdc: proto.treasuryAta });

    expect(await balanceOf(connection, proto.treasuryAta)).toBe(treasuryBefore);
    expect(await balanceOf(connection, token.llmDisputerAta)).toBe(disputerBefore);
    expect(await balanceOf(connection, a.pdas.bondVault)).toBe(0);
  });

  // Resolver rotation changes the singleton config, so these run after every test that
  // relies on the original resolver. `proto.resolver` always tracks the live key.
  it('error: updateResolver from a wallet that is not the config authority', async () => {
    await expectProgramError(
      ctx.updateResolver(Keypair.generate().publicKey, Keypair.generate()),
      'Unauthorized'
    );
  });

  it('error: updateResolver to the default key or the current key', async () => {
    await expectProgramError(ctx.updateResolver(PublicKey.default), 'ConfigInvariantViolation');
    await expectProgramError(
      ctx.updateResolver(proto.resolver.publicKey),
      'ConfigInvariantViolation'
    );
  });

  it('updateResolver rotates the key: the old one is rejected, the new one posts', async () => {
    const a = ctx.newAssertion();
    await ctx.createAssertion(a, 'Resolved after a key rotation');
    await ctx.disputeAssertion(a);

    const oldResolver = proto.resolver;
    const newResolver = Keypair.generate();
    const signature = await ctx.updateResolver(newResolver.publicKey);
    proto.resolver = newResolver;

    const events = await eventsOf(program, signature);
    expect(events.map((e) => e.name)).toEqual(['resolverUpdated']);
    expect(events[0].data.oldResolver.toBase58()).toBe(oldResolver.publicKey.toBase58());
    expect(events[0].data.newResolver.toBase58()).toBe(newResolver.publicKey.toBase58());

    await expectProgramError(ctx.submitLlmResolution(a, OUTCOME.TRUE, oldResolver), 'Unauthorized');
    await ctx.submitLlmResolution(a, OUTCOME.TRUE);
    expect((await ctx.fetchAssertion(a)).state).toBe(STATE.ASSERTED_LLM);
  });

  // The authority transfer changes the singleton's authority, so these tests run last.
  // `proto.authority` always tracks the live authority.
  it('error: acceptAuthority with nothing pending', async () => {
    await expectProgramError(ctx.acceptAuthority(Keypair.generate()), 'Unauthorized');
  });

  it('error: proposeAuthority from a wallet that is not the config authority', async () => {
    await expectProgramError(
      ctx.proposeAuthority(Keypair.generate().publicKey, Keypair.generate()),
      'Unauthorized'
    );
  });

  it('error: acceptAuthority from a signer other than the pending authority', async () => {
    await ctx.proposeAuthority(Keypair.generate().publicKey);
    await expectProgramError(ctx.acceptAuthority(Keypair.generate()), 'Unauthorized');
  });

  it('proposing the default key clears a pending proposal', async () => {
    const proposed = Keypair.generate();
    await ctx.proposeAuthority(proposed.publicKey);
    await ctx.proposeAuthority(PublicKey.default);

    await expectProgramError(ctx.acceptAuthority(proposed), 'Unauthorized');
  });

  it('authority transfer: propose, accept, and only the new authority can act', async () => {
    const oldAuthority = proto.authority;
    const newAuthority = Keypair.generate();

    const proposed = await eventsOf(program, await ctx.proposeAuthority(newAuthority.publicKey));
    expect(proposed.map((e) => e.name)).toEqual(['authorityProposed']);
    expect(proposed[0].data.authority.toBase58()).toBe(oldAuthority.publicKey.toBase58());
    expect(proposed[0].data.pendingAuthority.toBase58()).toBe(newAuthority.publicKey.toBase58());

    const transferred = await eventsOf(program, await ctx.acceptAuthority(newAuthority));
    proto.authority = newAuthority;
    expect(transferred.map((e) => e.name)).toEqual(['authorityTransferred']);
    expect(transferred[0].data.oldAuthority.toBase58()).toBe(oldAuthority.publicKey.toBase58());
    expect(transferred[0].data.newAuthority.toBase58()).toBe(newAuthority.publicKey.toBase58());

    const config = await program.account.protocolConfig.fetch(proto.configPda);
    expect(config.authority.toBase58()).toBe(newAuthority.publicKey.toBase58());
    expect(config.pendingAuthority.toBase58()).toBe(PublicKey.default.toBase58());

    const resolver = Keypair.generate();
    await expectProgramError(ctx.updateResolver(resolver.publicKey, oldAuthority), 'Unauthorized');
    await ctx.updateResolver(resolver.publicKey);
    proto.resolver = resolver;
  });
});
