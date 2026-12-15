"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.XRocketWebhook = XRocketWebhook;
const common_1 = require("@nestjs/common");
const xrocket_webhook_guard_1 = require("../guards/xrocket-webhook.guard");
function XRocketWebhook() {
    return (0, common_1.applyDecorators)((0, common_1.UseGuards)(xrocket_webhook_guard_1.XRocketWebhookGuard));
}
