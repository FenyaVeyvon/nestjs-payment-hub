import { Injectable } from '@nestjs/common'
import { XRocketHttpClient } from './core/http/xrocket.http-client'
import { XRocketPaymentService } from './payment/payment.service'
import {
	XRocketAppInfo,
	XRocketBalances,
	XRocketCurrency,
	XRocketCurrencyKind,
	XRocketHealth,
	XRocketRate
} from './interfaces/provider.interface'

@Injectable()
export class XRocketProviderService {
	constructor(public readonly payments: XRocketPaymentService, private readonly http: XRocketHttpClient) {}

	get enabled(): boolean { return this.http.enabled }

	getAppInfo(): Promise<XRocketAppInfo> {
		return this.http.request('GET', 'app-info')
	}

	getCryptoCurrencies(): Promise<XRocketCurrency[]> { return this.getCurrencies('crypto') }

	getFiatCurrencies(): Promise<XRocketCurrency[]> { return this.getCurrencies('fiat') }

	getBalances(): Promise<XRocketBalances> { return this.http.request('GET', 'balances') }

	health(): Promise<XRocketHealth> { return this.http.request('GET', '/health', undefined, undefined, false) }

	getCurrencies(kind?: XRocketCurrencyKind): Promise<XRocketCurrency[]> {
		return this.http.request('GET', 'currencies', { kind }, undefined, false)
	}

	/** `base` defaults to USD on the provider when omitted; `assets` are currency codes, not networks. */
	getRates(base?: string, assets?: string[]): Promise<XRocketRate[]> {
		return this.http.request('GET', 'rates', { base, assets }, undefined, false)
	}
}
