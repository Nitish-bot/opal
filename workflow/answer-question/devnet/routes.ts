// The devnet tooling's table of Routes and Steps. `STEPS` describes each Step
// once: its `ask` flags, how they parse into its Step configuration with
// defaults for those left out, how `show-question` prints that configuration, and the
// instructions the Step offers. `ROUTES` lists each Route's Steps under its
// `RouteConfig` variant, which also names its Route account. `ask`,
// `show-question`, `veto`, `attest` and the tests of `ask` read the table, so a
// Route made of existing Steps is one entry in `ROUTES`.
import { type Address, address, type Instruction, isAddress, type TransactionSigner, unwrapOption } from '@solana/kit'
import {
	type AnswerArgs,
	DEFAULT_ATTEMPT_INTERVAL,
	DEFAULT_MINIMUM_CONFIDENCE,
	getAttestInstruction,
	getVetoInstruction,
	MAX_ATTEMPT_INTERVAL,
	MAX_MINIMUM_CONFIDENCE,
	MAX_REVIEW_WINDOW,
	MIN_ATTEMPT_INTERVAL,
	MIN_MINIMUM_CONFIDENCE,
	MIN_REVIEW_WINDOW,
	Route,
	type RouteConfig,
	type RouteConfigArgs,
} from '../opal-client'
import { findRouteSettingsPda } from './addresses'

export type RouteKind = RouteConfig['__kind']

type RouteConfigOf<Kind extends RouteKind> = Extract<RouteConfig, { __kind: Kind }>

/** The Steps a `RouteConfig` variant carries: its fields, each named for its Step. */
type StepNameOf<Variant> = Variant extends unknown ? Exclude<keyof Variant, '__kind'> : never

export type StepName = StepNameOf<RouteConfig>

/** The type of the field `Name` in the variants of `Variants` that carry it. */
type FieldOf<Variants, Name extends PropertyKey> = Variants extends Record<Name, infer Value> ? Value : never

/** The flags `ask` parsed: a string, `true` for a boolean flag given, or `undefined` for a flag left out. */
export type FlagValues = Record<string, string | boolean | undefined>

export type Flag = {
	type: 'string' | 'boolean'
	// `ask` refuses a Route with this Step when the flag is left out.
	required?: true
}

type Step<Name extends StepName> = {
	// The Step's name in Opal's glossary.
	label: string
	flags: Record<string, Flag>
	/**
	 * Returns the Step configuration the flags give, with a default for any
	 * left out, or throws unless Opal would accept it. Its required flags are
	 * given.
	 */
	parse: (values: FlagValues) => FieldOf<RouteConfigArgs, Name>
	format: (config: FieldOf<RouteConfig, Name>) => string
	// Builds an instruction that a signer the Step configuration names can send.
	actions: Record<string, (...args: never) => Instruction>
}

type Steps = { [Name in StepName]: Step<Name> }

// The tooling's Review window when --review-window is left out: Opal has no default.
const DEFAULT_REVIEW_WINDOW = 86_400n

const readString = (values: FlagValues, flag: string) => {
	const value = values[flag]
	return typeof value === 'string' ? value : undefined
}

/** Returns a whole-number flag, or throws unless it is in the range Opal accepts. */
const parseOptionalInteger = (values: FlagValues, flag: string, min: bigint, max: bigint) => {
	const value = readString(values, flag)
	if (value === undefined) {
		return undefined
	}
	if (!/^\d+$/.test(value) || BigInt(value) < min || BigInt(value) > max) {
		throw new Error(`--${flag} must be a whole number from ${min} to ${max}`)
	}
	return BigInt(value)
}

/** Returns a required address flag, or throws unless it is an address. */
const parseAddress = (values: FlagValues, flag: string) => {
	const value = readString(values, flag) ?? ''
	if (!isAddress(value)) {
		throw new Error(`--${flag} must be an address`)
	}
	return address(value)
}

export const STEPS = {
	panel: {
		label: 'Panel',
		flags: { 'attempt-interval': { type: 'string' }, 'minimum-confidence': { type: 'string' } },
		// With neither flag, the Question stores no Panel configuration, so it
		// follows Opal's defaults whenever they're read.
		parse: (values) => {
			const attemptInterval = parseOptionalInteger(
				values,
				'attempt-interval',
				MIN_ATTEMPT_INTERVAL,
				MAX_ATTEMPT_INTERVAL,
			)
			const minimumConfidence = parseOptionalInteger(
				values,
				'minimum-confidence',
				BigInt(MIN_MINIMUM_CONFIDENCE),
				BigInt(MAX_MINIMUM_CONFIDENCE),
			)
			if (attemptInterval === undefined && minimumConfidence === undefined) {
				return null
			}
			return {
				attemptInterval: attemptInterval ?? DEFAULT_ATTEMPT_INTERVAL,
				minimumConfidence: Number(minimumConfidence ?? DEFAULT_MINIMUM_CONFIDENCE),
			}
		},
		format: (storedConfig) => {
			const config = unwrapOption(storedConfig)
			return config === null
				? `Opal's defaults (attempt interval ${DEFAULT_ATTEMPT_INTERVAL} s, minimum confidence ${DEFAULT_MINIMUM_CONFIDENCE}%)`
				: `attempt interval ${config.attemptInterval} s, minimum confidence ${config.minimumConfidence}%`
		},
		actions: {},
	},
	review: {
		label: 'Review',
		flags: {
			reviewer: { type: 'string', required: true },
			'reviewer-can-overrule': { type: 'boolean' },
			'review-window': { type: 'string' },
		},
		parse: (values) => ({
			reviewer: parseAddress(values, 'reviewer'),
			reviewerCanOverrule: values['reviewer-can-overrule'] === true,
			reviewWindow:
				parseOptionalInteger(values, 'review-window', MIN_REVIEW_WINDOW, MAX_REVIEW_WINDOW) ??
				DEFAULT_REVIEW_WINDOW,
		}),
		format: (config) => {
			const overrule = config.reviewerCanOverrule ? 'can' : "can't"
			return `Reviewer ${config.reviewer}, who ${overrule} Overrule, Review window ${config.reviewWindow} s`
		},
		actions: {
			veto: (reviewer: TransactionSigner, question: Address) => getVetoInstruction({ reviewer, question }),
		},
	},
	attest: {
		label: 'Attest',
		flags: { attester: { type: 'string', required: true } },
		parse: (values) => ({ attester: parseAddress(values, 'attester') }),
		format: (config) => `Attester ${config.attester}`,
		actions: {
			attest: (attester: TransactionSigner, question: Address, answer: AnswerArgs) =>
				getAttestInstruction({ attester, question, answer }),
		},
	},
} satisfies Steps

