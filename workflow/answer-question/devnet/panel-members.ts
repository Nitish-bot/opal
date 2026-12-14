// Admin CLI for managing Panel members and default Panel members on devnet.
// Run from workflow/answer-question:
//   bun run panel-members list [--rpc <url>]
//   bun run panel-members add <name> [--keypair <path>]
//   bun run panel-members open <name|slot> [--keypair <path>]
//   bun run panel-members close <name|slot> [--keypair <path>]
//   bun run panel-members defaults <name>[,<name>...] [--keypair <path>]
import { parseArgs } from 'node:util'
import { createKeyPairSignerFromBytes } from '@solana/kit'
import {
	type Config,
	fetchConfig,
	findConfigPda,
	getAddPanelMemberInstructionAsync,
	getSetDefaultPanelMembersInstructionAsync,
	getSetPanelMemberOpenInstructionAsync,
	PANEL_MEMBER_SLOTS,
} from '../opal-client'
import { decodePanelMemberName, encodePanelMemberName, isSlotSelected } from '../opal'
import { exitWithError, getRpcSubscriptionsUrl, readKeypair, SIGNER_OPTIONS } from './cli'
import { connectToSolana } from './opal'
import { resolvePanelMemberMask } from './routes'

const { values: options, positionals } = parseArgs({ allowPositionals: true, options: SIGNER_OPTIONS })

const USAGE =
	'Usage: bun run panel-members <list | add <name> | open <name|slot> | close <name|slot> | defaults <name>[,<name>...]>'

const [command, ...args] = positionals
if (!command) {
	exitWithError(USAGE)
}

const solana = connectToSolana(options.rpc, getRpcSubscriptionsUrl(options))
const [configAddress] = await findConfigPda()

const fetchCurrentConfig = async () => (await fetchConfig(solana.rpc, configAddress, { commitment: 'confirmed' })).data

const isUsedSlot = (slot: number, config: Config) =>
	slot >= 0 && slot < PANEL_MEMBER_SLOTS && decodePanelMemberName(config.panelMembers[slot].name) !== ''

const resolveSlot = (target: string, config: Config): number => {
	const explicitSlot = /^slot:(\d+)$/.exec(target)
	if (explicitSlot !== null) {
		const slot = Number(explicitSlot[1])
		if (!isUsedSlot(slot, config)) {
			exitWithError(`Slot ${explicitSlot[1]} is unused`)
		}
		return slot
	}
	const nameSlot = config.panelMembers.findIndex((member) => decodePanelMemberName(member.name) === target)
	if (/^\d+$/.test(target)) {
		const slot = Number(target)
		const slotUsed = isUsedSlot(slot, config)
		if (nameSlot !== -1 && slotUsed && nameSlot !== slot) {
			exitWithError(
				`Ambiguous Panel member target "${target}": matches name at slot ${nameSlot} and slot index ${slot}; pass slot:${nameSlot} or slot:${slot}`,
			)
		}
		if (nameSlot !== -1) {
			return nameSlot
		}
		if (slotUsed) {
			return slot
		}
		exitWithError(`Slot ${target} is unused`)
	}
	if (nameSlot === -1) {
		exitWithError(`Unknown Panel member "${target}"`)
	}
	return nameSlot
}

if (command === 'list') {
	const config = await fetchCurrentConfig()
	const rows: Array<string> = []
	for (let slot = 0; slot < PANEL_MEMBER_SLOTS; slot++) {
		const member = config.panelMembers[slot]
		const name = decodePanelMemberName(member.name)
		if (!name) {
			continue
		}
		const status = member.open ? 'open' : 'closed'
		const isDefault = isSlotSelected(config.defaultPanelMembers, slot) ? ' (default)' : ''
		rows.push(`slot ${slot}: ${name} [${status}]${isDefault}`)
	}
	console.log(rows.length === 0 ? 'No Panel members registered' : rows.join('\n'))
} else {
	const admin = await createKeyPairSignerFromBytes(await readKeypair(options.keypair))
	if (command === 'add') {
		if (args.length !== 1) {
			exitWithError('Usage: bun run panel-members add <name>')
		}
		const signature = await solana.sendTransaction(admin, [
			await getAddPanelMemberInstructionAsync({ admin, name: encodePanelMemberName(args[0]) }),
		])
		console.log(`Added Panel member "${args[0]}" in ${signature}`)
	} else if (command === 'open' || command === 'close') {
		if (args.length !== 1) {
			exitWithError(`Usage: bun run panel-members ${command} <name|slot>`)
		}
		const config = await fetchCurrentConfig()
		const slot = resolveSlot(args[0], config)
		const open = command === 'open'
		const signature = await solana.sendTransaction(admin, [
			await getSetPanelMemberOpenInstructionAsync({ admin, slot, open }),
		])
		console.log(`${open ? 'Opened' : 'Closed'} Panel member slot ${slot} in ${signature}`)
	} else if (command === 'defaults') {
		if (args.length === 0) {
			exitWithError('Usage: bun run panel-members defaults <name>[,<name>...]')
		}
		const names = args
			.flatMap((arg) => arg.split(','))
			.map((name) => name.trim())
			.filter((name) => name.length > 0)
		const config = await fetchCurrentConfig()
		const defaultPanelMembers = resolvePanelMemberMask(names, config)
		const signature = await solana.sendTransaction(admin, [
			await getSetDefaultPanelMembersInstructionAsync({ admin, defaultPanelMembers }),
		])
		console.log(`Set default Panel members to [${names.join(', ')}] (mask ${defaultPanelMembers}) in ${signature}`)
	} else {
		exitWithError(USAGE)
	}
}
