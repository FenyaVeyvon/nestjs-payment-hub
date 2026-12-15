import { PaymentHubModuleOptions } from '../../../../common/interfaces';
type Query = Record<string, string | number | string[] | undefined>;
export declare class XRocketHttpClient {
    private readonly hub;
    constructor(hub: PaymentHubModuleOptions);
    get enabled(): boolean;
    request<T>(method: 'GET' | 'POST' | 'DELETE', path: string, query?: Query, body?: unknown, authenticated?: boolean): Promise<T>;
}
export {};
