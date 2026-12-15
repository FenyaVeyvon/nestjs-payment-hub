import { CanActivate, ExecutionContext, Inject, Injectable, UnauthorizedException } from '@nestjs/common'
import { createHmac, timingSafeEqual } from 'crypto'
import { PaymentHubModuleOptions, PaymentHubOptionsSymbol } from '../../../../common/interfaces'

export interface XRocketSignatureHeaders {
	signature?: string | string[]
	'signature-version'?: string | string[]
	'signature-timestamp'?: string | string[]
}

export function verifyXRocketSignature(
	rawBody: Buffer,
	headers: XRocketSignatureHeaders,
	secret: string,
	now = Date.now(),
	toleranceMs = 300000
): boolean {
	const signature = headers.signature
	const timestamp = headers['signature-timestamp']
	if (!secret || !Buffer.isBuffer(rawBody) || headers['signature-version'] !== 'v1') return false
	if (typeof timestamp !== 'string' || !/^\d{13}$/.test(timestamp)) return false
	if (!Number.isSafeInteger(now) || !Number.isSafeInteger(toleranceMs) || toleranceMs <= 0 ||
		Math.abs(now - Number(timestamp)) > toleranceMs) return false
	if (typeof signature !== 'string' || !/^[a-fA-F0-9]{64}$/.test(signature)) return false
	const expected = createHmac('sha256', secret).update(timestamp + '.').update(rawBody).digest()
	return timingSafeEqual(expected, Buffer.from(signature, 'hex'))
}

@Injectable()
export class XRocketWebhookGuard implements CanActivate {
	constructor(@Inject(PaymentHubOptionsSymbol) private readonly hub: PaymentHubModuleOptions) {}

	canActivate(context: ExecutionContext): boolean {
		const request = context.switchToHttp().getRequest<{ rawBody?: Buffer; headers: XRocketSignatureHeaders }>()
		const cfg = this.hub.xrocket
		const token = cfg?.webhookToken?.trim()
			? cfg.webhookToken
			: cfg?.webhookSecret?.trim()
				? cfg.webhookSecret
				: undefined
		if (!token || !request.rawBody ||
			!verifyXRocketSignature(request.rawBody, request.headers, token, Date.now(), cfg?.webhookToleranceMs ?? 300000)) {
			throw new UnauthorizedException('Invalid xRocket webhook signature')
		}
		return true
	}
}
