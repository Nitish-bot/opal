import { isAddress } from '@solana/kit'
import { describe, expect, it } from 'vitest'
import { MAX_SPECIFICATION_LENGTH, Route } from '../../workflow/answer-question/opal-client'
import { type ApiErrorResponse, findRouteSettingsPda } from '../src/shared/opal'
import manifest from '../src/shared/presets-manifest.json'
import worker from '../worker/index'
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

const postJson = (path: string, body: unknown, env: Env, ip: string) =>
	worker.fetch(
		new Request(`https://demo.opalhq.xyz${path}`, {
			method: 'POST',
			headers: {
				'content-type': 'application/json',
				'CF-Connecting-IP': ip,
			},
			body: JSON.stringify(body),
		}),
		env,
	)

const validCreateQuestionBody = {
	specification: {
		arweaveTxId: 'a'.repeat(43),
		length: manifest['world-cup-2026'].length,
		sha256Hex: manifest['world-cup-2026'].sha256Hex,
	},
	outcomeCount: 5,
	route: {
		kind: 'IndependentPanel' as const,
		panel: null,
	},
}

describe('Route Settings PDAs', () => {
	it('derives distinct valid Solana PDAs for IndependentPanel, ReviewedPanel, and TrustedAttester', async () => {
		const pdas = await Promise.all([
			findRouteSettingsPda(Route.IndependentPanel),
			findRouteSettingsPda(Route.ReviewedPanel),
			findRouteSettingsPda(Route.TrustedAttester),
		])

		for (const pda of pdas) {
			expect(isAddress(pda)).toBe(true)
		}
		expect(new Set(pdas).size).toBe(3)
	})
})

describe('Specification validation on /api/upload-spec', () => {
	it.each([
		{
			label: 'missing title',
			specification: {
				version: 1,
				outcomes: [{ name: 'Yes' }, { name: 'No' }],
				rules: 'Resolves Yes or No.',
			},
		},
		{
			label: 'only 1 Outcome',
			specification: {
				version: 1,
				title: 'Single outcome Question?',
				outcomes: [{ name: 'Yes' }],
				rules: 'Resolves Yes.',
			},
		},
		{
			label: 'duplicate Outcomes',
			specification: {
				version: 1,
				title: 'Duplicate outcome Question?',
				outcomes: [{ name: 'Yes' }, { name: 'yes' }],
				rules: 'Resolves Yes.',
			},
		},
		{
			label: 'over 3,200 bytes',
			specification: {
				version: 1,
				title: 'Oversized Specification?',
				outcomes: [{ name: 'Yes' }, { name: 'No' }],
				rules: 'x'.repeat(MAX_SPECIFICATION_LENGTH),
			},
		},
	])('rejects invalid Specification ($label) with 400 SPECIFICATION_INVALID', async ({ specification }) => {
		const res = await postJson('/api/upload-spec', { specification }, createTestEnv(), '203.0.113.10')
		expect(res.status).toBe(400)
		const body = (await res.json()) as ApiErrorResponse
		expect(body.error.code).toBe('SPECIFICATION_INVALID')
	})
})

describe('Sponsor endpoints rate limiting and availability', () => {
	it('returns 429 RATE_LIMITED with Retry-After once per-IP hourly limit is exhausted', async () => {
		const env = createTestEnv({ MAX_QUESTIONS_PER_HOUR: '2' })
		const ip = '203.0.113.42'

		for (let i = 0; i < 2; i++) {
			const res = await postJson('/api/sponsor/create-question', validCreateQuestionBody, env, ip)
			expect(res.status).toBe(503)
		}

		const limited = await postJson('/api/sponsor/create-question', validCreateQuestionBody, env, ip)
		expect(limited.status).toBe(429)
		const body = (await limited.json()) as ApiErrorResponse
		expect(body.error.code).toBe('RATE_LIMITED')
		expect(body.error.retryAfterSeconds).toBeGreaterThan(0)
		expect(limited.headers.get('Retry-After')).toBe(String(body.error.retryAfterSeconds))
	})

	it('returns 503 SPONSOR_UNAVAILABLE for create-question and request-attempt when DEMO_PAYER_PRIVATE_KEY is unset', async () => {
		const env = createTestEnv({ DEMO_PAYER_PRIVATE_KEY: '' })

		const createRes = await postJson('/api/sponsor/create-question', validCreateQuestionBody, env, '203.0.113.50')
		expect(createRes.status).toBe(503)
		const createBody = (await createRes.json()) as ApiErrorResponse
		expect(createBody.error.code).toBe('SPONSOR_UNAVAILABLE')

		const attemptRes = await postJson(
			'/api/sponsor/request-attempt',
			{ question: '11111111111111111111111111111112' },
			env,
			'203.0.113.51',
		)
		expect(attemptRes.status).toBe(503)
		const attemptBody = (await attemptRes.json()) as ApiErrorResponse
		expect(attemptBody.error.code).toBe('SPONSOR_UNAVAILABLE')
	})
})
