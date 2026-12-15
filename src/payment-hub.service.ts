import { Injectable, Optional } from '@nestjs/common'
import { CryptoProviderService } from './modules/crypto/crypto-provider.service'
import { TbankProviderService } from './modules/tbank/tbank-provider.service'
import { YookassaProviderService } from './modules/yookassa/yookassa-provider.service'

import { XRocketProviderService } from './modules/xrocket/xrocket-provider.service'

@Injectable()
export class PaymentHubService {
	public constructor(
		@Optional() public readonly yookassa?: YookassaProviderService,
		@Optional() public readonly crypto?: CryptoProviderService,
		@Optional() public readonly tbank?: TbankProviderService,
		@Optional() public readonly xrocket?: XRocketProviderService
	) {}
}
