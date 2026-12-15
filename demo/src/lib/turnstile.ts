type TurnstileApi = {
	render: (
		container: HTMLElement | string,
		params: {
			sitekey: string
			execution?: 'render' | 'execute'
			appearance?: 'always' | 'execute' | 'interaction-only'
			callback?: (token: string) => void
			'error-callback'?: (errorCode?: string) => void
			'expired-callback'?: () => void
		},
	) => string
	execute: (widgetId?: string) => void
	reset: (widgetId?: string) => void
	remove: (widgetId?: string) => void
}

declare global {
	interface Window {
		turnstile?: TurnstileApi
	}
}

const TURNSTILE_SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'

let loadPromise: Promise<TurnstileApi> | null = null

const loadTurnstileScript = (): Promise<TurnstileApi> => {
	if (typeof window === 'undefined') {
		return Promise.reject(new Error('Turnstile requires a browser environment'))
	}
	if (window.turnstile) {
		return Promise.resolve(window.turnstile)
	}
	if (loadPromise) {
		return loadPromise
	}
	loadPromise = new Promise<TurnstileApi>((resolve, reject) => {
		const existing = document.querySelector<HTMLScriptElement>(`script[src="${TURNSTILE_SCRIPT_SRC}"]`)
		const onReady = () => {
			if (window.turnstile) {
				resolve(window.turnstile)
			} else {
				loadPromise = null
				reject(new Error('Turnstile loaded without global API'))
			}
		}
		if (existing) {
			existing.addEventListener('load', onReady, { once: true })
			existing.addEventListener(
				'error',
				() => {
					loadPromise = null
					reject(new Error('Failed to load Turnstile script'))
				},
				{ once: true },
			)
			return
		}
		const script = document.createElement('script')
		script.src = TURNSTILE_SCRIPT_SRC
		script.async = true
		script.defer = true
		script.onload = onReady
		script.onerror = () => {
			loadPromise = null
			reject(new Error('Failed to load Turnstile script'))
		}
		document.head.appendChild(script)
	})
	return loadPromise
}

export const getTurnstileToken = async (siteKey: string | null | undefined): Promise<string | undefined> => {
	const trimmed = siteKey?.trim()
	if (!trimmed) {
		return undefined
	}

	const api = await loadTurnstileScript()
	const container = document.createElement('div')
	container.style.position = 'fixed'
	container.style.bottom = '0'
	container.style.right = '0'
	container.style.zIndex = '9999'
	document.body.appendChild(container)

	return new Promise<string>((resolve, reject) => {
		let widgetId: string | undefined
		let settled = false

		const cleanup = () => {
			if (widgetId) {
				try {
					api.remove(widgetId)
				} catch {
					// Ignore removal error.
				}
			}
			container.remove()
		}

		const timeout = window.setTimeout(() => {
			if (settled) return
			settled = true
			cleanup()
			reject(new Error('Verification challenge timed out'))
		}, 30_000)

		widgetId = api.render(container, {
			sitekey: trimmed,
			execution: 'execute',
			appearance: 'interaction-only',
			callback: (token: string) => {
				if (settled) return
				settled = true
				window.clearTimeout(timeout)
				cleanup()
				resolve(token)
			},
			'error-callback': (code?: string) => {
				if (settled) return
				settled = true
				window.clearTimeout(timeout)
				cleanup()
				reject(new Error(`Verification challenge failed${code ? ` (${code})` : ''}`))
			},
			'expired-callback': () => {
				if (settled) return
				settled = true
				window.clearTimeout(timeout)
				cleanup()
				reject(new Error('Verification challenge expired'))
			},
		})

		api.execute(widgetId)
	})
}
