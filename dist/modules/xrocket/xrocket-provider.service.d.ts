import { XRocketHttpClient } from './core/http/xrocket.http-client';
import { XRocketPaymentService } from './payment/payment.service';
import { XRocketAppInfo, XRocketBalances, XRocketCurrency, XRocketCurrencyKind, XRocketHealth, XRocketRate } from './interfaces/provider.interface';
export declare class XRocketProviderService {
    readonly payments: XRocketPaymentService;
    private readonly http;
    constructor(payments: XRocketPaymentService, http: XRocketHttpClient);
    get enabled(): boolean;
    getAppInfo(): Promise<XRocketAppInfo>;
    getCryptoCurrencies(): Promise<XRocketCurrency[]>;
    getFiatCurrencies(): Promise<XRocketCurrency[]>;
    getBalances(): Promise<XRocketBalances>;
    health(): Promise<XRocketHealth>;
    getCurrencies(kind?: XRocketCurrencyKind): Promise<XRocketCurrency[]>;
    /** `base` defaults to USD on the provider when omitted; `assets` are currency codes, not networks. */
    getRates(base?: string, assets?: string[]): Promise<XRocketRate[]>;
}
