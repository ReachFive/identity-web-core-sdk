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

test('with an access token and the old password', async () => {
  const { client, clientId, domain } = createDefaultTestClient()
  fetchMock.mockResponseOnce('', { status: 204 })

  await client.updatePassword({ accessToken: 'at', password: 'new-password', oldPassword: 'old-password' })

  const request = lastRequest()
  expect(request.url).toBe(`https://${domain}/identity/v1/update-password`)
  expect(request.method).toBe('POST')
  expect(request.headers).toMatchObject(headers.accessToken('at'))
  expect(request.body).toEqual({ client_id: clientId, password: 'new-password', old_password: 'old-password' })
})

test('with an email verification code and no access token', async () => {
  const { client, clientId } = createDefaultTestClient()
  fetchMock.mockResponseOnce('', { status: 204 })

  await client.updatePassword({ email: 'john@example.com', verificationCode: '1234', password: 'new-password' })

  const request = lastRequest()
  expect(request.headers).not.toHaveProperty('Authorization')
  expect(request.body).toEqual({
    client_id: clientId,
    email: 'john@example.com',
    verification_code: '1234',
    password: 'new-password'
  })
})
