import type { Fetch } from '../../http/transport'

export type FakeResponse = { status: number; body?: unknown; text?: string }

export type RecordedCall = {
  url: string
  method: string
  headers: Record<string, string>
  body?: unknown
  credentials?: string
}

/**
 * A `fetch` that answers with `responses` in order (then 204s) and records every request, its JSON
 * body decoded.
 */
export function fakeFetch(responses: FakeResponse[] = []) {
  const calls: RecordedCall[] = []
  const queue = [...responses]

  const fetch: Fetch = (url, init) => {
    calls.push({
      url,
      method: init?.method ?? 'GET',
      headers: init?.headers ?? {},
      body: init?.body === undefined ? undefined : JSON.parse(init.body),
      credentials: init?.credentials
    })
    const { status, body, text } = queue.shift() ?? { status: 204 }
    const payload = text ?? (body === undefined ? '' : JSON.stringify(body))
    return Promise.resolve({ status, ok: status >= 200 && status < 300, text: () => Promise.resolve(payload) })
  }

  return { fetch, calls, lastCall: () => calls[calls.length - 1] }
}
