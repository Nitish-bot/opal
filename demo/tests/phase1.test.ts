import { createData, DataItem, HexSolanaSigner } from '@dha-team/arbundles'
import {
	address,
	generateKeyPair,
	getBase58Decoder,
	getBase64Decoder,
	type ReadonlyUint8Array,
} from '@solana/kit'
import { describe, expect, it } from 'vitest'
import {
	getAnswerPostedEventEncoder,
	getAttemptRequestedEventEncoder,
	getFinalizedEventEncoder,
	getOverruledEventEncoder,
	getReportAcceptedEventEncoder,
	getVetoedEventEncoder,
	MAX_SPECIFICATION_LENGTH,
	OPAL_PROGRAM_ADDRESS,
} from '../../workflow/answer-question/opal-client'
import { parseSpecification } from '../../workflow/answer-question/specification'
import {
	decodeArweaveTxId,
	decodeOpalEventsFromLogs,
	encodeArweaveTxId,
	formatConfidenceBps,
	formatUsdc,
} from '../src/shared/opal'
import {
	hashSpecificationBytes,
	PRESET_IDS,
	PRESETS,
	ROUTE_PRESETS,
	serializeSpecification,
} from '../src/shared/presets'
import manifest from '../src/shared/presets-manifest.json'
import { buildSignedSolanaDataItem } from '../worker/arweave'
import worker from '../worker/index'
import { checkCreateQuestionRateLimit, checkRequestAttemptRateLimit } from '../worker/rate-limit'
import type { Env } from '../worker/types'

const createTestEnv = (overrides: Partial<Env> = {}): Env => ({
	DEVNET_RPC_URL: 'https://api.devnet.solana.com',
	DEMO_PAYER_PRIVATE_KEY: '',
	ARWEAVE_GATEWAYS: 'https://arweave.net,https://ar-io.dev',
	MAX_QUESTIONS_PER_HOUR: '10',
	MAX_ATTEMPTS_PER_HOUR: '15',
	MAX_QUESTIONS_PER_DAY: '120',
	...overrides,
})

describe('ANS-104 Solana DataItem builder', () => {
	it('produces a DataItem byte-identical to HexSolanaSigner and accepted by DataItem.verify', async () => {
		const keypair = await generateKeyPair(true)
		const pkcs8 = new Uint8Array(await crypto.subtle.exportKey('pkcs8', keypair.privateKey))
		const spki = new Uint8Array(await crypto.subtle.exportKey('spki', keypair.publicKey))
		const keypairBytes = new Uint8Array(64)
		keypairBytes.set(pkcs8.slice(-32), 0)
		keypairBytes.set(spki.slice(-32), 32)

		const payload = serializeSpecification(PRESETS['world-cup-2026'].specification)
		const { raw, id } = await buildSignedSolanaDataItem(payload, keypairBytes, [
			{ name: 'Content-Type', value: 'application/json' },
		])

		const verified = await DataItem.verify(Buffer.from(raw))
		expect(verified).toBe(true)

		const turboSigner = new HexSolanaSigner(getBase58Decoder().decode(keypairBytes))
		const referenceItem = createData(payload, turboSigner, {
			tags: [{ name: 'Content-Type', value: 'application/json' }],
		})
		await referenceItem.sign(turboSigner)

		expect(id).toBe(referenceItem.id)
		expect(Buffer.from(raw).equals(referenceItem.getRaw())).toBe(true)
	})
})

describe('Presets and manifest', () => {
	it('validates all 6 presets and matches presets-manifest.json', () => {
		expect(PRESET_IDS).toHaveLength(6)
		for (const id of PRESET_IDS) {
			const bytes = serializeSpecification(PRESETS[id].specification)
			expect(bytes.length).toBeLessThanOrEqual(MAX_SPECIFICATION_LENGTH)
			const check = parseSpecification(bytes)
			expect(check.success).toBe(true)
			expect(manifest[id].id).toBe(id)
			expect(manifest[id].length).toBe(bytes.length)
			expect(manifest[id].sha256Hex).toBe(hashSpecificationBytes(bytes))
		}
		expect(ROUTE_PRESETS.IndependentPanel.defaultPresetId).toBe('world-cup-2026')
		expect(ROUTE_PRESETS.ReviewedPanel.defaultPresetId).toBe('paris-cdg-april-2026')
		expect(ROUTE_PRESETS.TrustedAttester.defaultPresetId).toBe('friday-demo-ship')
	})
})

