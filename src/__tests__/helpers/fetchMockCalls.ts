// Works whether `fetchMock` is passed as the `fetch` option or installed as the global `fetch`:
// both use the same instance.
import fetchMock from 'jest-fetch-mock'

export type MockedResponse = { status: number; body?: unknown; text?: string }

/** Resets `fetchMock` and queues `responses`, answered in order. Calls beyond them get a 204. */
export function queueResponses(responses: MockedResponse[] = []) {
  fetchMock.resetMocks()
  fetchMock.mockResponse('', { status: 204 })
  for (const { status, body, text } of responses) {
    fetchMock.mockResponseOnce(text ?? (body === undefined ? '' : JSON.stringify(body)), { status })
  }
}

/** The requests `fetchMock` received, their JSON body decoded. */
export function recordedCalls() {
  return fetchMock.mock.calls.map(([url, init]) => ({
    url: String(url),
    method: init?.method ?? 'GET',
    headers: (init?.headers ?? {}) as Record<string, string>,
    body: init?.body === undefined || init.body === null ? undefined : JSON.parse(String(init.body)),
    credentials: init?.credentials
  }))
}

/** The last request `fetchMock` received, decoded as in `recordedCalls`. */
export function lastFetchCall() {
  const calls = recordedCalls()
  return calls[calls.length - 1]
}
