import { applyDecorators, UseGuards } from '@nestjs/common'
import { XRocketWebhookGuard } from '../guards/xrocket-webhook.guard'

export function XRocketWebhook() {
	return applyDecorators(UseGuards(XRocketWebhookGuard))
}
