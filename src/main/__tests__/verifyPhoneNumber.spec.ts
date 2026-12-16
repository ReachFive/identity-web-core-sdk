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

test('sends the code and fires profile_updated with the verified number', async () => {
  const { client, domain } = createDefaultTestClient()
  fetchMock.mockResponseOnce('', { status: 204 })
  const onProfileUpdated = jest.fn()
  client.on('profile_updated', onProfileUpdated)

  await client.verifyPhoneNumber({ accessToken: 'at', phoneNumber: '+33600000000', verificationCode: '1234' })

  const request = lastRequest()
  expect(request.url).toBe(`https://${domain}/identity/v1/verify-phone-number`)
  expect(request.method).toBe('POST')
  expect(request.headers).toMatchObject(headers.accessToken('at'))
  expect(request.body).toEqual({ phone_number: '+33600000000', verification_code: '1234' })
  expect(onProfileUpdated).toHaveBeenCalledWith({ phoneNumber: '+33600000000', phoneNumberVerified: true })
})
