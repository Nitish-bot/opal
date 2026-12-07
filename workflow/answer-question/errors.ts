// In JS it's possible to throw *anything*. A sensible programmer
// will only throw Errors but we must still check to satisfy
// TypeScript (and flag any craziness)
export const ensureError = (thrownObject: unknown): Error =>
	thrownObject instanceof Error ? thrownObject : new Error(`Non-Error thrown: ${String(thrownObject)}`)
