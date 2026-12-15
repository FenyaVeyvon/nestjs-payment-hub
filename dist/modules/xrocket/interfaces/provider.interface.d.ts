export type XRocketCurrencyKind = 'crypto' | 'fiat';
export interface XRocketCurrencyNetwork {
    code: string;
}
export interface XRocketCurrency {
    code: string;
    title: string;
    kind: XRocketCurrencyKind;
    networks: XRocketCurrencyNetwork[];
}
export interface XRocketRate {
    currency: string;
    rate: string;
}
export interface XRocketAppInfo {
    id: string;
    name: string;
    feePercents: number;
}
export interface XRocketBalance {
    asset: string;
    balance: string;
    available: string;
    holds: string;
}
export interface XRocketBalances {
    balances: XRocketBalance[];
}
export interface XRocketHealthComponent {
    name: string;
    status: string;
    message?: string;
}
/** The live /health endpoint currently returns only `{ status: "ok" }`. */
export interface XRocketHealth {
    status: 'ok' | 'error' | 'shutting_down' | (string & {});
    info?: XRocketHealthComponent[];
    error?: XRocketHealthComponent[];
    details?: XRocketHealthComponent[];
}
