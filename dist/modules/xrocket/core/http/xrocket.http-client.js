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
Object.defineProperty(exports, "__esModule", { value: true });
exports.XRocketHttpClient = void 0;
const common_1 = require("@nestjs/common");
const interfaces_1 = require("../../../../common/interfaces");
const xrocket_error_1 = require("./xrocket.error");
let XRocketHttpClient = class XRocketHttpClient {
    constructor(hub) {
        this.hub = hub;
    }
    get enabled() {
        var _a, _b;
        return Boolean((_b = (_a = this.hub.xrocket) === null || _a === void 0 ? void 0 : _a.apiToken) === null || _b === void 0 ? void 0 : _b.trim());
    }
    async request(method, path, query, body, authenticated = true) {
        var _a, _b, _c, _d;
        const cfg = this.hub.xrocket;
        if (!cfg || (authenticated && !((_a = cfg.apiToken) === null || _a === void 0 ? void 0 : _a.trim()))) {
            throw new Error('[PaymentHub] xRocket Pay is not configured');
        }
        const base = cfg.testnet ? 'https://pay.api.testnet.xrocket.exchange' : 'https://pay.api.xrocket.exchange';
        const url = new URL(path === '/health' ? path : '/api/v1/' + path, base);
        for (const [key, value] of Object.entries(query !== null && query !== void 0 ? query : {})) {
            if (value === undefined)
                continue;
            if (Array.isArray(value)) {
                if (value.length > 0)
                    url.searchParams.set(key, value.join(','));
            }
            else
                url.searchParams.set(key, String(value));
        }
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), (_b = cfg.timeoutMs) !== null && _b !== void 0 ? _b : 15000);
        try {
            const headers = { Accept: 'application/json' };
            if (authenticated || (path === 'rates' && ((_c = cfg.apiToken) === null || _c === void 0 ? void 0 : _c.trim())))
                headers.Authorization = 'Bearer ' + cfg.apiToken.trim();
            if (body !== undefined)
                headers['Content-Type'] = 'application/json';
            const response = await fetch(url, {
                method, headers, body: body === undefined ? undefined : JSON.stringify(body),
                signal: controller.signal, redirect: 'error'
            });
            const raw = await response.text();
            if (!response.ok) {
                let problem = {};
                try {
                    const parsed = JSON.parse(raw);
                    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed))
                        problem = parsed;
                }
                catch (_e) { }
                throw new xrocket_error_1.XRocketApiError(response.status, problem, (_d = response.headers.get('retry-after')) !== null && _d !== void 0 ? _d : undefined);
            }
            return (raw ? JSON.parse(raw) : undefined);
        }
        finally {
            clearTimeout(timeout);
        }
    }
};
exports.XRocketHttpClient = XRocketHttpClient;
exports.XRocketHttpClient = XRocketHttpClient = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)(interfaces_1.PaymentHubOptionsSymbol)),
    __metadata("design:paramtypes", [Object])
], XRocketHttpClient);