// Widened to the type `STEPS` satisfies, so a Step looked up by a generic name takes its own configuration.
const getStep = <Name extends StepName>(name: Name) => (STEPS as Steps)[name]

export const STEP_NAMES = Object.keys(STEPS) as Array<StepName>

export const ROUTES = {
	IndependentPanel: { label: 'Independent panel', name: 'independent-panel', steps: ['panel'] },
	ReviewedPanel: { label: 'Reviewed panel', name: 'reviewed-panel', steps: ['panel', 'review'] },
	TrustedAttester: { label: 'Trusted attester', name: 'trusted-attester', steps: ['attest'] },
} as const satisfies {
	[Kind in RouteKind]: {
		// The Route's name in Opal's glossary.
		label: string
		// The value of `ask --route`.
		name: string
		// In the order `show-question` prints them.
		steps: ReadonlyArray<StepNameOf<RouteConfigOf<Kind>>>
	}
}

// The compiler refuses a Route in `ROUTES` that leaves out a Step its variant carries.
type UnlistedStep = {
	[Kind in RouteKind]: Exclude<StepNameOf<RouteConfigOf<Kind>>, (typeof ROUTES)[Kind]['steps'][number]>
}[RouteKind]
true satisfies [UnlistedStep] extends [never] ? true : never

export const ROUTE_KINDS = Object.keys(ROUTES) as Array<RouteKind>

const getSteps = (kind: RouteKind): ReadonlyArray<StepName> => ROUTES[kind].steps

/** The Route's account, which holds its Fee, at a PDA seeded by the byte of the Route a variant names. */
export const findRouteAccount = (kind: RouteKind) => findRouteSettingsPda(Route[kind])

/** `ask`'s own `parseArgs` options with every Step's flags, or throws if two of them share a name. */
export const addStepFlagOptions = <Options extends Record<string, unknown>>(askOptions: Options) => {
	const options: Record<string, unknown> = { ...askOptions }
	for (const name of STEP_NAMES) {
		for (const [flag, { type }] of Object.entries(getStep(name).flags)) {
			if (flag in options) {
				throw new Error(`--${flag}, a ${getStep(name).label} flag, is also another Step's flag or an \`ask\` option`)
			}
			options[flag] = { type }
		}
	}
	return options as Options & Record<string, Pick<Flag, 'type'>>
}

const formatNames = (names: Array<string>) => `${names.slice(0, -1).join(', ')} or ${names.at(-1)}`

/**
 * Returns the `RouteConfig` for `ask --route <routeName>` and the Steps'
 * flags, or throws unless the flags name a Route, fit its Steps, and parse
 * into Step configurations Opal accepts.
 */
export const parseRouteConfig = (routeName: string | undefined, values: FlagValues): RouteConfigArgs => {
	const kind = ROUTE_KINDS.find((routeKind) => ROUTES[routeKind].name === routeName)
	if (kind === undefined) {
		throw new Error(`--route must be ${formatNames(ROUTE_KINDS.map((routeKind) => ROUTES[routeKind].name))}`)
	}
	const steps = getSteps(kind)
	for (const name of STEP_NAMES.filter((stepName) => !steps.includes(stepName))) {
		const { label, flags } = getStep(name)
		const givenFlag = Object.keys(flags).find((flag) => values[flag] !== undefined)
		if (givenFlag !== undefined) {
			throw new Error(`--${givenFlag} is a ${label} flag, and --route ${routeName} has no ${label} Step`)
		}
	}
	for (const name of steps) {
		const { label, flags } = getStep(name)
		const missingFlag = Object.keys(flags).find((flag) => flags[flag].required && values[flag] === undefined)
		if (missingFlag !== undefined) {
			throw new Error(`--route ${routeName} needs --${missingFlag}, for its ${label} Step`)
		}
	}
	const stepConfigs = Object.fromEntries(steps.map((name) => [name, getStep(name).parse(values)]))
	// `ROUTES` lists every Step the variant carries, so these are its fields.
	return { __kind: kind, ...stepConfigs } as RouteConfigArgs
}

const formatStepConfig = <Name extends StepName>(name: Name, route: RouteConfig) =>
	// `ROUTES` lists only Steps the variant carries, so it has this field.
	getStep(name).format((route as unknown as Record<Name, FieldOf<RouteConfig, Name>>)[name])

/** A line for each of the Route's Steps, naming it and its Step configuration. */
export const formatStepConfigs = (route: RouteConfig) =>
	getSteps(route.__kind).map((name) => `${getStep(name).label} configuration: ${formatStepConfig(name, route)}`)
