import fetchMock from 'jest-fetch-mock'

export type MockedResponse = { status: number; body?: unknown; text?: string }

/**
 * Resets `fetchMock` and queues `responses`, answered in order. Calls beyond them get a 204.
 * `fetchMock` is meant to be passed to `createApiClient({ fetch })`, not installed as the global `fetch`.
 */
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

export function lastRequest() {
  const calls = recordedCalls()
  return calls[calls.length - 1]
}
