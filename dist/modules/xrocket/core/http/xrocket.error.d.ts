/** RFC 9457 Problem Details body returned by the Pay API. */
export interface XRocketApiProblem {
    type?: string;
    title?: string;
    status?: number;
    detail?: string;
    instance?: string;
    kind?: string;
    info?: unknown;
    [key: string]: unknown;
}
export declare class XRocketApiError extends Error {
    readonly status: number;
    readonly problem: XRocketApiProblem;
    readonly retryAfter?: string;
    constructor(status: number, problem: XRocketApiProblem, retryAfter?: string);
}
