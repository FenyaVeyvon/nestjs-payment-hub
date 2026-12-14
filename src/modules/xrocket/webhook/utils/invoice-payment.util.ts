import { XRocketExpectedFixedInvoice } from '../../payment/interfaces/invoice.interface'
import { compareXRocketAmounts } from '../../payment/utils/rub-quote.util'
import { XRocketWebhookEvent, XRocketInvoiceWebhookEvent } from '../interfaces/webhook.interface'

/**
 * Checks the signed event against a persisted fixed-price order.
 * This is not a ledger operation. The caller must verify the signature first and
 * atomically deduplicate the event and invoice before granting balance.
 */
export function isXRocketPaidFixedInvoice(event: XRocketWebhookEvent, expected: XRocketExpectedFixedInvoice): boolean {
	if (event?.type !== 'invoice') return false
	const data = (event as XRocketInvoiceWebhookEvent).data
	const invoice = data?.invoice
	const payment = data?.payment
	if (data?.event !== 'payment_status_changed' || !invoice || !payment) return false
	if (invoice.id !== expected.invoiceId || invoice.clientInvoiceId !== expected.clientInvoiceId ||
		invoice.priceCurrency !== expected.priceCurrency || payment.payCurrency !== expected.priceCurrency ||
		payment.receiveCurrency !== expected.priceCurrency || payment.status !== 'paid' ||
		typeof payment.finalizedAt !== 'string' || !Number.isFinite(Date.parse(payment.finalizedAt))) return false
	try {
		return compareXRocketAmounts(expected.priceAmount, '0') > 0 &&
			compareXRocketAmounts(invoice.priceAmount, expected.priceAmount) === 0 &&
			compareXRocketAmounts(payment.payAmount, expected.priceAmount) >= 0
	} catch { return false }
}
