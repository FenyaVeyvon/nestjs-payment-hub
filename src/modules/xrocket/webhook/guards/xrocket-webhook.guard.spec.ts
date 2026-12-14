import { createHmac } from 'crypto'
import { verifyXRocketSignature } from './xrocket-webhook.guard'

describe('xRocket webhook signature', () => {
	const now = 1761724800123
	const body = Buffer.from('{"id":"test", "type":"invoice"}')
	const secret = 'test-secret'
	const headers = {
		signature: createHmac('sha256', secret).update(String(now) + '.').update(body).digest('hex'),
		'signature-version': 'v1',
		'signature-timestamp': String(now)
	}
	it('accepts a valid signature over the exact bytes', () => {
		expect(verifyXRocketSignature(body, headers, secret, now)).toBe(true)
	})
	it('rejects altered body, token, timestamp, version, and malformed signatures', () => {
		expect(verifyXRocketSignature(Buffer.from('{}'), headers, secret, now)).toBe(false)
		expect(verifyXRocketSignature(body, headers, 'wrong', now)).toBe(false)
		expect(verifyXRocketSignature(body, headers, secret, now + 300001)).toBe(false)
		expect(verifyXRocketSignature(body, { ...headers, 'signature-version': 'v2' }, secret, now)).toBe(false)
		expect(verifyXRocketSignature(body, { ...headers, 'signature-timestamp': 'NaN' }, secret, now)).toBe(false)
		expect(verifyXRocketSignature(body, { ...headers, signature: 'zz' }, secret, now)).toBe(false)
	})
})
