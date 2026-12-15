const { test } = require('node:test')
const assert = require('node:assert/strict')
const { createHmac } = require('node:crypto')
const { Test } = require('@nestjs/testing')
const { PaymentHubModule, PaymentHubService } = require('../dist')
const {
  calculateXRocketRubQuote,
  isXRocketPaidFixedInvoice,
  verifyXRocketSignature,
  XRocketProviderService,
  XRocketWebhookGuard
} = require('../dist/modules/xrocket')
const { XRocketHttpClient } = require('../dist/modules/xrocket/core/http/xrocket.http-client')
const { XRocketPaymentService } = require('../dist/modules/xrocket/payment/payment.service')

test('RUB quote uses exact decimal arithmetic and rounds up', () => {
  const request = { rubAmount: '150', currency: 'USDT', rubPerAsset: '90', assetDecimals: 6 }
  assert.equal(calculateXRocketRubQuote(request, 150).priceAmount, '1.666667')
  assert.throws(() => calculateXRocketRubQuote({ ...request, rubAmount: '149.99' }, 150))
  assert.throws(() => calculateXRocketRubQuote({ ...request, rubPerAsset: '0' }, 150))
})
test('webhook signature must cover the raw body and timestamp', () => {
  const raw = Buffer.from('{"id":"test", "type":"invoice"}')
  const now = 1761724800123
  const headers = { signature: createHmac('sha256','test').update(now+'.').update(raw).digest('hex'),
    'signature-version':'v1', 'signature-timestamp':String(now) }
  assert.equal(verifyXRocketSignature(raw,headers,'test',now),true)
  assert.equal(verifyXRocketSignature(Buffer.from('{}'),headers,'test',now),false)
  assert.equal(verifyXRocketSignature(raw,headers,'test',now+300001),false)
})
test('webhook guard accepts a valid signature and falls back to the deprecated secret only when needed', () => {
  const now = Date.now()
  const raw = Buffer.from('{"id":"x"}')
  const headers = {
    signature: createHmac('sha256','hook').update(now+'.').update(raw).digest('hex'),
    'signature-version':'v1',
    'signature-timestamp':String(now)
  }
  const guard = new XRocketWebhookGuard({ xrocket:{ webhookToken:'hook' } })
  const context = (rawBody, h = headers) => ({
    switchToHttp: () => ({ getRequest: () => ({ rawBody, headers: h }) })
  })
  assert.equal(guard.canActivate(context(raw)), true)
  assert.throws(() => guard.canActivate(context(Buffer.from('{}'))), /Invalid xRocket webhook signature/)
  assert.throws(() => guard.canActivate(context(undefined)), /Invalid xRocket webhook signature/)
  const fallbackGuard = new XRocketWebhookGuard({ xrocket:{ webhookToken:'   ', webhookSecret:'hook' } })
  assert.equal(fallbackGuard.canActivate(context(raw)), true)
})
test('only finalized matching payments qualify for fixed order credit', () => {
  const expected = { invoiceId:'i', clientInvoiceId:'o', priceCurrency:'USDT',priceAmount:'1.50' }
  const event = { type:'invoice', data:{event:'payment_status_changed',invoice:{id:'i',clientInvoiceId:'o',priceCurrency:'USDT',priceAmount:'1.5'},payment:{status:'paid',finalizedAt:'2026-01-01T00:00:00Z',payAmount:'1.5',payCurrency:'USDT',receiveCurrency:'USDT'}} }
  assert.equal(isXRocketPaidFixedInvoice(event,expected),true)
  assert.equal(isXRocketPaidFixedInvoice(event,{...expected,priceAmount:'2'}),false)
  assert.equal(isXRocketPaidFixedInvoice(event,{...expected,clientInvoiceId:'other'}),false)
  event.data.event='invoice_status_changed'
  assert.equal(isXRocketPaidFixedInvoice(event,expected),false)
})
test('HTTP request uses Current API, Bearer and comma-separated assets', async () => {
  const original = global.fetch
  const calls = []
  global.fetch = async (url, init) => { calls.push({url,init}); return new Response(JSON.stringify({id:'i'}), {status:200}) }
  try {
    const options = { xrocket:{ apiToken:'mock',minimumRubAmount:150,testnet:true,allowedCurrencies:['USDT'] } }
    const http = new XRocketHttpClient(options)
    const payments = new XRocketPaymentService(http,options)
    await http.request('GET','rates',{base:'RUB',assets:['USDT','BTC']},undefined,false)
    assert.equal(calls[0].url.searchParams.get('assets'),'USDT,BTC')
    await payments.createRubInvoice({clientInvoiceId:'o',rubAmount:'150',currency:'USDT',rubPerAsset:'90',assetDecimals:6})
    assert.equal(calls[1].url.origin,'https://pay.api.testnet.xrocket.exchange')
    assert.equal(calls[1].url.pathname,'/api/v1/invoices')
    assert.equal(calls[1].init.headers.Authorization,'Bearer mock')
    assert.equal(JSON.parse(calls[1].init.body).priceAmount,'1.666667')
    await assert.rejects(payments.createRubInvoice({clientInvoiceId:'o2',rubAmount:'150',currency:'TON',rubPerAsset:'90',assetDecimals:6}))
    assert.equal(calls.length,2)
  } finally { global.fetch = original }
})
test('invoice address and payment reconciliation use documented query parameters', async () => {
  const original = global.fetch
  const calls = []
  global.fetch = async (url, init) => { calls.push({url,init}); return new Response(JSON.stringify({ items: [], pagination: { next: null } }), {status:200}) }
  try {
    const options = { xrocket:{ apiToken:'mock',testnet:true } }
    const http = new XRocketHttpClient(options)
    const payments = new XRocketPaymentService(http, options)

    await payments.createPaymentAddress({ clientInvoiceId:'o', payNetwork:'TON' })
    assert.equal(calls[0].url.pathname, '/api/v1/invoices/payments/address')
    assert.equal(calls[0].url.searchParams.get('clientInvoiceId'), 'o')
    assert.equal(calls[0].url.searchParams.get('invoiceId'), null)
    assert.deepEqual(JSON.parse(calls[0].init.body), { payNetwork:'TON' })

    await payments.createPaymentAddress({ invoiceId:'inv', payNetwork:'TON' })
    assert.equal(calls[1].url.searchParams.get('invoiceId'), 'inv')
    assert.equal(calls[1].url.searchParams.get('clientInvoiceId'), null)

    await payments.getInvoicePayments({ clientInvoiceId:'o' }, { cursor:'next-page', limit:50 })
    assert.equal(calls[2].url.pathname, '/api/v1/invoice/payments')
    assert.equal(calls[2].url.searchParams.get('clientInvoiceId'), 'o')
    assert.equal(calls[2].url.searchParams.get('cursor'), 'next-page')
    assert.equal(calls[2].url.searchParams.get('limit'), '50')

    await payments.getInvoicePayments('inv_legacy')
    assert.equal(calls[3].url.searchParams.get('invoiceId'), 'inv_legacy')

    await assert.rejects(payments.createPaymentAddress({ clientInvoiceId:'o', payNetwork:' ' }))
    assert.equal(calls.length, 4)
  } finally { global.fetch = original }
})
test('provider endpoints match the Current API and omit empty query arrays', async () => {
  const original = global.fetch
  const calls = []
  global.fetch = async (url, init) => { calls.push({url,init}); return new Response(JSON.stringify([]), {status:200}) }
  try {
    const options = { xrocket:{ apiToken:'mock',testnet:false } }
    const http = new XRocketHttpClient(options)
    const provider = new XRocketProviderService(new XRocketPaymentService(http, options), http)

    await provider.getRates('RUB', ['USDT','BTC'])
    assert.equal(calls[0].url.pathname, '/api/v1/rates')
    assert.equal(calls[0].url.searchParams.get('base'), 'RUB')
    assert.equal(calls[0].url.searchParams.get('assets'), 'USDT,BTC')
    assert.equal(calls[0].init.headers.Authorization, 'Bearer mock')

    await provider.getRates()
    assert.equal(calls[1].url.searchParams.has('base'), false)
    assert.equal(calls[1].url.searchParams.has('assets'), false)

    await http.request('GET','rates',{base:'RUB',assets:[]},undefined,false)
    assert.equal(calls[2].url.searchParams.has('assets'), false)

    await provider.getCurrencies('crypto')
    assert.equal(calls[3].url.pathname, '/api/v1/currencies')
    assert.equal(calls[3].url.searchParams.get('kind'), 'crypto')
    assert.equal(calls[3].init.headers.Authorization, undefined)

    await http.request('GET','invoices',{ids:['a','b']})
    assert.equal(calls[4].url.pathname, '/api/v1/invoices')
    assert.equal(calls[4].url.searchParams.get('ids'), 'a,b')

    await provider.health()
    assert.equal(calls[5].url.origin, 'https://pay.api.xrocket.exchange')
    assert.equal(calls[5].url.pathname, '/health')
  } finally { global.fetch = original }
})
test('invoice creation validates local API constraints including lowercase fiat codes', async () => {
  const original = global.fetch
  const calls = []
  global.fetch = async (url, init) => { calls.push({url,init}); return new Response(JSON.stringify({ id:'inv' }), {status:201}) }
  try {
    const options = { xrocket:{ apiToken:'mock',testnet:true,allowedCurrencies:['USDT','rub'],minimumRubAmount:150 } }
    const http = new XRocketHttpClient(options)
    const payments = new XRocketPaymentService(http, options)

    await assert.rejects(payments.createInvoice({
      clientInvoiceId:'o', priceCurrency:'USDT', priceAmount:'1', payCurrencies:['BTC']
    }))
    await assert.rejects(payments.createInvoice({
      clientInvoiceId:'o', priceCurrency:'USDT', priceAmount:'1', expiresIn:-1
    }))
    await assert.rejects(payments.createInvoice({
      clientInvoiceId:'o', priceCurrency:'rub', priceAmount:'149.99'
    }))
    assert.equal(calls.length, 0)

    await payments.createInvoice({
      clientInvoiceId:'o', priceCurrency:'rub', priceAmount:'150', expiresIn:0
    })
    assert.equal(calls.length, 1)
    assert.equal(calls[0].url.pathname, '/api/v1/invoices')
    assert.equal(JSON.parse(calls[0].init.body).priceAmount, '150')
    assert.equal(JSON.parse(calls[0].init.body).expiresIn, 0)
  } finally { global.fetch = original }
})
test('PaymentHubModule only instantiates selected providers', async () => {
  const empty = await Test.createTestingModule({ imports: [PaymentHubModule.forRoot({})] }).compile()
  const emptyHub = empty.get(PaymentHubService)
  assert.equal(emptyHub.xrocket, undefined)
  assert.equal(emptyHub.yookassa, undefined)
  await empty.close()

  const xrocketOnly = await Test.createTestingModule({
    imports: [PaymentHubModule.forRootAsync({
      enabledProviders: ['xrocket'],
      useFactory: () => ({ xrocket: { apiToken: 'dummy', webhookToken: 'dummy' } })
    })]
  }).compile()
  const xrocketHub = xrocketOnly.get(PaymentHubService)
  assert.equal(xrocketHub.xrocket?.enabled, true)
  assert.equal(xrocketHub.yookassa, undefined)
  await xrocketOnly.close()
})
