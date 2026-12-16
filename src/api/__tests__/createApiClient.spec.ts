/**
 * @jest-environment node
 */
import { ApiError } from '../http/errors'
import { createApiClient, toOrigin } from '../client'
import fetchMock from 'jest-fetch-mock'

import { lastFetchCall, queueResponses, recordedCalls } from '../../__tests__/helpers/fetchMockCalls'

describe('toOrigin', () => {
  test.each([
    ['x.reach5.net', 'https://x.reach5.net'],
    ['http://localhost:1234', 'http://localhost:1234'],
    ['http://localhost:1234/', 'http://localhost:1234'],
    ['x.reach5.net/', 'https://x.reach5.net']
  ])('%s → %s', (domain, origin) => {
    expect(toOrigin(domain)).toBe(origin)
  })
})

describe('createApiClient', () => {
  test('sends an authenticated request to the domain and camel-cases the response', async () => {
    queueResponses([{ status: 200, body: { given_name: 'John' } }])
    const api = createApiClient({ domain: 'x.reach5.net', clientId: 'cid', fetch: fetchMock })

    await expect(api.userinfo({ accessToken: 'at', fields: 'email' })).resolves.toEqual({ givenName: 'John' })

    expect(lastFetchCall().url).toBe('https://x.reach5.net/identity/v1/userinfo?fields=email')
    expect(lastFetchCall().method).toBe('GET')
    expect(lastFetchCall().headers).toEqual({ Authorization: 'Bearer at' })
  })

  test('builds URLs against a full origin without doubling slashes', async () => {
    queueResponses([{ status: 200, body: {} }])
    const api = createApiClient({ domain: 'http://localhost:1234/', clientId: 'cid', fetch: fetchMock })

    await api.userinfo({ accessToken: 'at' })

    expect(lastFetchCall().url).toBe('http://localhost:1234/identity/v1/userinfo')
  })

  test('sends the locale headers when given', async () => {
    queueResponses([{ status: 200, body: {} }])
    const api = createApiClient({
      domain: 'x.reach5.net',
      clientId: 'cid',
      language: 'fr',
      locale: 'fr-FR',
      fetch: fetchMock
    })

    await api.userinfo({ accessToken: 'at' })

    expect(lastFetchCall().headers).toMatchObject({ 'Accept-Language': 'fr', 'Custom-Locale': 'fr-FR' })
  })

  test('sends a correlation id only when a provider is given', async () => {
    queueResponses([
      { status: 200, body: {} },
      { status: 200, body: {} }
    ])

    await createApiClient({ domain: 'x.reach5.net', clientId: 'cid', fetch: fetchMock }).userinfo({ accessToken: 'at' })
    await createApiClient({
      domain: 'x.reach5.net',
      clientId: 'cid',
      fetch: fetchMock,
      correlationId: () => 'corr'
    }).userinfo({
      accessToken: 'at'
    })

    expect(recordedCalls()[0].headers).not.toHaveProperty('X-R5-Correlation-Id')
    expect(recordedCalls()[1].headers).toMatchObject({ 'X-R5-Correlation-Id': 'corr' })
  })

  test('never sends cookies', async () => {
    queueResponses([{ status: 200, body: {} }])

    await createApiClient({ domain: 'x.reach5.net', clientId: 'cid', fetch: fetchMock }).userinfo({ accessToken: 'at' })

    expect(lastFetchCall().credentials).toBeUndefined()
  })

  test('rejects an API error with an ApiError carrying the status and the body fields', async () => {
    queueResponses([{ status: 401, body: { error: 'invalid_token', error_description: 'Expired' } }])
    const api = createApiClient({ domain: 'x.reach5.net', clientId: 'cid', fetch: fetchMock })

    const error = await api.userinfo({ accessToken: 'at' }).catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toBeInstanceOf(Error)
    expect(error).toMatchObject({ status: 401, error: 'invalid_token', errorDescription: 'Expired' })
  })

  test('rejects a non-JSON error page with an ApiError carrying the status', async () => {
    queueResponses([{ status: 502, text: '<html>Bad gateway</html>' }])
    const api = createApiClient({ domain: 'x.reach5.net', clientId: 'cid', fetch: fetchMock })

    const error = await api.userinfo({ accessToken: 'at' }).catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 502, body: '<html>Bad gateway</html>' })
  })
})
