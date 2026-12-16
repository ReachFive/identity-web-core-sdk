import fetchMock from 'jest-fetch-mock'

import { createDefaultTestClient } from './helpers/clientFactory'
import { defineWindowProperty, mockWindowCrypto } from './helpers/testHelpers'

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

test('reads the pre-registered data of a signup token', async () => {
  const { client, clientId, domain } = createDefaultTestClient()
  fetchMock.mockResponseOnce(JSON.stringify({ given_name: 'John', email: 'john@example.com' }))

  await expect(client.getSignupData('tok')).resolves.toEqual({ givenName: 'John', email: 'john@example.com' })

  const request = lastRequest()
  expect(request.url).toBe(`https://${domain}/identity/v1/signup/data?client_id=${clientId}&token=tok`)
  expect(request.method ?? 'GET').toBe('GET')
  expect(request.headers).not.toHaveProperty('Authorization')
})
