import { Inject, Injectable } from '@nestjs/common'
import { PaymentHubModuleOptions, PaymentHubOptionsSymbol } from '../../../common/interfaces'
import { XRocketHttpClient } from '../core/http/xrocket.http-client'
import {
	XRocketCreateInvoicePaymentAddressRequest,
	XRocketCreateInvoiceRequest,
	XRocketCreateRubInvoiceRequest,
	XRocketInvoice,
	XRocketInvoiceIdentifier,
	XRocketInvoiceListQuery,
	XRocketInvoicePaymentAddress,
	XRocketInvoicePaymentListQuery,
	XRocketInvoicePaymentPage,
	XRocketPage,
	XRocketRubInvoiceResult,
	XRocketRubQuoteRequest
} from './interfaces/invoice.interface'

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
		if (request.expiresIn !== undefined && (!Number.isInteger(request.expiresIn) || request.expiresIn < 0)) {
			throw new Error('expiresIn must be a non-negative integer number of milliseconds')
		}
		const cfg = this.hub.xrocket
		if (cfg?.allowedCurrencies && !cfg.allowedCurrencies.includes(request.priceCurrency)) throw new Error('Currency is not enabled for this merchant')
		// Fiat codes returned by /currencies are lowercase (e.g. "rub"), so compare case-insensitively.
		if (request.priceCurrency.trim().toUpperCase() === 'RUB') {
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

	/**
	 * For direct on-chain checkout. The invoice identifier is a query parameter
	 * (`invoiceId` or `clientInvoiceId`); only `payNetwork` belongs in the body.
	 */
	async createPaymentAddress(request: XRocketCreateInvoicePaymentAddressRequest): Promise<XRocketInvoicePaymentAddress> {
		if (!request.payNetwork?.trim()) throw new Error('payNetwork is required')
		const identifier = 'invoiceId' in request
			? { invoiceId: request.invoiceId }
			: { clientInvoiceId: request.clientInvoiceId }
		return this.http.request('POST', 'invoices/payments/address', identifier, {
			payNetwork: request.payNetwork
		})
	}

	getInvoice(identifier: XRocketInvoiceIdentifier): Promise<XRocketInvoice> {
		return this.http.request('GET', 'invoice', { ...identifier })
	}

	getInvoices(query: XRocketInvoiceListQuery = {}): Promise<XRocketPage<XRocketInvoice>> {
		return this.http.request('GET', 'invoices', { ...query })
	}

	/**
	 * Reconcile payments for one invoice. The API returns the same payment shape
	 * as the payment_status_changed webhook and paginates by `cursor`/`limit`.
	 * A bare string identifier is treated as invoiceId for backward compatibility.
	 */
	getInvoicePayments(
		identifier: XRocketInvoiceIdentifier | string,
		query: XRocketInvoicePaymentListQuery = {}
	): Promise<XRocketInvoicePaymentPage> {
		const ids = typeof identifier === 'string' ? { invoiceId: identifier } : identifier
		return this.http.request('GET', 'invoice/payments', { ...ids, ...query })
	}

	deleteInvoice(identifier: XRocketInvoiceIdentifier): Promise<unknown> {
		return this.http.request('DELETE', 'invoice', { ...identifier })
	}
}
