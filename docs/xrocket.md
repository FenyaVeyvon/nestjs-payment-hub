# xRocket Pay (Current API)

The xRocket provider is optional; existing YooKassa, Crypto Pay and T-Bank settings are unchanged. Delivery was checked against the official Pay API overview, webhook pages and the live OpenAPI at `https://pay.api.xrocket.exchange/api/docs-json` (the JSON is also at `/api/docs-json` on testnet). The library exposes the invoice, currency/rate, app-info, balance and health endpoints; cheques, payouts, withdrawals and swaps are intentionally out of scope.

## Setup

Add the provider to the existing `PaymentHubModule.forRoot` or `forRootAsync` options:

```ts
xrocket: {
  apiToken: process.env.XROCKET_API_TOKEN!,
  webhookToken: process.env.XROCKET_WEBHOOK_TOKEN!,
  callbackUrl: process.env.XROCKET_WEBHOOK_URL,
  testnet: true,
  minimumRubAmount: 100
}
```

`forRoot` instantiates only providers whose options are present, so `forRoot({})` is safe. `forRootAsync` has to select modules before its options factory runs: pass `enabledProviders: ['xrocket']` when only xRocket is configured (the default includes YooKassa, Crypto Pay and T-Bank as well):

```ts
PaymentHubModule.forRootAsync({
  enabledProviders: ['xrocket'],
  inject: [AppConfig],
  useFactory: (config: AppConfig) => ({ xrocket: { /* ... */ } })
})
```

Create an app in @xRocket → Pay API, switch the app to API Version **Current**, issue the **API Token** for REST calls, and copy the separate **Webhook Token/Secret** for signatures. They are not interchangeable; a new API token immediately revokes the previous one. Start with testnet and never commit either value.

- Base URLs: `https://pay.api.xrocket.exchange` (production), `https://pay.api.testnet.xrocket.exchange` (testnet).
- REST sends `Authorization: Bearer <apiToken>`; only `GET /health`, `GET /api/v1/currencies` and `GET /api/v1/rates` work without it. `getRates()` still sends the token when configured.
- Successful create calls answer `201`; the client accepts any `2xx` instead of checking for exactly `200`.
- `minimumRubAmount` is a local business rule, not a confirmed xRocket limit.
- The xRocket HTTP client uses global `fetch`, so run it on Node.js 18+ (the Crypto Pay client has the same requirement).

## Invoices

Amounts in the Pay API are decimal **strings**, never JSON numbers. Use `paymentHub.xrocket.payments`:

```ts
const invoice = await paymentHub.xrocket.payments.createInvoice({
  clientInvoiceId: order.id,
  priceCurrency: order.invoiceCurrency,
  priceAmount: order.invoiceAmount,
  payCurrencies: [order.invoiceCurrency],
  expiresIn: 900000, // milliseconds; 0 means never expires
  description: 'Premium plan'
})
// Persist invoice.id and invoice.clientInvoiceId before redirecting.
// The payer must be sent to invoice.links.telegramBotLink.
```

The convenience method creates **fixed-amount** invoices. It always requires `priceAmount` and does not expose the API's open-amount `minPayment` mode. `payCurrencies`, when supplied, must contain exactly one code equal to `priceCurrency`; multi-currency invoices are not implemented by xRocket yet. For a fixed invoice that will be credited with `isXRocketPaidFixedInvoice`, use a crypto-priced invoice (for example USDT) and set `payCurrencies` to that same currency. `payoutCurrency`, `numPayments`, `data` and `platformId` are passed through when supplied. Only `telegramBotLink` is populated today; do not depend on `telegramMiniAppLink` or `webLink`.

- `clientInvoiceId` is the idempotency key. A duplicate create returns the problem type `/api/problems/client_id_already_taken`. Do not generate a new ID on a duplicate or an uncertain network result: read the existing invoice with `getInvoice({ clientInvoiceId })`. The same applies after a timeout, because a timeout does not prove the request failed.
- `expiresIn` is in **milliseconds**; expiry is never sent as a webhook. Poll `getInvoice`/`getInvoices` and compare `expiresAt`.
- The per-invoice `callback.callbackUrl` overrides the application-level webhook URL. `callback.payload` is echoed back in `data.invoice.callback.payload`. An empty callback URL is not a valid override.
- `createInvoice` applies an optional local `allowedCurrencies` allowlist. Compare against the exact codes returned by `getCurrencies` (crypto codes are uppercase, fiat codes are returned lowercase). For an invoice priced in RUB (`RUB` or `rub`), the local minimum and two-decimal rule are enforced case-insensitively.

