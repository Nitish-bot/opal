// The Specification check. The workflow runs it in CRE's QuickJS runtime, and
// the devnet tooling runs it in Bun before uploading a Specification, so it
// imports nothing from CRE at runtime. The bindings' import is type-only, which
// Bun and the workflow's bundler erase, and Opal's constants come from the
// Kit client's constants module, which imports only types.
import { sha256 } from '@noble/hashes/sha2.js'
import { z } from 'zod'
import { ensureError } from './errors'
import type { Question } from './generated/Opal'
import { MAX_OUTCOME_COUNT, MIN_OUTCOME_COUNT } from './opal-client/constants'

const MAX_OUTCOME_NAME_LENGTH = 100

// Parallel builds its web search from the start of the question, which opens
// with the Title, so a short Title keeps the search on the Question's subject.
const MAX_TITLE_LENGTH = 200

const BYTE_ORDER_MARK = '\uFEFF'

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

// Counts the Unicode code points of the text as traders see it, as most
// languages count characters. A string's `length` counts UTF-16 code units.
const isAtMost = (maxLength: number) => (text: string) => [...visibleText(text)].length <= maxLength

const shortText = (maxLength: number) =>
	nonEmptyText.refine(isAtMost(maxLength), `Must be at most ${maxLength} characters`)

// Characters used with every script, such as digits, spaces, emoji and
// combining marks. Punctuation used with only some scripts, such as the CJK
// comma, has those scripts as its Script_Extensions instead.
const SCRIPT_NEUTRAL = /[\p{Script_Extensions=Common}\p{Script_Extensions=Inherited}]/u

// The writing systems each of Unicode's recommended scripts (UAX #31, table 5)
// belongs to. As in UTS #39's mixed-script test, Han is written with kana in
// Japanese, with Hangul in Korean and with Bopomofo in Chinese.
const WRITING_SYSTEMS: Array<{ pattern: RegExp; systems: Array<string> }> = [
	{ pattern: /\p{Script_Extensions=Han}/u, systems: ['Japanese', 'Korean', 'Chinese'] },
	{ pattern: /\p{Script_Extensions=Hiragana}/u, systems: ['Japanese'] },
	{ pattern: /\p{Script_Extensions=Katakana}/u, systems: ['Japanese'] },
	{ pattern: /\p{Script_Extensions=Hangul}/u, systems: ['Korean'] },
	{ pattern: /\p{Script_Extensions=Bopomofo}/u, systems: ['Chinese'] },
	{ pattern: /\p{Script_Extensions=Arabic}/u, systems: ['Arabic'] },
	{ pattern: /\p{Script_Extensions=Armenian}/u, systems: ['Armenian'] },
	{ pattern: /\p{Script_Extensions=Bengali}/u, systems: ['Bengali'] },
	{ pattern: /\p{Script_Extensions=Cyrillic}/u, systems: ['Cyrillic'] },
	{ pattern: /\p{Script_Extensions=Devanagari}/u, systems: ['Devanagari'] },
	{ pattern: /\p{Script_Extensions=Ethiopic}/u, systems: ['Ethiopic'] },
	{ pattern: /\p{Script_Extensions=Georgian}/u, systems: ['Georgian'] },
	{ pattern: /\p{Script_Extensions=Greek}/u, systems: ['Greek'] },
	{ pattern: /\p{Script_Extensions=Gujarati}/u, systems: ['Gujarati'] },
	{ pattern: /\p{Script_Extensions=Gurmukhi}/u, systems: ['Gurmukhi'] },
	{ pattern: /\p{Script_Extensions=Hebrew}/u, systems: ['Hebrew'] },
	{ pattern: /\p{Script_Extensions=Kannada}/u, systems: ['Kannada'] },
	{ pattern: /\p{Script_Extensions=Khmer}/u, systems: ['Khmer'] },
	{ pattern: /\p{Script_Extensions=Lao}/u, systems: ['Lao'] },
	{ pattern: /\p{Script_Extensions=Latin}/u, systems: ['Latin'] },
	{ pattern: /\p{Script_Extensions=Malayalam}/u, systems: ['Malayalam'] },
	{ pattern: /\p{Script_Extensions=Myanmar}/u, systems: ['Myanmar'] },
	{ pattern: /\p{Script_Extensions=Oriya}/u, systems: ['Oriya'] },
	{ pattern: /\p{Script_Extensions=Sinhala}/u, systems: ['Sinhala'] },
	{ pattern: /\p{Script_Extensions=Tamil}/u, systems: ['Tamil'] },
	{ pattern: /\p{Script_Extensions=Telugu}/u, systems: ['Telugu'] },
	{ pattern: /\p{Script_Extensions=Thaana}/u, systems: ['Thaana'] },
	{ pattern: /\p{Script_Extensions=Thai}/u, systems: ['Thai'] },
	{ pattern: /\p{Script_Extensions=Tibetan}/u, systems: ['Tibetan'] },
]

// A character belongs to the writing systems of every script it's used with,
// and a letter of any other script to one other writing system.
const writingSystemsOf = (character: string) => {
	const systems = WRITING_SYSTEMS.filter(({ pattern }) => pattern.test(character)).flatMap(({ systems }) => systems)
	return systems.length > 0 ? systems : ['other']
}

// Whether the name's characters share a writing system, so a Cyrillic A can't
// pass for a Latin A inside a Latin name.
const isInOneScript = (name: string) => {
	let sharedSystems: Array<string> | undefined
	for (const character of visibleText(name)) {
		if (!SCRIPT_NEUTRAL.test(character)) {
			const systems = writingSystemsOf(character)
			sharedSystems = sharedSystems?.filter((system) => systems.includes(system)) ?? systems
		}
	}
	return sharedSystems === undefined || sharedSystems.length > 0
}

const outcomeSchema = z
	.object({
		name: shortText(MAX_OUTCOME_NAME_LENGTH).refine(isInOneScript, 'Must be written in one script'),
		description: z.string().optional(),
	})
	.strict()

const hasUniqueNames = (outcomes: Array<{ name: string }>) =>
	new Set(outcomes.map(({ name }) => comparableName(name))).size === outcomes.length

// The Specification rules, as site/src/content/docs/docs/specification.md
// describes them. `strict` refuses any field they don't list.
const specificationSchema = z
	.object({
		version: z.literal(1),
		title: shortText(MAX_TITLE_LENGTH),
		outcomes: z
			.array(outcomeSchema)
			.min(MIN_OUTCOME_COUNT)
			.max(MAX_OUTCOME_COUNT)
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
