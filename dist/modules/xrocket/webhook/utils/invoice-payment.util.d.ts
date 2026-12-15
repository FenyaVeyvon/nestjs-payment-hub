import { XRocketExpectedFixedInvoice } from '../../payment/interfaces/invoice.interface';
import { XRocketWebhookEvent } from '../interfaces/webhook.interface';
/**
 * Checks the signed event against a persisted fixed-price order.
 * This is not a ledger operation. The caller must verify the signature first and
 * atomically deduplicate the event and invoice before granting balance.
 */
export declare function isXRocketPaidFixedInvoice(event: XRocketWebhookEvent, expected: XRocketExpectedFixedInvoice): boolean;
