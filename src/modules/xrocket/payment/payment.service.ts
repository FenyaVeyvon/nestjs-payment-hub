import { Inject, Injectable } from '@nestjs/common'
import { PaymentHubModuleOptions, PaymentHubOptionsSymbol } from '../../../common/interfaces'
import { XRocketHttpClient } from '../core/http/xrocket.http-client'
import { XRocketCreateInvoiceRequest, XRocketInvoice, XRocketInvoiceIdentifier, XRocketInvoiceListQuery, XRocketPage, XRocketPayment, XRocketCreateRubInvoiceRequest, XRocketRubInvoiceResult, XRocketRubQuoteRequest } from './interfaces/invoice.interface'

import { calculateXRocketRubQuote, assertXRocketRubMinimum } from './utils/rub-quote.util'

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
		if (cfg?.allowedCurrencies && !cfg.allowedCurrencies.includes(request.priceCurrency)) throw new Error('Currency is not enabled for this merchant')
		if (request.priceCurrency === 'RUB') {
			if (!/^\d+(\.\d{1,2})?$/.test(request.priceAmount)) throw new Error('RUB allows up to two decimal places')
			assertXRocketRubMinimum(request.priceAmount, cfg?.minimumRubAmount ?? 0)
		}
		const callback = { ...(cfg?.callbackUrl ? { callbackUrl: cfg.callbackUrl } : {}), ...request.callback }
		return this.http.request('POST', 'invoices', undefined, {
			...request,
			...(Object.keys(callback).length ? { callback } : {})
		})
	}

	/** Rates must come from a trusted backend source, never the player's request body. */
	quoteRub(request: XRocketRubQuoteRequest) {
		const cfg = this.hub.xrocket
		if (!cfg) throw new Error('[PaymentHub] xRocket Pay is not configured')
		if (cfg.allowedCurrencies && !cfg.allowedCurrencies.includes(request.currency)) throw new Error('Currency is not enabled for this merchant')
		return calculateXRocketRubQuote(request, cfg.minimumRubAmount ?? 0)
	}

	async createRubInvoice(request: XRocketCreateRubInvoiceRequest): Promise<XRocketRubInvoiceResult> {
		const { rubAmount, currency, rubPerAsset, assetDecimals, ...invoiceRequest } = request
		const quote = this.quoteRub({ rubAmount, currency, rubPerAsset, assetDecimals })
		const invoice = await this.createInvoice({
			...invoiceRequest,
			priceCurrency: quote.currency,
			priceAmount: quote.priceAmount,
			payCurrencies: [quote.currency]
		})
		return { quote, invoice }
	}

	/** For direct on-chain checkout. DTO fields must follow the current provider OpenAPI. */
	createPaymentAddress<T = unknown>(request: Record<string, unknown>): Promise<T> {
		return this.http.request('POST', 'invoices/payments/address', undefined, request)
	}

	getInvoice(identifier: XRocketInvoiceIdentifier): Promise<XRocketInvoice> {
		return this.http.request('GET', 'invoice', { ...identifier })
	}

	getInvoices(query: XRocketInvoiceListQuery = {}): Promise<XRocketPage<XRocketInvoice>> {
		return this.http.request('GET', 'invoices', { ...query })
	}

	getInvoicePayments<T = unknown>(invoiceId: string): Promise<T> {
		// The API returns payment data for reconciliation; keep the outer shape opaque until verified against testnet.
		return this.http.request('GET', 'invoice/payments', { invoiceId })
	}

	deleteInvoice(identifier: XRocketInvoiceIdentifier): Promise<unknown> {
		return this.http.request('DELETE', 'invoice', { ...identifier })
	}
}
