import type { FactoryProvider, ModuleMetadata } from '@nestjs/common'
import type { CryptoPayModuleOptions } from './crypto/crypto-options.interface'
import { TbankModuleOptions } from './tbank/tbank-options.interface'
import type { YookassaModuleOptions } from './yookassa/yookassa-options.interface'

import type { XRocketModuleOptions } from './xrocket/xrocket-options.interface'

export const PaymentHubOptionsSymbol = Symbol.for(
	'nestjs-payment-hub:PaymentHubOptions'
)

export type PaymentHubModuleOptions = {
	yookassa?: YookassaModuleOptions
	crypto?: CryptoPayModuleOptions
	tbank?: TbankModuleOptions
	xrocket?: XRocketModuleOptions
}

export type PaymentHubProviderName = keyof PaymentHubModuleOptions

export type PaymentHubModuleAsyncOptions = Pick<ModuleMetadata, 'imports'> &
	Pick<FactoryProvider<PaymentHubModuleOptions>, 'useFactory' | 'inject'> & {
		/**
		 * Modules selected before the async options factory runs. Defaults to all
		 * providers; set this when only a subset is configured (for example
		 * `['xrocket']`).
		 */
		enabledProviders?: PaymentHubProviderName[]
	}
