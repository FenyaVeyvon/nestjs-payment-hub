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
exports.XRocketWebhookGuard = void 0;
exports.verifyXRocketSignature = verifyXRocketSignature;
const common_1 = require("@nestjs/common");
const crypto_1 = require("crypto");
const interfaces_1 = require("../../../../common/interfaces");
function verifyXRocketSignature(rawBody, headers, secret, now = Date.now(), toleranceMs = 300000) {
    const signature = headers.signature;
    const timestamp = headers['signature-timestamp'];
    if (!secret || !Buffer.isBuffer(rawBody) || headers['signature-version'] !== 'v1')
        return false;
    if (typeof timestamp !== 'string' || !/^\d{13}$/.test(timestamp))
        return false;
    if (!Number.isSafeInteger(now) || !Number.isSafeInteger(toleranceMs) || toleranceMs <= 0 ||
        Math.abs(now - Number(timestamp)) > toleranceMs)
        return false;
    if (typeof signature !== 'string' || !/^[a-fA-F0-9]{64}$/.test(signature))
        return false;
    const expected = (0, crypto_1.createHmac)('sha256', secret).update(timestamp + '.').update(rawBody).digest();
    return (0, crypto_1.timingSafeEqual)(expected, Buffer.from(signature, 'hex'));
}
let XRocketWebhookGuard = class XRocketWebhookGuard {
    constructor(hub) {
        this.hub = hub;
    }
    canActivate(context) {
        var _a, _b, _c;
        const request = context.switchToHttp().getRequest();
        const cfg = this.hub.xrocket;
        const token = ((_a = cfg === null || cfg === void 0 ? void 0 : cfg.webhookToken) === null || _a === void 0 ? void 0 : _a.trim())
            ? cfg.webhookToken
            : ((_b = cfg === null || cfg === void 0 ? void 0 : cfg.webhookSecret) === null || _b === void 0 ? void 0 : _b.trim())
                ? cfg.webhookSecret
                : undefined;
        if (!token || !request.rawBody ||
            !verifyXRocketSignature(request.rawBody, request.headers, token, Date.now(), (_c = cfg === null || cfg === void 0 ? void 0 : cfg.webhookToleranceMs) !== null && _c !== void 0 ? _c : 300000)) {
            throw new common_1.UnauthorizedException('Invalid xRocket webhook signature');
        }
        return true;
    }
};
exports.XRocketWebhookGuard = XRocketWebhookGuard;
exports.XRocketWebhookGuard = XRocketWebhookGuard = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)(interfaces_1.PaymentHubOptionsSymbol)),
    __metadata("design:paramtypes", [Object])
], XRocketWebhookGuard);
