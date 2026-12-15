"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var PaymentHubModule_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.PaymentHubModule = void 0;
const common_1 = require("@nestjs/common");
const payment_hub_context_module_1 = require("./common/payment-hub-context.module");
const crypto_1 = require("./modules/crypto");
const tbank_module_1 = require("./modules/tbank/tbank.module");
const yookassa_module_1 = require("./modules/yookassa/yookassa.module");
const xrocket_module_1 = require("./modules/xrocket/xrocket.module");
const payment_hub_service_1 = require("./payment-hub.service");
const providerModules = {
    yookassa: yookassa_module_1.YookassaModule,
    crypto: crypto_1.CryptoModule,
    tbank: tbank_module_1.TbankModule,
    xrocket: xrocket_module_1.XRocketModule
};
const providerNames = Object.keys(providerModules);
let PaymentHubModule = PaymentHubModule_1 = class PaymentHubModule {
    static forRoot(options) {
        // Only instantiate providers that actually have configuration. This keeps
        // `forRoot({})` working and prevents an unrelated provider from making the
        // whole hub un-bootable.
        const selected = providerNames
            .filter((name) => Boolean(options[name]))
            .map((name) => providerModules[name]);
        return {
            module: PaymentHubModule_1,
            imports: [payment_hub_context_module_1.PaymentHubContextModule.forRoot(options), ...selected],
            providers: [payment_hub_service_1.PaymentHubService],
            exports: [payment_hub_service_1.PaymentHubService, ...selected],
            global: true
        };
    }
    static forRootAsync(options) {
        var _a;
        // The options factory has not run yet, so the caller selects modules.
        // Default to every provider to preserve the previous all-in behaviour.
        const selected = ((_a = options.enabledProviders) !== null && _a !== void 0 ? _a : providerNames).map((name) => providerModules[name]);
        return {
            module: PaymentHubModule_1,
            imports: [
                payment_hub_context_module_1.PaymentHubContextModule.forRootAsync(options),
                ...selected
            ],
            providers: [payment_hub_service_1.PaymentHubService],
            exports: [payment_hub_service_1.PaymentHubService, ...selected],
            global: true
        };
    }
};
exports.PaymentHubModule = PaymentHubModule;
exports.PaymentHubModule = PaymentHubModule = PaymentHubModule_1 = __decorate([
    (0, common_1.Global)(),
    (0, common_1.Module)({})
], PaymentHubModule);
