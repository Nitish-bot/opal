// The Specification check. The workflow runs it in CRE's QuickJS runtime, and
// the devnet tooling runs it in Bun before uploading a Specification, so it
// imports nothing from CRE at runtime. The bindings' import is type-only, which
// Bun and the workflow's bundler erase.
import { sha256 } from '@noble/hashes/sha2.js'
import { z } from 'zod'
import { ensureError } from './errors'
import type { Question } from './generated/Opal'

const MIN_OUTCOMES = 2
const MAX_OUTCOMES = 32
const MAX_OUTCOME_NAME_LENGTH = 100

// Parallel builds its web search from the start of the question, which opens
// with the Title, so a short Title keeps the search on the Question's subject.
const MAX_TITLE_LENGTH = 200

const BYTE_ORDER_MARK = '﻿'

// Zero-width spaces and joiners, the BOM, soft hyphens, bidi controls and the
// like, which render as nothing.
const DEFAULT_IGNORABLE = /\p{Default_Ignorable_Code_Point}/gu

// A title or name as traders see it: without characters that render as
// nothing, in NFKC form, which merges lookalike forms such as `é` and `e`
// with a combining accent, or `Ａ` and `A`, and without surrounding whitespace.
// Invisible characters go first, so marks they separated compose.
const visibleText = (text: string) => text.replace(DEFAULT_IGNORABLE, '').normalize('NFKC').trim()

// Upper- then lower-casing folds `ß` and `SS` together, as lower-casing alone
// doesn't.
const comparableName = (name: string) => visibleText(name).toUpperCase().toLowerCase()

const nonEmptyText = z.string().refine((text) => visibleText(text) !== '', 'Must not be empty')

// Counts Unicode code points, as most languages count characters. A string's
// `length` counts UTF-16 code units.
const isAtMost = (maxLength: number) => (text: string) => [...visibleText(text)].length <= maxLength

const shortText = (maxLength: number) =>
	nonEmptyText.refine(isAtMost(maxLength), `Must be at most ${maxLength} characters`)

// Digits, punctuation, spaces, emoji and combining marks are used with every
// script.
const ANY_SCRIPT = /[\p{Script=Common}\p{Script=Inherited}]/u

// The writing systems each of Unicode's recommended scripts (UAX #31, table 5)
// belongs to. As in UTS #39's mixed-script test, Han is written with kana in
// Japanese, with Hangul in Korean and with Bopomofo in Chinese.
const WRITING_SYSTEMS: Array<[RegExp, Array<string>]> = (
	[
		['Han', ['Japanese', 'Korean', 'Chinese']],
		['Hiragana', ['Japanese']],
		['Katakana', ['Japanese']],
		['Hangul', ['Korean']],
		['Bopomofo', ['Chinese']],
		...[
			'Arabic',
			'Armenian',
			'Bengali',
			'Cyrillic',
			'Devanagari',
			'Ethiopic',
			'Georgian',
			'Greek',
			'Gujarati',
			'Gurmukhi',
			'Hebrew',
			'Kannada',
			'Khmer',
			'Lao',
			'Latin',
			'Malayalam',
			'Myanmar',
			'Oriya',
			'Sinhala',
			'Tamil',
			'Telugu',
			'Thaana',
			'Thai',
			'Tibetan',
		].map((script): [string, Array<string>] => [script, [script]]),
	] satisfies Array<[string, Array<string>]>
).map(([script, systems]) => [new RegExp(`\\p{Script=${script}}`, 'u'), systems])

// Letters of any other script count as one other writing system.
const writingSystemsOf = (character: string) =>
	WRITING_SYSTEMS.find(([pattern]) => pattern.test(character))?.[1] ?? ['other']

// Whether the name's letters share a writing system, so a Cyrillic `А` can't
// pass for a Latin `A` inside a Latin name.
const isInOneScript = (name: string) => {
	let shared: Array<string> | undefined
	for (const character of visibleText(name)) {
		if (!ANY_SCRIPT.test(character)) {
			const systems = writingSystemsOf(character)
			shared = shared?.filter((system) => systems.includes(system)) ?? systems
		}
	}
	return shared === undefined || shared.length > 0
}

