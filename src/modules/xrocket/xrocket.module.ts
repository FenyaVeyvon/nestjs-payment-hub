import { Module } from '@nestjs/common'
import { PaymentHubContextModule } from '../../common/payment-hub-context.module'
import { XRocketHttpClient } from './core/http/xrocket.http-client'
import { XRocketPaymentService } from './payment/payment.service'
import { XRocketProviderService } from './xrocket-provider.service'
import { XRocketWebhookGuard } from './webhook/guards/xrocket-webhook.guard'

@Module({
	imports: [PaymentHubContextModule],
	providers: [XRocketHttpClient, XRocketPaymentService, XRocketProviderService, XRocketWebhookGuard],
	exports: [XRocketProviderService, XRocketPaymentService, XRocketWebhookGuard]
})
export class XRocketModule {}
