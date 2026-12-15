"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.compareXRocketAmounts = compareXRocketAmounts;
exports.assertXRocketRubMinimum = assertXRocketRubMinimum;
exports.calculateXRocketRubQuote = calculateXRocketRubQuote;
function decimal(value) {
    if (typeof value !== 'string' || value.length > 100 || !/^\d+(\.\d+)?$/.test(value)) {
        throw new Error('Expected a non-negative decimal string');
    }
    const [whole, fraction = ''] = value.split('.');
    return { digits: BigInt(whole + fraction), scale: fraction.length };
}
function pow10(scale) {
    return BigInt('1' + '0'.repeat(scale));
}
function compareXRocketAmounts(left, right) {
    const a = decimal(left), b = decimal(right);
    const x = a.digits * pow10(b.scale), y = b.digits * pow10(a.scale);
    return x < y ? -1 : x > y ? 1 : 0;
}
function assertXRocketRubMinimum(amount, minimum) {
    if (!/^\d+(\.\d{1,2})?$/.test(amount) || typeof amount !== 'string' ||
        compareXRocketAmounts(amount, '0') <= 0)
        throw new Error('Invalid RUB amount');
    if (!Number.isSafeInteger(minimum) || minimum < 0)
        throw new Error('Invalid minimumRubAmount');
    if (compareXRocketAmounts(amount, String(minimum)) < 0)
        throw new Error('Minimum RUB invoice amount is ' + minimum);
}
function calculateXRocketRubQuote(request, minimum = 0) {
    assertXRocketRubMinimum(request.rubAmount, minimum);
    if (typeof request.currency !== 'string' || !request.currency.trim())
        throw new Error('Currency is required');
    const precision = request.assetDecimals;
    if (!Number.isInteger(precision) || precision < 0 || precision > 30)
        throw new Error('Invalid asset decimals');
    const amount = decimal(request.rubAmount);
    const rate = decimal(request.rubPerAsset);
    if (rate.digits <= BigInt(0))
        throw new Error('Rate must be positive');
    // RUB / (RUB per asset), rounded upward to an asset minor unit.
    const numerator = amount.digits * pow10(rate.scale + precision);
    const denominator = rate.digits * pow10(amount.scale);
    const units = (numerator + denominator - BigInt(1)) / denominator;
    const raw = units.toString().padStart(precision + 1, '0');
    const priceAmount = precision ? raw.slice(0, -precision) + '.' + raw.slice(-precision) : raw;
    return Object.assign(Object.assign({}, request), { priceAmount });
}