const outcomeSchema = z
	.object({
		name: shortText(MAX_OUTCOME_NAME_LENGTH).refine(isInOneScript, 'Must be written in one script'),
		description: z.string().optional(),
	})
	.strict()

const hasUniqueNames = (outcomes: Array<{ name: string }>) =>
	new Set(outcomes.map(({ name }) => comparableName(name))).size === outcomes.length

// The Specification rules, as the README's "Integrating with Opal" section
// describes them. `strict` refuses any field they don't list.
const specificationSchema = z
	.object({
		version: z.literal(1),
		title: shortText(MAX_TITLE_LENGTH),
		outcomes: z
			.array(outcomeSchema)
			.min(MIN_OUTCOMES)
			.max(MAX_OUTCOMES)
			.refine(hasUniqueNames, 'Outcome names must be unique, ignoring case, invisible characters and lookalike forms'),
		rules: z.string(),
	})
	.strict()

export type Specification = z.infer<typeof specificationSchema>

/**
 * A Specification, or why a file isn't one: the check it fails, then the
 * details, as in `SHA-256 check: ...`.
 */
export type SpecificationCheck = { success: true; specification: Specification } | { success: false; error: string }

const fail = (check: string, details: string): SpecificationCheck => ({
	success: false,
	error: `${check} check: ${details}`,
})

const describeIssues = ({ issues }: z.ZodError) =>
	issues.map(({ path, message }) => `${path.join('.') || 'the file'}: ${message}`).join('; ')

const isEqual = (bytes: Uint8Array, expected: ArrayLike<number>) =>
	bytes.length === expected.length && bytes.every((byte, index) => byte === expected[index])

/** Parses a Specification file and checks it against the Specification rules. */
export const parseSpecification = (file: Uint8Array): SpecificationCheck => {
	let text: string
	try {
		// Fatal, so bytes that aren't UTF-8 fail rather than becoming U+FFFD, and
		// ignoring no BOM, so it stays in the text to be refused.
		text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(file)
	} catch (thrownObject) {
		return fail('UTF-8', ensureError(thrownObject).message)
	}
	if (text.startsWith(BYTE_ORDER_MARK)) {
		return fail('UTF-8', 'the file starts with a byte order mark')
	}
	let json: unknown
	try {
		json = JSON.parse(text)
	} catch (thrownObject) {
		return fail('JSON', ensureError(thrownObject).message)
	}
	const result = specificationSchema.safeParse(json)
	if (!result.success) {
		return fail('rules', describeIssues(result.error))
	}
	return { success: true, specification: result.data }
}

/**
 * Why a file isn't the one a Question records, by byte length or SHA-256, as
 * in `SHA-256 check: ...`. Undefined if it is.
 */
export const findFileMismatch = (
	file: Uint8Array,
	{ length, sha256: recordedSha256 }: Question['specification'],
): string | undefined => {
	if (file.length !== length) {
		return `byte length check: the file is ${file.length} bytes, but the Question records ${length}`
	}
	if (!isEqual(sha256(file), recordedSha256)) {
		return "SHA-256 check: the file's hash isn't the one the Question records"
	}
	return undefined
}

/**
 * Checks a Specification file whose bytes are the ones its Question records,
 * as `findFileMismatch` checks, against the Specification rules and the
 * Question's Outcome count.
 */
export const checkSpecification = (file: Uint8Array, question: Pick<Question, 'outcomeCount'>): SpecificationCheck => {
	const check = parseSpecification(file)
	if (check.success && check.specification.outcomes.length !== question.outcomeCount) {
		return fail(
			'Outcome count',
			`the file lists ${check.specification.outcomes.length} Outcomes, but the Question records ${question.outcomeCount}`,
		)
	}
	return check
}
