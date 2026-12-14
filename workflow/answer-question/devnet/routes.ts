// The devnet tooling's table of Routes and Steps, which README.md describes.
import { type Address, address, type Instruction, isAddress, type TransactionSigner, unwrapOption } from '@solana/kit'
import {
	type AnswerArgs,
	type Config,
	DEFAULT_ATTEMPT_INTERVAL,
	DEFAULT_MINIMUM_CONFIDENCE,
	getAttestInstruction,
	getVetoInstruction,
	MAX_ATTEMPT_INTERVAL,
	MAX_MINIMUM_CONFIDENCE,
	MAX_PANEL_MEMBERS,
	MAX_REVIEW_WINDOW,
	MIN_ATTEMPT_INTERVAL,
	MIN_MINIMUM_CONFIDENCE,
	MIN_REVIEW_WINDOW,
	Route,
	type RouteConfig,
	type RouteConfigArgs,
} from '../opal-client'
import {
	countSelectedSlots,
	decodePanelMemberName,
	getMajorityThreshold,
	getSelectedPanelMembers,
} from '../opal'
import { findRouteSettingsPda } from './addresses'

export type RouteKind = RouteConfig['__kind']

type RouteConfigOf<Kind extends RouteKind> = Extract<RouteConfig, { __kind: Kind }>

/** The Steps a `RouteConfig` variant carries: its fields, each named for its Step. */
type StepNameOf<Variant> = Variant extends unknown ? Exclude<keyof Variant, '__kind'> : never

type StepName = StepNameOf<RouteConfig>

/** The type of the field `Name` in the variants of `Variants` that carry it. */
type FieldOf<Variants, Name extends PropertyKey> = Variants extends Record<Name, infer Value> ? Value : never

/** The flags `ask` parsed: a string, `true` for a boolean flag given, or `undefined` for a flag left out. */
export type FlagValues = Record<string, string | boolean | undefined>

type Flag = {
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
	parse: (values: FlagValues, config: Config) => FieldOf<RouteConfigArgs, Name>
	format: (stepConfig: FieldOf<RouteConfig, Name>, config: Config) => string
	// Builders, by name, of the instructions the Step adds, each signed by an address its Step configuration names.
	actions: Record<string, (...args: never) => Instruction>
}

type Steps = { [Name in StepName]: Step<Name> }

// The tooling's Review window when --review-window is left out: Opal has no default.
const DEFAULT_REVIEW_WINDOW = 86_400n

const readString = (values: FlagValues, flag: string) => {
	const value = values[flag]
	return typeof value === 'string' ? value : undefined
}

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

const parseAddress = (values: FlagValues, flag: string) => {
	const value = readString(values, flag) ?? ''
	if (!isAddress(value)) {
		throw new Error(`--${flag} must be an address`)
	}
	return address(value)
}

/** Resolves a comma-separated list of Panel member names into a `u32` slot bitmask. */
export const resolvePanelMemberMask = (names: ReadonlyArray<string>, config: Config): number => {
	if (names.length < 1 || names.length > MAX_PANEL_MEMBERS) {
		throw new Error(`Panel members must list 1 to ${MAX_PANEL_MEMBERS} names`)
	}
	let mask = 0
	for (const name of names) {
		if (!name) {
			throw new Error('Panel member names cannot be empty')
		}
		const slot = config.panelMembers.findIndex((member) => decodePanelMemberName(member.name) === name)
		if (slot === -1) {
			throw new Error(`Unknown Panel member "${name}"`)
		}
		if (!config.panelMembers[slot].open) {
			throw new Error(`Panel member "${name}" at slot ${slot} is closed`)
		}
		const bit = (1 << slot) >>> 0
		if ((mask & bit) !== 0) {
			throw new Error(`Duplicate Panel member "${name}"`)
		}
		mask = (mask | bit) >>> 0
	}
	return mask
}

export const STEPS = {
	panel: {
		label: 'Panel',
		flags: {
			'attempt-interval': { type: 'string' },
			'minimum-confidence': { type: 'string' },
			members: { type: 'string' },
			threshold: { type: 'string' },
		},
		// With no Panel flag, the Question omits PanelConfig so Opal fills its defaults at creation.
		parse: (values, config) => {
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
			const membersFlag = readString(values, 'members')
			const thresholdFlag = readString(values, 'threshold')
			if (
				attemptInterval === undefined &&
				minimumConfidence === undefined &&
				membersFlag === undefined &&
				thresholdFlag === undefined
			) {
				return null
			}
			const members =
				membersFlag !== undefined
					? resolvePanelMemberMask(
							membersFlag.split(',').map((name) => name.trim()),
							config,
						)
					: config.defaultPanelMembers
			const memberCount = countSelectedSlots(members)
			if (memberCount < 1 || memberCount > MAX_PANEL_MEMBERS) {
				throw new Error(`Panel members must select 1 to ${MAX_PANEL_MEMBERS} slots`)
			}
			const minThreshold = getMajorityThreshold(memberCount)
			const threshold = parseOptionalInteger(values, 'threshold', BigInt(minThreshold), BigInt(memberCount))
			return {
				attemptInterval: attemptInterval ?? DEFAULT_ATTEMPT_INTERVAL,
				minimumConfidence: Number(minimumConfidence ?? DEFAULT_MINIMUM_CONFIDENCE),
				members,
				threshold: threshold === undefined ? minThreshold : Number(threshold),
			}
		},
		format: (storedConfig, config) => {
			const panel = unwrapOption(storedConfig)
			if (panel === null) {
				return 'none'
			}
			const memberNames = getSelectedPanelMembers(panel.members, config.panelMembers)
				.map(({ name, slot }) => name || `slot ${slot}`)
				.join(', ')
			return `attempt interval ${panel.attemptInterval} s, minimum confidence ${panel.minimumConfidence} bps, members [${memberNames}], threshold ${panel.threshold}`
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

const STEP_NAMES = Object.keys(STEPS) as Array<StepName>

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

/** Returns the Route a tool names by its `ask --route` value, or throws naming the Routes there are. */
export const findRouteKind = (routeName: string | undefined, subject: string): RouteKind => {
	const kind = ROUTE_KINDS.find((routeKind) => ROUTES[routeKind].name === routeName)
	if (kind === undefined) {
		throw new Error(`${subject} must be ${formatNames(ROUTE_KINDS.map((routeKind) => ROUTES[routeKind].name))}`)
	}
	return kind
}

/**
 * Returns the `RouteConfig` for `ask --route <routeName>` and the Steps'
 * flags, or throws unless the flags name a Route, fit its Steps, and parse
 * into Step configurations Opal accepts.
 */
export const parseRouteConfig = (routeName: string | undefined, values: FlagValues, config: Config): RouteConfigArgs => {
	const kind = findRouteKind(routeName, '--route')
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
	const stepConfigs = Object.fromEntries(steps.map((name) => [name, getStep(name).parse(values, config)]))
	// `ROUTES` lists every Step the variant carries, so these are its fields.
	return { __kind: kind, ...stepConfigs } as RouteConfigArgs
}

const formatStepConfig = <Name extends StepName>(name: Name, route: RouteConfig, config: Config) =>
	// `ROUTES` lists only Steps the variant carries, so it has this field.
	getStep(name).format((route as unknown as Record<Name, FieldOf<RouteConfig, Name>>)[name], config)

/** A line for each of the Route's Steps, naming it and its Step configuration. */
export const formatStepConfigs = (route: RouteConfig, config: Config) =>
	getSteps(route.__kind).map((name) => `${getStep(name).label} configuration: ${formatStepConfig(name, route, config)}`)