describe('Shared Opal helpers', () => {
	it('round-trips 32-byte Arweave transaction IDs and formats USDC / confidence', () => {
		const raw = new Uint8Array(32)
		for (let i = 0; i < 32; i++) raw[i] = (i * 17 + 3) & 0xff
		const encoded = encodeArweaveTxId(raw)
		expect(encoded).toHaveLength(43)
		expect(decodeArweaveTxId(encoded)).toEqual(raw)
		expect(() => decodeArweaveTxId('invalid')).toThrow()

		expect(formatUsdc(0n)).toBe('0.00')
		expect(formatUsdc(250_000n)).toBe('0.25')
		expect(formatUsdc(1_000_000n)).toBe('1.00')
		expect(formatConfidenceBps(6700)).toBe('67%')
		expect(formatConfidenceBps(6750)).toBe('67.5%')
	})

	it('decodes Opal events only from Opal program invocation frames', () => {
		const toB64 = (bytes: ReadonlyUint8Array) => getBase64Decoder().decode(bytes)
		const qAddr = address('11111111111111111111111111111112')
		const foreignProgram = 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA'

		const logs = [
			`Program ${foreignProgram} invoke [1]`,
			`Program data: ${toB64(getAttemptRequestedEventEncoder().encode({ question: qAddr, requestNumber: 99 }))}`,
			`Program ${foreignProgram} success`,
			`Program ${OPAL_PROGRAM_ADDRESS} invoke [1]`,
			`Program data: ${toB64(getAttemptRequestedEventEncoder().encode({ question: qAddr, requestNumber: 1 }))}`,
			`Program data: ${toB64(getReportAcceptedEventEncoder().encode({ question: qAddr, report: { __kind: 'SpecificationRejected', requestNumber: 1 } }))}`,
			`Program data: ${toB64(getAnswerPostedEventEncoder().encode({ question: qAddr, answer: { __kind: 'Outcome', fields: [2] }, decidedBy: 0 }))}`,
			`Program data: ${toB64(getVetoedEventEncoder().encode({ question: qAddr }))}`,
			`Program data: ${toB64(getOverruledEventEncoder().encode({ question: qAddr, outcome: 1 }))}`,
			`Program data: ${toB64(getFinalizedEventEncoder().encode({ question: qAddr }))}`,
			`Program ${OPAL_PROGRAM_ADDRESS} success`,
		]

		const events = decodeOpalEventsFromLogs(logs)
		expect(events.map((e) => [e.kind, e.eventIndex])).toEqual([
			['AttemptRequested', 1],
			['ReportAccepted', 2],
			['AnswerPosted', 3],
			['Vetoed', 4],
			['Overruled', 5],
			['Finalized', 6],
		])
	})
})

describe('Worker API routes & rate limits', () => {
	it('blocks non-allowlisted JSON-RPC methods with 403 FORBIDDEN_RPC_METHOD', async () => {
		const env = createTestEnv()
		const req = new Request('https://demo.opalhq.xyz/api/rpc', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'requestAirdrop', params: [] }),
		})
		const res = await worker.fetch(req, env)
		expect(res.status).toBe(403)
		const body = (await res.json()) as { error: { code: string } }
		expect(body.error.code).toBe('FORBIDDEN_RPC_METHOD')
	})

	it('validates Arweave txId and create-question bodies', async () => {
		const env = createTestEnv()
		const gwRes = await worker.fetch(new Request('https://demo.opalhq.xyz/api/gateway-check/not-valid'), env)
		expect(gwRes.status).toBe(400)

		const createRes = await worker.fetch(
			new Request('https://demo.opalhq.xyz/api/sponsor/create-question', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ bad: true }),
			}),
			env,
		)
		expect(createRes.status).toBe(400)
	})

	it('enforces hourly per-IP rate limits with retryAfterSeconds', async () => {
		const env = createTestEnv({ MAX_QUESTIONS_PER_HOUR: '2', MAX_ATTEMPTS_PER_HOUR: '1' })
		const req1 = new Request('https://demo.opalhq.xyz/api/sponsor/create-question', {
			headers: { 'CF-Connecting-IP': '198.51.100.10' },
		})
		expect((await checkCreateQuestionRateLimit(req1, env)).allowed).toBe(true)
		expect((await checkCreateQuestionRateLimit(req1, env)).allowed).toBe(true)
		const blocked = await checkCreateQuestionRateLimit(req1, env)
		expect(blocked.allowed).toBe(false)
		if (!blocked.allowed) {
			expect(blocked.retryAfterSeconds).toBeGreaterThan(0)
		}

		const attemptReq = new Request('https://demo.opalhq.xyz/api/sponsor/request-attempt', {
			headers: { 'CF-Connecting-IP': '198.51.100.11' },
		})
		expect((await checkRequestAttemptRateLimit(attemptReq, env)).allowed).toBe(true)
		expect((await checkRequestAttemptRateLimit(attemptReq, env)).allowed).toBe(false)
	})
})
