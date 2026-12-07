import { z } from 'zod'

// The shape of a Specification file, as the README's "Integrating with Opal"
// section describes it.
const specificationSchema = z.object({
	version: z.literal(1),
	title: z.string(),
	outcomes: z.array(z.object({ name: z.string(), description: z.string().optional() })),
	rules: z.string(),
})

export type Specification = z.infer<typeof specificationSchema>

export const parseSpecification = (file: Uint8Array): Specification =>
	specificationSchema.parse(JSON.parse(new TextDecoder().decode(file)))
