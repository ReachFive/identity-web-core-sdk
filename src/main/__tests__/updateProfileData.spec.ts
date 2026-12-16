import fetchMock from 'jest-fetch-mock'

import { lastRequest } from '../../api/__tests__/helpers/fetchMockCalls'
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

describe('updateProfile', () => {
  test('sends the profile fields, custom field keys untouched, and fires profile_updated', async () => {
    const { client, domain } = createDefaultTestClient()
    fetchMock.mockResponseOnce('', { status: 204 })
    const onProfileUpdated = jest.fn()
    client.on('profile_updated', onProfileUpdated)
    const data = { givenName: 'John', customFields: { my_key: 1 } }

    await client.updateProfile({ accessToken: 'at', redirectUrl: 'https://app.example.com', data })

    const request = lastRequest()
    expect(request.url).toBe(`https://${domain}/identity/v1/update-profile`)
    expect(request.method).toBe('POST')
    expect(request.headers).toMatchObject(headers.accessToken('at'))
    expect(request.body).toEqual({
      given_name: 'John',
      custom_fields: { my_key: 1 },
      redirect_url: 'https://app.example.com'
    })
    expect(onProfileUpdated).toHaveBeenCalledWith(data)
  })
})
