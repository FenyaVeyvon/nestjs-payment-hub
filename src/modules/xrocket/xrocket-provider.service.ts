import { Injectable } from '@nestjs/common'
import { XRocketHttpClient } from './core/http/xrocket.http-client'
import { XRocketPaymentService } from './payment/payment.service'

@Injectable()
export class XRocketProviderService {
	constructor(public readonly payments: XRocketPaymentService, private readonly http: XRocketHttpClient) {}

	get enabled(): boolean { return this.http.enabled }

	getAppInfo(): Promise<{ id: string; name: string }> {
		return this.http.request('GET', 'app-info')
	}

	getCryptoCurrencies(): Promise<unknown[]> { return this.getCurrencies('crypto') }

	getFiatCurrencies(): Promise<unknown[]> { return this.getCurrencies('fiat') }

	getBalances(): Promise<unknown> { return this.http.request('GET', 'balances') }

	health(): Promise<unknown> { return this.http.request('GET', '/health', undefined, undefined, false) }

	getCurrencies(kind?: 'crypto' | 'fiat'): Promise<unknown[]> {
		return this.http.request('GET', 'currencies', { kind }, undefined, false)
	}

	getRates(base: string, assets: string[]): Promise<unknown[]> {
		return this.http.request('GET', 'rates', { base, assets }, undefined, false)
	}
}
