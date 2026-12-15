"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.XRocketApiError = void 0;
class XRocketApiError extends Error {
    constructor(status, problem, retryAfter) {
        super('[xRocket Pay] HTTP ' + status + (problem.type ? ' ' + problem.type : ''));
        this.status = status;
        this.problem = problem;
        this.retryAfter = retryAfter;
        this.name = 'XRocketApiError';
    }
}
exports.XRocketApiError = XRocketApiError;
