// Generates the Solana Kit client for Opal that the tests and the devnet
// tooling use, from Opal's committed IDL. Run it with `bun run generate-client`
// after the IDL changes.
import { join } from 'node:path'
import { rootNodeFromAnchor } from '@codama/nodes-from-anchor'
import { renderVisitor } from '@codama/renderers-js'
import { createFromRoot } from 'codama'
import opalIdl from '../../../anchor/idls/opal.json'

const codama = createFromRoot(rootNodeFromAnchor(opalIdl as Parameters<typeof rootNodeFromAnchor>[0]))
await codama.accept(
	renderVisitor(join(import.meta.dir, '..'), {
		generatedFolder: 'opal-client',
		syncPackageJson: false,
	}),
)
