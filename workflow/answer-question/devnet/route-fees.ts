// Lists each Route's Fee on devnet, or sets one, signed by the Admin. Run it
// from workflow/answer-question:
//   bun run route-fees [list]
//   bun run route-fees set <route> <amount in USDC> [--keypair <path>]
// A Route is named as `ask --route` names it, and its Fee in USDC, such as 0.25.
import { parseArgs } from 'node:util'
import { createKeyPairSignerFromBytes } from '@solana/kit'
import { fetchRouteSettings, getUpdateRouteSettingsInstructionAsync } from '../opal-client'
import { ensureError } from '../errors'
import { exitWithError, getRpcSubscriptionsUrl, readKeypair, SIGNER_OPTIONS } from './cli'
import { connectToSolana, formatUsdc, parseUsdc } from './opal'
import { findRouteAccount, findRouteKind, ROUTE_KINDS, ROUTES } from './routes'

const { values: options, positionals } = parseArgs({ allowPositionals: true, options: SIGNER_OPTIONS })

const USAGE = 'Usage: bun run route-fees [list | set <route> <amount in USDC>]'

const solana = connectToSolana(options.rpc, getRpcSubscriptionsUrl(options))
const [command = 'list', ...args] = positionals

if (command === 'list' && args.length === 0) {
	for (const kind of ROUTE_KINDS) {
		const { data } = await fetchRouteSettings(solana.rpc, await findRouteAccount(kind), { commitment: 'confirmed' })
		console.log(`${ROUTES[kind].name}: ${formatUsdc(data.params.fee)} USDC`)
	}
} else if (command === 'set' && args.length === 2) {
	const [routeName, amount] = args
	const { kind, fee } = (() => {
		try {
			return { kind: findRouteKind(routeName, 'The Route'), fee: parseUsdc(amount) }
		} catch (thrownObject) {
			return exitWithError(ensureError(thrownObject).message)
		}
	})()
	const admin = await createKeyPairSignerFromBytes(await readKeypair(options.keypair))
	const signature = await solana.sendTransaction(admin, [
		await getUpdateRouteSettingsInstructionAsync({
			admin,
			routeSettings: await findRouteAccount(kind),
			params: { fee },
		}),
	])
	console.log(`Set the ${ROUTES[kind].label}'s Fee to ${formatUsdc(fee)} USDC in ${signature}`)
} else {
	exitWithError(USAGE)
}
