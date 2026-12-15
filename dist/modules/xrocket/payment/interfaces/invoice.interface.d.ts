export type XRocketInvoiceStatus = 'active' | 'paid' | 'partially_paid' | 'expired' | 'cancelled';
export interface XRocketInvoiceCallback {
    callbackUrl?: string;
    payload?: Record<string, unknown>;
}
export interface XRocketInvoiceUrls {
    successUrl?: string;
    cancelUrl?: string;
}
export interface XRocketInvoiceCustomer {
    id?: string;
    email?: string;
    telegramId?: string;
    telegramUsername?: string;
}
/**
 * Fixed-amount invoice request. The current Pay API accepts either priceAmount
 * or minPayment (never both); this transport deliberately creates fixed invoices.
 */
export interface XRocketCreateInvoiceRequest {
    clientInvoiceId: string;
    priceCurrency: string;
    priceAmount: string;
    payCurrencies?: string[];
    description?: string;
    /** Lifetime in milliseconds. 0 means the invoice never expires. */
    expiresIn?: number;
    numPayments?: number;
    payoutCurrency?: string;
    callback?: XRocketInvoiceCallback;
    url?: XRocketInvoiceUrls;
    customer?: XRocketInvoiceCustomer;
    data?: Record<string, unknown>;
    platformId?: string;
}
export interface XRocketInvoice {
    id: string;
    clientInvoiceId?: string;
    priceAmount?: string;
    minPayment?: string;
    priceCurrency: string;
    payCurrencies?: string[];
    description?: string;
    expiresIn?: number;
    createdAt: string;
    expiresAt?: string | null;
    status: XRocketInvoiceStatus | (string & {});
    callback?: XRocketInvoiceCallback;
    url?: XRocketInvoiceUrls;
    customer?: XRocketInvoiceCustomer;
    data?: Record<string, unknown>;
    links: {
        telegramBotLink: string;
        telegramMiniAppLink?: string;
        webLink?: string;
    };
}
export type XRocketInvoiceIdentifier = {
    invoiceId: string;
    clientInvoiceId?: never;
} | {
    clientInvoiceId: string;
    invoiceId?: never;
};
export interface XRocketInvoiceListQuery {
    asset?: string;
    fiat?: string;
    ids?: string[];
    status?: XRocketInvoiceStatus | (string & {});
    cursor?: string;
    limit?: number;
}
export interface XRocketPage<T> {
    items: T[];
    pagination: {
        total: number;
        next: string | null;
    };
}
/** Payment object returned by GET /api/v1/invoice/payments and payment webhooks. */
export interface XRocketPayment {
    id?: string;
    status: string;
    finalizedAt?: string | null;
    payAmount: string;
    payCurrency: string;
    receiveAmount: string;
    receiveCurrency: string;
    transactions: XRocketPaymentTransaction[];
}
export interface XRocketPaymentTransaction {
    id: string;
    type: string;
    status: string;
    /** Unknown until the transaction has an amount. */
    payAmount?: string | null;
    /** Unknown until the transaction has a currency. */
    payCurrency?: string | null;
    createdAt: string;
    finalizedAt?: string | null;
    tx?: {
        network: string;
        txHash: string;
        amount: string;
        currency: string;
        status: string;
    };
    payer?: {
        email?: string;
        telegramId?: string;
        telegramUsername?: string;
    };
}
export interface XRocketInvoicePaymentListQuery {
    cursor?: string;
    limit?: number;
}
/** Invoice payment list pagination has only `next` (no total). */
export interface XRocketInvoicePaymentPage {
    items: XRocketPayment[];
    pagination: {
        next: string | null;
    };
}
export interface XRocketInvoicePaymentAddressRequest {
    payNetwork: string;
}
export type XRocketCreateInvoicePaymentAddressRequest = XRocketInvoiceIdentifier & XRocketInvoicePaymentAddressRequest;
export interface XRocketInvoicePaymentAddress {
    address: string;
    payCurrency: string;
    payNetwork: string;
    expiresAt: string;
    minAmount?: string;
}
/** A server-side quote input. RUB per ONE unit of the selected asset, not the inverse. */
export interface XRocketRubQuoteRequest {
    rubAmount: string;
    currency: string;
    rubPerAsset: string;
    assetDecimals: number;
}
export interface XRocketRubQuote extends XRocketRubQuoteRequest {
    priceAmount: string;
}
export interface XRocketCreateRubInvoiceRequest extends XRocketRubQuoteRequest {
    clientInvoiceId: string;
    description?: string;
    expiresIn?: number;
    callback?: XRocketInvoiceCallback;
    url?: XRocketInvoiceUrls;
    customer?: XRocketInvoiceCustomer;
}
export interface XRocketRubInvoiceResult {
    quote: XRocketRubQuote;
    invoice: XRocketInvoice;
}
export interface XRocketExpectedFixedInvoice {
    invoiceId: string;
    clientInvoiceId: string;
    priceCurrency: string;
    priceAmount: string;
}
