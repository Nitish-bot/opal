// JavaScript can throw any value, so wrap one that isn't an Error.
export const ensureError = (thrownObject: unknown): Error =>
	thrownObject instanceof Error ? thrownObject : new Error(`Non-Error thrown: ${String(thrownObject)}`)
