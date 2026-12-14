import { Inject, Injectable } from '@nestjs/common'
import { PaymentHubModuleOptions, PaymentHubOptionsSymbol } from '../../../common/interfaces'
import { XRocketHttpClient } from '../core/http/xrocket.http-client'
import { XRocketCreateInvoiceRequest, XRocketInvoice, XRocketInvoiceIdentifier, XRocketInvoiceListQuery, XRocketPage, XRocketPayment } from './interfaces/invoice.interface'

@Injectable()
export class XRocketPaymentService {
	constructor(
		private readonly http: XRocketHttpClient,
		@Inject(PaymentHubOptionsSymbol) private readonly hub: PaymentHubModuleOptions
	) {}

	async createInvoice(request: XRocketCreateInvoiceRequest): Promise<XRocketInvoice> {
		if (!request.clientInvoiceId?.trim()) throw new Error('clientInvoiceId is required')
		if (typeof request.priceAmount !== 'string' || !/^\d+(\.\d+)?$/.test(request.priceAmount) || !/[1-9]/.test(request.priceAmount)) {
			throw new Error('priceAmount must be a positive decimal string')
		}
		if (!request.priceCurrency?.trim()) throw new Error('priceCurrency is required')
		if (request.payCurrencies && (request.payCurrencies.length !== 1 || request.payCurrencies[0] !== request.priceCurrency)) {
			throw new Error('Current xRocket Pay supports only the invoice currency')
		}
		const cfg = this.hub.xrocket
		if (request.priceCurrency === 'RUB') {
			if (!/^\d+(\.\d{1,2})?$/.test(request.priceAmount)) throw new Error('RUB allows up to two decimal places')
			const minimum = cfg?.minimumRubAmount
			if (minimum !== undefined) {
				if (!Number.isSafeInteger(minimum) || minimum < 0) throw new Error('minimumRubAmount must be a non-negative integer')
				// Compare the integral part as decimal digits, without floating-point rounding.
				const whole = request.priceAmount.split('.')[0].replace(/^0+(?=\d)/, '')
				const floor = String(minimum)
				if (whole.length < floor.length || (whole.length === floor.length && whole < floor)) {
					throw new Error('Minimum RUB invoice amount is ' + minimum)
				}
			}
		}
		const callback = { ...(cfg?.callbackUrl ? { callbackUrl: cfg.callbackUrl } : {}), ...request.callback }
		return this.http.request('POST', 'invoices', undefined, {
			...request,
			...(Object.keys(callback).length ? { callback } : {})
		})
	}

	getInvoice(identifier: XRocketInvoiceIdentifier): Promise<XRocketInvoice> {
		return this.http.request('GET', 'invoice', { ...identifier })
	}

	getInvoices(query: XRocketInvoiceListQuery = {}): Promise<XRocketPage<XRocketInvoice>> {
		return this.http.request('GET', 'invoices', { ...query })
	}

	getInvoicePayments(invoiceId: string): Promise<unknown> {
		// The API returns payment data for reconciliation; keep the outer shape opaque until verified against testnet.
		return this.http.request('GET', 'invoice/payments', { invoiceId })
	}

	deleteInvoice(identifier: XRocketInvoiceIdentifier): Promise<unknown> {
		return this.http.request('DELETE', 'invoice', { ...identifier })
	}
}
