import fetchMock from 'jest-fetch-mock'

import { lastFetchCall } from '../../__tests__/helpers/fetchMockCalls'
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

test('sends only the fields of the request, whatever else the parameters carry', async () => {
  const { client, domain } = createDefaultTestClient()
  fetchMock.mockResponseOnce(JSON.stringify({ email: 'new@example.com' }))
  const formData = { email: 'new@example.com', confirmEmail: 'new@example.com' }

  await client.updateEmail({ ...formData, accessToken: 'at', redirectUrl: 'https://app.example.com' })

  const request = lastFetchCall()
  expect(request.url).toBe(`https://${domain}/identity/v1/update-email`)
  expect(request.headers).toMatchObject(headers.accessToken('at'))
  expect(request.body).toEqual({ email: 'new@example.com', redirect_url: 'https://app.example.com' })
})
