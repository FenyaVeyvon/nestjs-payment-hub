# xRocket Pay (Current API)

This provider is optional; existing YooKassa, Crypto Pay and T-Bank settings are unchanged. Add this to the existing PaymentHubModule.forRoot or forRootAsync options:

```ts
xrocket: {
  apiToken: process.env.XROCKET_API_TOKEN!,
  webhookSecret: process.env.XROCKET_WEBHOOK_SECRET!,
  callbackUrl: process.env.XROCKET_WEBHOOK_URL,
  testnet: true,
  minimumRubAmount: 150
}
```

The minimum is a local business rule, not a confirmed xRocket limit. The library does not automatically convert currencies or claim that RUB/card/SBP checkout is available. Query supported currencies, obtain a server-side quote if using USDT, and enforce your RUB minimum on the original order before conversion. Use exact decimal arithmetic and persist the quote, currency, amount and unique local order ID. Never accept amount/currency from an untrusted callback or redirect.

Create fixed-amount invoices via `paymentHub.xrocket.payments.createInvoice({clientInvoiceId: order.id, priceCurrency: order.invoiceCurrency, priceAmount: order.invoiceAmount, expiresIn: 900000})`. Redirect to `invoice.links.telegramBotLink`. Persist the returned invoice ID. Other link fields are not currently populated. On duplicate client ID or uncertain network result, read the existing invoice by clientInvoiceId rather than generate a new ID.

In Nest bootstrap enable raw body: `NestFactory.create(AppModule, { rawBody: true })`. In your controller use `@Post('xrocket')`, `@HttpCode(200)` and `@XRocketWebhook()`. The guard verifies the separate webhook token, exact raw bytes, signature version and timestamp. Persist incoming events before acknowledging; deduplicate by top-level event ID and ensure a unique ledger credit per fixed invoice ID. Only credit verified settled payments after matching the stored invoice ID, price currency and amount using provider payment data. The invoice-paid status event alone is not a second credit. A redirect is not proof of payment. Treat unknown events as non-crediting. Reconcile missed events and expiry with the REST methods. Storage and ledger transactions belong in the consuming app, not this transport library.

Create an app in @xRocket / Pay API, set API Version to Current, issue the API token and copy the separate Webhook Token. Configure the HTTPS webhook URL in the app or callback. Start with testnet. Do not commit credentials.

References:
- https://docs.xrocket.exchange/api/pay/pay-api-overview
- https://docs.xrocket.exchange/api/pay/webhooks/signature
- https://docs.xrocket.exchange/api/pay/webhooks/invoice

Build before publishing: npm ci && npm run build. This branch contains source changes, not regenerated dist or a published npm release.
