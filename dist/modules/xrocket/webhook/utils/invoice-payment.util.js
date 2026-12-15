"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isXRocketPaidFixedInvoice = isXRocketPaidFixedInvoice;
const rub_quote_util_1 = require("../../payment/utils/rub-quote.util");
/**
 * Checks the signed event against a persisted fixed-price order.
 * This is not a ledger operation. The caller must verify the signature first and
 * atomically deduplicate the event and invoice before granting balance.
 */
function isXRocketPaidFixedInvoice(event, expected) {
    if ((event === null || event === void 0 ? void 0 : event.type) !== 'invoice')
        return false;
    const data = event.data;
    const invoice = data === null || data === void 0 ? void 0 : data.invoice;
    const payment = data === null || data === void 0 ? void 0 : data.payment;
    if ((data === null || data === void 0 ? void 0 : data.event) !== 'payment_status_changed' || !invoice || !payment)
        return false;
    if (invoice.id !== expected.invoiceId || invoice.clientInvoiceId !== expected.clientInvoiceId ||
        invoice.priceCurrency !== expected.priceCurrency || payment.payCurrency !== expected.priceCurrency ||
        payment.receiveCurrency !== expected.priceCurrency || payment.status !== 'paid' ||
        typeof payment.finalizedAt !== 'string' || !Number.isFinite(Date.parse(payment.finalizedAt)))
        return false;
    try {
        return (0, rub_quote_util_1.compareXRocketAmounts)(expected.priceAmount, '0') > 0 &&
            (0, rub_quote_util_1.compareXRocketAmounts)(invoice.priceAmount, expected.priceAmount) === 0 &&
            (0, rub_quote_util_1.compareXRocketAmounts)(payment.payAmount, expected.priceAmount) >= 0;
    }
    catch (_a) {
        return false;
    }
}
