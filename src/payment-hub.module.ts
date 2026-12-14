import { Global, Module, type DynamicModule } from '@nestjs/common'
import type {
	PaymentHubModuleAsyncOptions,
	PaymentHubModuleOptions
} from './common/interfaces'

import { PaymentHubContextModule } from './common/payment-hub-context.module'
import { CryptoModule } from './modules/crypto'
import { TbankModule } from './modules/tbank/tbank.module'
import { YookassaModule } from './modules/yookassa/yookassa.module'
import { XRocketModule } from './modules/xrocket/xrocket.module'
import { PaymentHubService } from './payment-hub.service'

@Global()
@Module({})
export class PaymentHubModule {
	public static forRoot(options: PaymentHubModuleOptions): DynamicModule {
		return {
			module: PaymentHubModule,
			imports: [
				PaymentHubContextModule.forRoot(options),
				YookassaModule,
				CryptoModule,
				TbankModule,
				XRocketModule
			],
			providers: [PaymentHubService],
			exports: [
				PaymentHubService,

				// ✅ важно: пробросить модули наружу, чтобы их providers (symbols/guards) были доступны
				YookassaModule,
				CryptoModule,
				TbankModule,
				XRocketModule
			],
			global: true
		}
	}

	public static forRootAsync(
		options: PaymentHubModuleAsyncOptions
	): DynamicModule {
		return {
			module: PaymentHubModule,
			imports: [
				PaymentHubContextModule.forRootAsync(options),
				YookassaModule,
				CryptoModule,
				TbankModule,
				XRocketModule
			],
			providers: [PaymentHubService],
			exports: [
				PaymentHubService,

				// ✅ важно
				YookassaModule,
				CryptoModule,
				TbankModule,
				XRocketModule
			],
			global: true
		}
	}
}
