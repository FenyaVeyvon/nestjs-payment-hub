import { XRocketRubQuote, XRocketRubQuoteRequest } from '../interfaces/invoice.interface';
export declare function compareXRocketAmounts(left: string, right: string): number;
export declare function assertXRocketRubMinimum(amount: string, minimum: number): void;
export declare function calculateXRocketRubQuote(request: XRocketRubQuoteRequest, minimum?: number): XRocketRubQuote;
