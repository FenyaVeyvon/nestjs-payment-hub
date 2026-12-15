import { PaymentHubModuleOptions } from '../../../common/interfaces';
import { XRocketHttpClient } from '../core/http/xrocket.http-client';
import { XRocketCreateInvoicePaymentAddressRequest, XRocketCreateInvoiceRequest, XRocketCreateRubInvoiceRequest, XRocketInvoice, XRocketInvoiceIdentifier, XRocketInvoiceListQuery, XRocketInvoicePaymentAddress, XRocketInvoicePaymentListQuery, XRocketInvoicePaymentPage, XRocketPage, XRocketRubInvoiceResult, XRocketRubQuoteRequest } from './interfaces/invoice.interface';
export declare class XRocketPaymentService {
    private readonly http;
    private readonly hub;
    constructor(http: XRocketHttpClient, hub: PaymentHubModuleOptions);
    createInvoice(request: XRocketCreateInvoiceRequest): Promise<XRocketInvoice>;
    /** Rates must come from a trusted backend source, never the player's request body. */
    quoteRub(request: XRocketRubQuoteRequest): import("./interfaces/invoice.interface").XRocketRubQuote;
    createRubInvoice(request: XRocketCreateRubInvoiceRequest): Promise<XRocketRubInvoiceResult>;
    /**
     * For direct on-chain checkout. The invoice identifier is a query parameter
     * (`invoiceId` or `clientInvoiceId`); only `payNetwork` belongs in the body.
     */
    createPaymentAddress(request: XRocketCreateInvoicePaymentAddressRequest): Promise<XRocketInvoicePaymentAddress>;
    getInvoice(identifier: XRocketInvoiceIdentifier): Promise<XRocketInvoice>;
    getInvoices(query?: XRocketInvoiceListQuery): Promise<XRocketPage<XRocketInvoice>>;
    /**
     * Reconcile payments for one invoice. The API returns the same payment shape
     * as the payment_status_changed webhook and paginates by `cursor`/`limit`.
     * A bare string identifier is treated as invoiceId for backward compatibility.
     */
    getInvoicePayments(identifier: XRocketInvoiceIdentifier | string, query?: XRocketInvoicePaymentListQuery): Promise<XRocketInvoicePaymentPage>;
    deleteInvoice(identifier: XRocketInvoiceIdentifier): Promise<unknown>;
}
