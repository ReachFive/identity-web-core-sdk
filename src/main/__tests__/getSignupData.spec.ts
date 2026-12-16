import fetchMock from 'jest-fetch-mock'

import { lastFetchCall } from '../../__tests__/helpers/fetchMockCalls'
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

test('reads the pre-registered data of a signup token', async () => {
  const { client, clientId, domain } = createDefaultTestClient()
  fetchMock.mockResponseOnce(JSON.stringify({ given_name: 'John', email: 'john@example.com' }))

  await expect(client.getSignupData('tok')).resolves.toEqual({ givenName: 'John', email: 'john@example.com' })

  const request = lastFetchCall()
  expect(request.url).toBe(`https://${domain}/identity/v1/signup/data?client_id=${clientId}&token=tok`)
  expect(request.method).toBe('GET')
  expect(request.headers).not.toHaveProperty('Authorization')
})
