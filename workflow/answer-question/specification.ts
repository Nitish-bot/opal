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

// Outcome names are compared ignoring surrounding whitespace, so text of only
// whitespace counts as empty.
const nonEmptyText = z.string().refine((text) => text.trim() !== '', 'Must not be empty')

// Counts Unicode code points, as most languages count characters. A string's
// `length` counts UTF-16 code units.
const isAtMost = (maxLength: number) => (text: string) => [...text].length <= maxLength

const shortText = (maxLength: number) =>
	nonEmptyText.refine(isAtMost(maxLength), `Must be at most ${maxLength} characters`)

const outcomeSchema = z
	.object({
		name: shortText(MAX_OUTCOME_NAME_LENGTH),
		description: z.string().optional(),
	})
	.strict()

const hasUniqueNames = (outcomes: Array<{ name: string }>) =>
	new Set(outcomes.map(({ name }) => name.trim().toLowerCase())).size === outcomes.length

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
			.refine(hasUniqueNames, 'Outcome names must be unique, ignoring case and surrounding whitespace'),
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
	let json: unknown
	try {
		json = JSON.parse(new TextDecoder().decode(file))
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