Other invoice methods:

```ts
await payments.getInvoice({ invoiceId })            // or { clientInvoiceId }
await payments.getInvoices({ status: 'paid', cursor, limit: 100, ids: ['...'] })
await payments.getInvoicePayments({ clientInvoiceId: order.id }, { cursor, limit: 100 })
await payments.deleteInvoice({ invoiceId })
```

`getInvoicePayments` (added with the current API) accepts either identifier and `cursor`/`limit`. Its response is `{ items, pagination: { next } }`; the items use the same `InvoicePaymentDto` shape as the `payment_status_changed` webhook. Use it to reconcile missed events. The invoice list uses `{ items, pagination: { total, next } }`.

For direct on-chain checkout, `createPaymentAddress` sends the identifier as a **query parameter** (required by the API) and only `payNetwork` in the body:

```ts
const address = await payments.createPaymentAddress({
  invoiceId: invoice.id, // or clientInvoiceId
  payNetwork: 'TON'
})
// { address, payCurrency, payNetwork, expiresAt, minAmount? }
```

## Currency selection and RUB quotes

Use the typed transport methods to discover what is actually supported:

```ts
const crypto = await paymentHub.xrocket.getCryptoCurrencies()
const fiat = await paymentHub.xrocket.getFiatCurrencies()
const rates = await paymentHub.xrocket.getRates('RUB', ['USDT'])
// rates: [{ currency: 'USDT', rate: '<RUB per 1 USDT>' }]
```

- `getCurrencies(kind?)` returns `{ code, title, kind, networks }[]`. `networks` are network codes; an **asset code** such as `USDT` is what goes into `getRates(..., assets)`. Do not pass a network such as `TON` as an asset unless `getCryptoCurrencies()` actually lists it as a currency.
- `getRates(base?, assets?)`: `base` defaults to USD on the provider when omitted, and omitting `assets` returns every supported asset. When `assets` is supplied it is serialized as the API's comma-separated form. A returned `rate` is the amount of `base` per **one unit of the asset**; it can be `"0"` when no rate is available, so the quote helper rejects non-positive rates.
- The `/currencies` DTO does **not** expose asset precision/decimals. Supply `assetDecimals` and `rubPerAsset` from backend configuration or another trusted source, never from a client request or redirect.
- Fiat codes returned by `/currencies` are lowercase (for example `rub`); use the exact code when filtering or allowlisting. The provider accepts uppercase fiat bases such as `RUB` in practice.

The library can calculate an exact RUB quote for a crypto-priced invoice but does **not** claim that RUB/card/SBP checkout is available. Query supported currencies, obtain a fresh trusted RUB-per-asset rate, enforce the RUB minimum on the original order, and use exact decimal arithmetic:

```ts
const rocket = paymentHub.xrocket
if (!rocket?.enabled) throw new Error('xRocket unavailable')
const quote = rocket.payments.quoteRub({
  rubAmount: '100.00',
  currency: 'USDT',
  rubPerAsset: trustedRate, // RUB per ONE USDT unit, from backend
  assetDecimals: trustedPrecision // not provided by /currencies
})
// Persist quote and the unique order ID first.
const { invoice } = await rocket.payments.createRubInvoice({
  ...quote,
  clientInvoiceId: order.id,
  expiresIn: 900000
})
```

`calculateXRocketRubQuote` rounds **up** to the supplied asset precision; `createRubInvoice` sets `priceCurrency`/`priceAmount` to that result, sets `payCurrencies` to the selected currency, and enforces the local RUB minimum on the original order. A quote is a snapshot: persist it once and reuse it for the order instead of re-quoting on retries. The provider can still reject amounts outside an asset's own limits.

## 100 RUB top-up flow (app-side)

The library deliberately does **not** store users, orders or balances. For a site where a player tops up 100 RUB and pays in crypto:

1. Configure `minimumRubAmount: 100`. The player's requested RUB amount is still validated server-side; never take it from a callback or redirect.
2. In the top-up endpoint create a unique order, load a trusted rate (`getRates('RUB', ['USDT'])`), calculate `quoteRub({ rubAmount: '100.00', ... })`, persist the quote and invoice data, then call `createRubInvoice`. Return `invoice.links.telegramBotLink` to the player.
3. The player pays the crypto amount shown by xRocket. The site credits **100 RUB** to the player's balance; xRocket answers with the signed `payment_status_changed` webhook. The crypto you receive is the invoice price minus xRocket's fee (`payment.receiveAmount`), not necessarily the full gross `payAmount`.
4. In the webhook handler (protected by `@XRocketWebhook()`), persist/deduplicate the event, load the stored order, verify it with `isXRocketPaidFixedInvoice(event, expected)`, and credit the balance exactly once inside your database transaction (unique constraint on the invoice/payment/order ID).
5. If the webhook was missed, call `getInvoice`/`getInvoicePayments` and apply the same idempotent credit. A timeout, a duplicate create or a redirect is never proof of payment by itself.

