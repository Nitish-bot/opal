import type { RouteKind } from '../shared/presets'

export const RECENT_QUESTIONS_STORAGE_KEY = 'opal_demo_recent_questions_v1'
export const CREATOR_TOKENS_STORAGE_KEY = 'opal_demo_creator_tokens_v1'
const MAX_RECENT_QUESTIONS = 20
const MAX_CREATOR_TOKENS = 50

export type RecentQuestionEntry = {
	address: string
	title: string
	routeKind: RouteKind
	createdAt: number
}

const isValidEntry = (value: unknown): value is RecentQuestionEntry => {
	if (typeof value !== 'object' || value === null) return false
	const entry = value as Record<string, unknown>
	return (
		typeof entry.address === 'string' &&
		entry.address.length > 0 &&
		typeof entry.title === 'string' &&
		(entry.routeKind === 'IndependentPanel' ||
			entry.routeKind === 'ReviewedPanel' ||
			entry.routeKind === 'TrustedAttester') &&
		typeof entry.createdAt === 'number' &&
		Number.isFinite(entry.createdAt)
	)
}

export const loadRecentQuestions = (): Array<RecentQuestionEntry> => {
	if (typeof window === 'undefined') return []
	try {
		const raw = window.localStorage.getItem(RECENT_QUESTIONS_STORAGE_KEY)
		if (!raw) return []
		const parsed = JSON.parse(raw)
		if (!Array.isArray(parsed)) return []
		return parsed.filter(isValidEntry).slice(0, MAX_RECENT_QUESTIONS)
	} catch {
		return []
	}
}

export const saveRecentQuestion = (entry: RecentQuestionEntry): Array<RecentQuestionEntry> => {
	const existing = loadRecentQuestions().filter((item) => item.address !== entry.address)
	const updated = [entry, ...existing].slice(0, MAX_RECENT_QUESTIONS)
	if (typeof window !== 'undefined') {
		try {
			window.localStorage.setItem(RECENT_QUESTIONS_STORAGE_KEY, JSON.stringify(updated))
		} catch {
			// Ignore storage quota or private mode failures.
		}
	}
	return updated
}

const loadCreatorTokenMap = (): Record<string, string> => {
	if (typeof window === 'undefined') return {}
	try {
		const raw = window.localStorage.getItem(CREATOR_TOKENS_STORAGE_KEY)
		if (!raw) return {}
		const parsed = JSON.parse(raw)
		if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return {}
		const result: Record<string, string> = {}
		for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
			if (key.length > 0 && typeof value === 'string' && value.length > 0) {
				result[key] = value
			}
		}
		return result
	} catch {
		return {}
	}
}

export const saveCreatorToken = (address: string, token: string): void => {
	if (typeof window === 'undefined' || !address || !token) return
	const existing = loadCreatorTokenMap()
	delete existing[address]
	const entries = [...Object.entries(existing), [address, token]].slice(-MAX_CREATOR_TOKENS)
	try {
		window.localStorage.setItem(CREATOR_TOKENS_STORAGE_KEY, JSON.stringify(Object.fromEntries(entries)))
	} catch {
		// Ignore storage quota or private mode failures.
	}
}

export const loadCreatorToken = (address: string): string | null => {
	if (!address) return null
	return loadCreatorTokenMap()[address] ?? null
}

export const clearRecentQuestions = (): void => {
	if (typeof window !== 'undefined') {
		try {
			window.localStorage.removeItem(RECENT_QUESTIONS_STORAGE_KEY)
			window.localStorage.removeItem(CREATOR_TOKENS_STORAGE_KEY)
		} catch {
			// Ignore storage failures.
		}
	}
}
