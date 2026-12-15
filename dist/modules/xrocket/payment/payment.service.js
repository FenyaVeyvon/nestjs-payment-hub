"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var __rest = (this && this.__rest) || function (s, e) {
    var t = {};
    for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p) && e.indexOf(p) < 0)
        t[p] = s[p];
    if (s != null && typeof Object.getOwnPropertySymbols === "function")
        for (var i = 0, p = Object.getOwnPropertySymbols(s); i < p.length; i++) {
            if (e.indexOf(p[i]) < 0 && Object.prototype.propertyIsEnumerable.call(s, p[i]))
                t[p[i]] = s[p[i]];
        }
    return t;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.XRocketPaymentService = void 0;
const common_1 = require("@nestjs/common");
const interfaces_1 = require("../../../common/interfaces");
const xrocket_http_client_1 = require("../core/http/xrocket.http-client");
const rub_quote_util_1 = require("./utils/rub-quote.util");
let XRocketPaymentService = class XRocketPaymentService {
    constructor(http, hub) {
        this.http = http;
        this.hub = hub;
    }
    async createInvoice(request) {
        var _a, _b, _c;
        if (!((_a = request.clientInvoiceId) === null || _a === void 0 ? void 0 : _a.trim()))
            throw new Error('clientInvoiceId is required');
        if (typeof request.priceAmount !== 'string' || !/^\d+(\.\d+)?$/.test(request.priceAmount) || !/[1-9]/.test(request.priceAmount)) {
            throw new Error('priceAmount must be a positive decimal string');
        }
        if (!((_b = request.priceCurrency) === null || _b === void 0 ? void 0 : _b.trim()))
            throw new Error('priceCurrency is required');
        if (request.payCurrencies && (request.payCurrencies.length !== 1 || request.payCurrencies[0] !== request.priceCurrency)) {
            throw new Error('Current xRocket Pay supports only the invoice currency');
        }
        if (request.expiresIn !== undefined && (!Number.isInteger(request.expiresIn) || request.expiresIn < 0)) {
            throw new Error('expiresIn must be a non-negative integer number of milliseconds');
        }
        const cfg = this.hub.xrocket;
        if ((cfg === null || cfg === void 0 ? void 0 : cfg.allowedCurrencies) && !cfg.allowedCurrencies.includes(request.priceCurrency))
            throw new Error('Currency is not enabled for this merchant');
        // Fiat codes returned by /currencies are lowercase (e.g. "rub"), so compare case-insensitively.
        if (request.priceCurrency.trim().toUpperCase() === 'RUB') {
            if (!/^\d+(\.\d{1,2})?$/.test(request.priceAmount))
                throw new Error('RUB allows up to two decimal places');
            (0, rub_quote_util_1.assertXRocketRubMinimum)(request.priceAmount, (_c = cfg === null || cfg === void 0 ? void 0 : cfg.minimumRubAmount) !== null && _c !== void 0 ? _c : 0);
        }
        const callback = Object.assign(Object.assign({}, ((cfg === null || cfg === void 0 ? void 0 : cfg.callbackUrl) ? { callbackUrl: cfg.callbackUrl } : {})), request.callback);
        return this.http.request('POST', 'invoices', undefined, Object.assign(Object.assign({}, request), (Object.keys(callback).length ? { callback } : {})));
    }
    /** Rates must come from a trusted backend source, never the player's request body. */
    quoteRub(request) {
        var _a;
        const cfg = this.hub.xrocket;
        if (!cfg)
            throw new Error('[PaymentHub] xRocket Pay is not configured');
        if (cfg.allowedCurrencies && !cfg.allowedCurrencies.includes(request.currency))
            throw new Error('Currency is not enabled for this merchant');
        return (0, rub_quote_util_1.calculateXRocketRubQuote)(request, (_a = cfg.minimumRubAmount) !== null && _a !== void 0 ? _a : 0);
    }
    async createRubInvoice(request) {
        const { rubAmount, currency, rubPerAsset, assetDecimals } = request, invoiceRequest = __rest(request, ["rubAmount", "currency", "rubPerAsset", "assetDecimals"]);
        const quote = this.quoteRub({ rubAmount, currency, rubPerAsset, assetDecimals });
        const invoice = await this.createInvoice(Object.assign(Object.assign({}, invoiceRequest), { priceCurrency: quote.currency, priceAmount: quote.priceAmount, payCurrencies: [quote.currency] }));
        return { quote, invoice };
    }
    /**
     * For direct on-chain checkout. The invoice identifier is a query parameter
     * (`invoiceId` or `clientInvoiceId`); only `payNetwork` belongs in the body.
     */
    async createPaymentAddress(request) {
        var _a;
        if (!((_a = request.payNetwork) === null || _a === void 0 ? void 0 : _a.trim()))
            throw new Error('payNetwork is required');
        const identifier = 'invoiceId' in request
            ? { invoiceId: request.invoiceId }
            : { clientInvoiceId: request.clientInvoiceId };
        return this.http.request('POST', 'invoices/payments/address', identifier, {
            payNetwork: request.payNetwork
        });
    }
    getInvoice(identifier) {
        return this.http.request('GET', 'invoice', Object.assign({}, identifier));
    }
    getInvoices(query = {}) {
        return this.http.request('GET', 'invoices', Object.assign({}, query));
    }
    /**
     * Reconcile payments for one invoice. The API returns the same payment shape
     * as the payment_status_changed webhook and paginates by `cursor`/`limit`.
     * A bare string identifier is treated as invoiceId for backward compatibility.
     */
    getInvoicePayments(identifier, query = {}) {
        const ids = typeof identifier === 'string' ? { invoiceId: identifier } : identifier;
        return this.http.request('GET', 'invoice/payments', Object.assign(Object.assign({}, ids), query));
    }
    deleteInvoice(identifier) {
        return this.http.request('DELETE', 'invoice', Object.assign({}, identifier));
    }
};
exports.XRocketPaymentService = XRocketPaymentService;
exports.XRocketPaymentService = XRocketPaymentService = __decorate([
    (0, common_1.Injectable)(),
    __param(1, (0, common_1.Inject)(interfaces_1.PaymentHubOptionsSymbol)),
    __metadata("design:paramtypes", [xrocket_http_client_1.XRocketHttpClient, Object])
], XRocketPaymentService);
