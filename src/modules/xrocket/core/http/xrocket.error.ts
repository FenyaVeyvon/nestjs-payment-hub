export class XRocketApiError extends Error {
	constructor(
		public readonly status: number,
		public readonly problem: { type?: string; title?: string; detail?: string; kind?: string; instance?: string },
		public readonly retryAfter?: string
	) {
		super('[xRocket Pay] HTTP ' + status + (problem.type ? ' ' + problem.type : ''))
		this.name = 'XRocketApiError'
	}
}
