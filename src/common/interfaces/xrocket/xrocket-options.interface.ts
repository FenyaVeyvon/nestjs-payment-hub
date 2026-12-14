export interface XRocketModuleOptions {
	/** Current Pay API token; not the Legacy API key. */
	apiToken: string
	/** Separate webhook token from app settings. */
	webhookSecret?: string
	testnet?: boolean
	timeoutMs?: number
	webhookToleranceMs?: number
	callbackUrl?: string
	/** Optional application-specific minimum, in whole RUB. Not a provider limit. */
	minimumRubAmount?: number
}
