"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.XRocketModule = void 0;
const common_1 = require("@nestjs/common");
const payment_hub_context_module_1 = require("../../common/payment-hub-context.module");
const xrocket_http_client_1 = require("./core/http/xrocket.http-client");
const payment_service_1 = require("./payment/payment.service");
const xrocket_provider_service_1 = require("./xrocket-provider.service");
const xrocket_webhook_guard_1 = require("./webhook/guards/xrocket-webhook.guard");
let XRocketModule = class XRocketModule {
};
exports.XRocketModule = XRocketModule;
exports.XRocketModule = XRocketModule = __decorate([
    (0, common_1.Module)({
        imports: [payment_hub_context_module_1.PaymentHubContextModule],
        providers: [xrocket_http_client_1.XRocketHttpClient, payment_service_1.XRocketPaymentService, xrocket_provider_service_1.XRocketProviderService, xrocket_webhook_guard_1.XRocketWebhookGuard],
        exports: [xrocket_provider_service_1.XRocketProviderService, payment_service_1.XRocketPaymentService, xrocket_webhook_guard_1.XRocketWebhookGuard]
    })
], XRocketModule);
