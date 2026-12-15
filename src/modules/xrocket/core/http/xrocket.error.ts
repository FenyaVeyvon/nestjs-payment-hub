/** RFC 9457 Problem Details body returned by the Pay API. */
export interface XRocketApiProblem {
	type?: string
	title?: string
	status?: number
	detail?: string
	instance?: string
	kind?: string
	info?: unknown
	[key: string]: unknown
}

export class XRocketApiError extends Error {
	constructor(
		public readonly status: number,
		public readonly problem: XRocketApiProblem,
		public readonly retryAfter?: string
	) {
		super('[xRocket Pay] HTTP ' + status + (problem.type ? ' ' + problem.type : ''))
		this.name = 'XRocketApiError'
	}
}
