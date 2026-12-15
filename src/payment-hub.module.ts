import { Global, Module, type DynamicModule, type Type } from '@nestjs/common'
import type {
	PaymentHubModuleAsyncOptions,
	PaymentHubModuleOptions,
	PaymentHubProviderName
} from './common/interfaces'

import { PaymentHubContextModule } from './common/payment-hub-context.module'
import { CryptoModule } from './modules/crypto'
import { TbankModule } from './modules/tbank/tbank.module'
import { YookassaModule } from './modules/yookassa/yookassa.module'
import { XRocketModule } from './modules/xrocket/xrocket.module'
import { PaymentHubService } from './payment-hub.service'

const providerModules: Record<PaymentHubProviderName, Type<unknown>> = {
	yookassa: YookassaModule,
	crypto: CryptoModule,
	tbank: TbankModule,
	xrocket: XRocketModule
}

const providerNames = Object.keys(providerModules) as PaymentHubProviderName[]

@Global()
@Module({})
export class PaymentHubModule {
	public static forRoot(options: PaymentHubModuleOptions): DynamicModule {
		// Only instantiate providers that actually have configuration. This keeps
		// `forRoot({})` working and prevents an unrelated provider from making the
		// whole hub un-bootable.
		const selected = providerNames
			.filter((name) => Boolean(options[name]))
			.map((name) => providerModules[name])

		return {
			module: PaymentHubModule,
			imports: [PaymentHubContextModule.forRoot(options), ...selected],
			providers: [PaymentHubService],
			exports: [PaymentHubService, ...selected],
			global: true
		}
	}

	public static forRootAsync(
		options: PaymentHubModuleAsyncOptions
	): DynamicModule {
		// The options factory has not run yet, so the caller selects modules.
		// Default to every provider to preserve the previous all-in behaviour.
		const selected = (options.enabledProviders ?? providerNames).map(
			(name) => providerModules[name]
		)

		return {
			module: PaymentHubModule,
			imports: [
				PaymentHubContextModule.forRootAsync(options),
				...selected
			],
			providers: [PaymentHubService],
			exports: [PaymentHubService, ...selected],
			global: true
		}
	}
}
