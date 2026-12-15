import { CanActivate, ExecutionContext } from '@nestjs/common';
import { PaymentHubModuleOptions } from '../../../../common/interfaces';
export interface XRocketSignatureHeaders {
    signature?: string | string[];
    'signature-version'?: string | string[];
    'signature-timestamp'?: string | string[];
}
export declare function verifyXRocketSignature(rawBody: Buffer, headers: XRocketSignatureHeaders, secret: string, now?: number, toleranceMs?: number): boolean;
export declare class XRocketWebhookGuard implements CanActivate {
    private readonly hub;
    constructor(hub: PaymentHubModuleOptions);
    canActivate(context: ExecutionContext): boolean;
}
