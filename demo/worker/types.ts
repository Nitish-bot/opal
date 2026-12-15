export interface AssetsBinding {
	fetch(request: Request): Promise<Response>
}

export interface KvNamespaceBinding {
	get(key: string): Promise<string | null>
	put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>
}

export interface Env {
	ASSETS?: AssetsBinding
	RATE_LIMIT_KV?: KvNamespaceBinding
	DEVNET_RPC_URL: string
	DEMO_PAYER_PRIVATE_KEY: string
	TURNSTILE_SECRET_KEY?: string
	TURNSTILE_SITE_KEY?: string
	ARWEAVE_GATEWAYS: string
	MAX_QUESTIONS_PER_HOUR: string
	MAX_ATTEMPTS_PER_HOUR: string
	MAX_QUESTIONS_PER_DAY: string
}