## Webhooks

Enable raw bodies in the Nest bootstrap:

```ts
const app = await NestFactory.create(AppModule, { rawBody: true })
```

Then expose a `POST` route with `@HttpCode(200)` and `@XRocketWebhook()`:

```ts
@Post('xrocket')
@HttpCode(200)
@XRocketWebhook()
handle(@Body() event: XRocketWebhookEvent) {
  // raw signature has already been verified by XRocketWebhookGuard
}
```

The guard verifies the separate webhook token against the exact raw bytes using `HMAC-SHA256("<Signature-Timestamp>.<rawBody>")`, rejects a `Signature-Version` other than `v1`, and enforces the replay window (`webhookToleranceMs`, default 5 minutes). If raw bodies are not enabled, every webhook is rejected. The signature is checked before the handler runs; do not re-serialize JSON before verification.

The signed envelope is `{ id, type, timestamp, data }`. For `type: "invoice"`:

- `data.event === "invoice_status_changed"` with `data.invoice.status === "paid"` marks the invoice complete.
- `data.event === "payment_status_changed"` carries `data.payment`. Credit a payment only when `data.payment.status === "paid"` (and, per the provider docs, `data.payment.finalizedAt !== null`). When a payment completes an invoice, **both** events are emitted, and order is not guaranteed. The invoice status event alone is not a second credit.
- Expiry produces **no** webhook. Reconcile period expired invoices through the REST endpoints.
- New event names, invoice/payment statuses and transaction types are open enums. Compare exactly and ignore unknown values.

Recommended idempotency: persist the event and deduplicate on the top-level `id` (stable across retries of one delivery). Because the two invoice events for one completion have different top-level IDs, also enforce a **unique ledger credit per invoice/payment** in your database. Respond `200` only after the event is safely stored; the delivery timeout is 10 seconds, failed deliveries retry with backoff for up to about 3 days, and app-level delivery pauses after a permanent failure.

`isXRocketPaidFixedInvoice(event, expected)` is a pure check, not a ledger operation. It accepts only a `payment_status_changed` event with `payment.status === "paid"`, a parseable `finalizedAt`, matching stored invoice ID, client invoice ID, price currency and price amount, and a gross `payAmount` at least the expected price. It also requires `payCurrency` and `receiveCurrency` to equal the stored `priceCurrency`, so it is intended for same-currency fixed crypto invoices (the shape produced by `createRubInvoice`), not fiat-priced/cross-currency payments. Callers still verify the signature, deduplicate, and credit inside a transaction. `receiveAmount` is net after provider fees and is not the payer's gross amount.

A redirect is not proof of payment. Do not trust webhook fields or redirects for amount/currency; compare against your stored order.

## Errors, limits and verification

- Errors follow RFC 9457 Problem Details. `XRocketApiError` exposes `status`, the parsed `problem` (`type`, `title`, `status`, `detail`, `instance`, `kind`, optional `info`) and `retryAfter` from a `429`. Branch on `problem.type` for known cases and on `problem.kind` as a stable fallback; keys are open enums.
- Rate limit: 120 requests per rolling 60 seconds per caller IP **per endpoint**. A `429` carries `Retry-After` in seconds; pause at least that long and use exponential backoff with jitter. The client does not retry automatically, and a retry of a create must reuse the same `clientInvoiceId` so a duplicate cannot create a second invoice.
- `getAppInfo()` returns the app (including `feePercents`), `getBalances()` returns `{ balances: [{ asset, balance, available, holds }] }`, and `health()` calls `GET /health` without authorization. The current live `/health` response is `{ status: "ok" }`.

Build and run the tests before publishing:

```bash
npm ci && npm run test:xrocket
```

References:

- https://docs.xrocket.exchange/api/pay/pay-api-overview
- https://docs.xrocket.exchange/api/pay/webhooks
- https://docs.xrocket.exchange/api/pay/webhooks/signature
- https://docs.xrocket.exchange/api/pay/webhooks/invoice
- https://docs.xrocket.exchange/api/pay/webhooks/delivery
- https://pay.api.xrocket.exchange/api/docs-json
