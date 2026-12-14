# xRocket Pay (Current API)

This provider is optional; existing YooKassa, Crypto Pay and T-Bank settings are unchanged. Add this to the existing PaymentHubModule.forRoot or forRootAsync options:

```ts
xrocket: {
  apiToken: process.env.XROCKET_API_TOKEN!,
  webhookToken: process.env.XROCKET_WEBHOOK_TOKEN!,
  callbackUrl: process.env.XROCKET_WEBHOOK_URL,
  testnet: true,
  minimumRubAmount: 150
}
```

The minimum is a local business rule, not a confirmed xRocket limit. The library can calculate an exact RUB quote from an explicitly supplied backend-trusted rate (RUB per one asset unit). It does not claim that RUB/card/SBP checkout is available. Query supported currencies, obtain a server-side quote if using USDT, and enforce your RUB minimum on the original order before conversion. Use exact decimal arithmetic and persist the quote, currency, amount and unique local order ID. Never accept amount/currency from an untrusted callback or redirect.

Create fixed-amount invoices via `paymentHub.xrocket.payments.createInvoice({clientInvoiceId: order.id, priceCurrency: order.invoiceCurrency, priceAmount: order.invoiceAmount, expiresIn: 900000})`. Redirect to `invoice.links.telegramBotLink`. Persist the returned invoice ID. Other link fields are not currently populated. On duplicate client ID or uncertain network result, read the existing invoice by clientInvoiceId rather than generate a new ID.

In Nest bootstrap enable raw body: `NestFactory.create(AppModule, { rawBody: true })`. In your controller use `@Post('xrocket')`, `@HttpCode(200)` and `@XRocketWebhook()`. The guard verifies the separate webhook token, exact raw bytes, signature version and timestamp. Persist incoming events before acknowledging; deduplicate by top-level event ID and ensure a unique ledger credit per fixed invoice ID. Only credit verified settled payments after matching the stored invoice ID, price currency and amount using provider payment data. The invoice-paid status event alone is not a second credit. A redirect is not proof of payment. Treat unknown events as non-crediting. Reconcile missed events and expiry with the REST methods. Storage and ledger transactions belong in the consuming app, not this transport library.

Create an app in @xRocket / Pay API, set API Version to Current, issue the API token and copy the separate Webhook Token. Configure the HTTPS webhook URL in the app or callback. Start with testnet. Do not commit credentials.

References:
- https://docs.xrocket.exchange/api/pay/pay-api-overview
- https://docs.xrocket.exchange/api/pay/webhooks/signature
- https://docs.xrocket.exchange/api/pay/webhooks/invoice

Build and run tests before publishing: npm ci && npm run test:xrocket. This branch contains source changes, not regenerated dist or a published npm release.

## Currency selection and RUB quotes

Call `getCryptoCurrencies()` or `getFiatCurrencies()` and `getRates('RUB', ['USDT', 'TON'])`. The current API supports one currency per invoice. The consuming backend must normalize provider currency/rate objects, check the selected asset is actually supported, and obtain its precision and a fresh trusted RUB-per-asset rate. The REST response DTO details were not available from the directly accessible official reference; the transport returns unknown for these shapes rather than inventing fields. Validate them against the live API before deployment.

```ts
const rocket = paymentHub.xrocket
if (!rocket?.enabled) throw new Error('xRocket unavailable')
const quote = rocket.payments.quoteRub({
  rubAmount: '150.00',
  currency: 'USDT',
  rubPerAsset: trustedRate, // string from backend, not frontend
  assetDecimals: trustedPrecision
})
// Store quote and unique order ID first.
const { invoice } = await rocket.payments.createRubInvoice({
  ...quote,
  clientInvoiceId: order.id,
  expiresIn: 900000
})
// Store invoice.id and use invoice.links.telegramBotLink.
```

When a request may have succeeded but its response was lost, look up the same clientInvoiceId instead of recreating with a new one. Persist a quote once and reuse it for that order. The helper rounds up to the selected precision; the payment provider may also impose asset-specific limits. Configure allowedCurrencies if needed. Do not expose the generic API DTO or callback URL directly to clients.

`getBalances()`, `health()` and `createPaymentAddress()` expose further documented endpoints. The address operation is a low-level passthrough until its request and response DTOs are verified against live OpenAPI; it is not required for Telegram checkout.

`isXRocketPaidFixedInvoice(event, expected)` validates a signed, finalized payment against the stored fixed-price order. It does not deduplicate or credit funds; use your database transaction and unique invoice/event constraints. Do not credit on invoice status events alone. Fees may reduce receiveAmount, which is not the payer's gross amount.
