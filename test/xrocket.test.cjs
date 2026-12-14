const { test } = require('node:test')
const assert = require('node:assert/strict')
const { createHmac } = require('node:crypto')
const { calculateXRocketRubQuote, isXRocketPaidFixedInvoice, verifyXRocketSignature } = require('../dist/modules/xrocket')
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
    await http.request('GET','rates',{base:'RUB',assets:['USDT','TON']},undefined,false)
    assert.equal(calls[0].url.searchParams.get('assets'),'USDT,TON')
    await payments.createRubInvoice({clientInvoiceId:'o',rubAmount:'150',currency:'USDT',rubPerAsset:'90',assetDecimals:6})
    assert.equal(calls[1].url.origin,'https://pay.api.testnet.xrocket.exchange')
    assert.equal(calls[1].url.pathname,'/api/v1/invoices')
    assert.equal(calls[1].init.headers.Authorization,'Bearer mock')
    assert.equal(JSON.parse(calls[1].init.body).priceAmount,'1.666667')
    await assert.rejects(payments.createRubInvoice({clientInvoiceId:'o2',rubAmount:'150',currency:'TON',rubPerAsset:'90',assetDecimals:6}))
    assert.equal(calls.length,2)
  } finally { global.fetch = original }
})
