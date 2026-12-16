import fetchMock from 'jest-fetch-mock'

import { createDefaultTestClient } from './helpers/clientFactory'
import { defineWindowProperty, headers, mockWindowCrypto } from './helpers/testHelpers'

beforeAll(() => {
  fetchMock.enableMocks()
  defineWindowProperty('crypto', mockWindowCrypto)
  defineWindowProperty('location')
})

beforeEach(() => {
  jest.resetAllMocks()
  fetchMock.resetMocks()
})

function lastRequest() {
  const [url, init] = fetchMock.mock.calls[fetchMock.mock.calls.length - 1]
  return {
    url: String(url),
    method: init?.method,
    headers: (init?.headers ?? {}) as Record<string, string>,
    body: init?.body ? JSON.parse(init.body as string) : undefined
  }
}

test('sends the recovery request with the client id', async () => {
  const { client, clientId, domain } = createDefaultTestClient()
  fetchMock.mockResponseOnce('', { status: 204 })

  await expect(
    client.requestAccountRecovery({ email: 'john@example.com', redirectUrl: 'https://app.example.com/cb' })
  ).resolves.toBeUndefined()

  const request = lastRequest()
  expect(request.url).toBe(`https://${domain}/identity/v1/account-recovery`)
  expect(request.method).toBe('POST')
  expect(request.headers).toMatchObject(headers.jsonAndDefaultLang)
  expect(request.body).toEqual({
    client_id: clientId,
    email: 'john@example.com',
    redirect_url: 'https://app.example.com/cb'
  })
})
