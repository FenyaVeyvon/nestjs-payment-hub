import { XRocketInvoice, XRocketPayment } from '../../payment/interfaces/invoice.interface';
export interface XRocketWebhookEvent {
    id: string;
    type: string;
    timestamp: string;
    data: unknown;
}
export interface XRocketInvoiceWebhookEvent extends XRocketWebhookEvent {
    type: 'invoice';
    data: {
        event: string;
        invoice: Pick<XRocketInvoice, 'id' | 'status'> & Partial<XRocketInvoice>;
        payment?: XRocketPayment;
    };
}
