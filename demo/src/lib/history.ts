import type { RouteKind } from '../shared/presets'

export const RECENT_QUESTIONS_STORAGE_KEY = 'opal_demo_recent_questions_v1'
const MAX_RECENT_QUESTIONS = 20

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

export const clearRecentQuestions = (): void => {
	if (typeof window !== 'undefined') {
		try {
			window.localStorage.removeItem(RECENT_QUESTIONS_STORAGE_KEY)
		} catch {
			// Ignore storage failures.
		}
	}
}
