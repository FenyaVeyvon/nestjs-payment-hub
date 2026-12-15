import { Inject, Injectable } from '@nestjs/common'
import { PaymentHubOptionsSymbol, PaymentHubModuleOptions } from '../../../../common/interfaces'
import { XRocketApiError } from './xrocket.error'

type Query = Record<string, string | number | string[] | undefined>

@Injectable()
export class XRocketHttpClient {
	constructor(@Inject(PaymentHubOptionsSymbol) private readonly hub: PaymentHubModuleOptions) {}

	get enabled(): boolean {
		return Boolean(this.hub.xrocket?.apiToken?.trim())
	}

	async request<T>(method: 'GET' | 'POST' | 'DELETE', path: string, query?: Query, body?: unknown, authenticated = true): Promise<T> {
		const cfg = this.hub.xrocket
		if (!cfg || (authenticated && !cfg.apiToken?.trim())) {
			throw new Error('[PaymentHub] xRocket Pay is not configured')
		}
		const base = cfg.testnet ? 'https://pay.api.testnet.xrocket.exchange' : 'https://pay.api.xrocket.exchange'
		const url = new URL(path === '/health' ? path : '/api/v1/' + path, base)
		for (const [key, value] of Object.entries(query ?? {})) {
			if (value === undefined) continue
			if (Array.isArray(value)) {
				if (value.length > 0) url.searchParams.set(key, value.join(','))
			} else url.searchParams.set(key, String(value))
		}
		const controller = new AbortController()
		const timeout = setTimeout(() => controller.abort(), cfg.timeoutMs ?? 15000)
		try {
			const headers: Record<string, string> = { Accept: 'application/json' }
			if (authenticated || (path === 'rates' && cfg.apiToken?.trim())) headers.Authorization = 'Bearer ' + cfg.apiToken.trim()
			if (body !== undefined) headers['Content-Type'] = 'application/json'
			const response = await fetch(url, {
				method, headers, body: body === undefined ? undefined : JSON.stringify(body),
				signal: controller.signal, redirect: 'error'
			})
			const raw = await response.text()
			if (!response.ok) {
				let problem = {}
				try {
					const parsed = JSON.parse(raw)
					if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) problem = parsed
				} catch {}
				throw new XRocketApiError(response.status, problem, response.headers.get('retry-after') ?? undefined)
			}
			return (raw ? JSON.parse(raw) : undefined) as T
		} finally { clearTimeout(timeout) }
	}
}
