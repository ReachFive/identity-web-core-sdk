/**
 * @jest-environment node
 */
import { ApiError } from '../http/errors'
import { createApiClient, toOrigin } from '../client'
import { fakeFetch } from './helpers/fakeFetch'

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
    const { fetch, lastCall } = fakeFetch([{ status: 200, body: { given_name: 'John' } }])
    const api = createApiClient({ domain: 'x.reach5.net', clientId: 'cid', fetch })

    await expect(api.userinfo({ accessToken: 'at', fields: 'email' })).resolves.toEqual({ givenName: 'John' })

    expect(lastCall().url).toBe('https://x.reach5.net/identity/v1/userinfo?fields=email')
    expect(lastCall().method).toBe('GET')
    expect(lastCall().headers).toEqual({ Authorization: 'Bearer at' })
  })

  test('builds URLs against a full origin without doubling slashes', async () => {
    const { fetch, lastCall } = fakeFetch([{ status: 200, body: {} }])
    const api = createApiClient({ domain: 'http://localhost:1234/', clientId: 'cid', fetch })

    await api.userinfo({ accessToken: 'at' })

    expect(lastCall().url).toBe('http://localhost:1234/identity/v1/userinfo')
  })

  test('sends the locale headers when given', async () => {
    const { fetch, lastCall } = fakeFetch([{ status: 200, body: {} }])
    const api = createApiClient({ domain: 'x.reach5.net', clientId: 'cid', language: 'fr', locale: 'fr-FR', fetch })

    await api.userinfo({ accessToken: 'at' })

    expect(lastCall().headers).toMatchObject({ 'Accept-Language': 'fr', 'Custom-Locale': 'fr-FR' })
  })

  test('sends a correlation id only when a provider is given', async () => {
    const { fetch, calls } = fakeFetch([
      { status: 200, body: {} },
      { status: 200, body: {} }
    ])

    await createApiClient({ domain: 'x.reach5.net', clientId: 'cid', fetch }).userinfo({ accessToken: 'at' })
    await createApiClient({ domain: 'x.reach5.net', clientId: 'cid', fetch, correlationId: () => 'corr' }).userinfo({
      accessToken: 'at'
    })

    expect(calls[0].headers).not.toHaveProperty('X-R5-Correlation-Id')
    expect(calls[1].headers).toMatchObject({ 'X-R5-Correlation-Id': 'corr' })
  })

  test('never sends cookies', async () => {
    const { fetch, lastCall } = fakeFetch([{ status: 200, body: {} }])

    await createApiClient({ domain: 'x.reach5.net', clientId: 'cid', fetch }).userinfo({ accessToken: 'at' })

    expect(lastCall().credentials).toBeUndefined()
  })

  test('rejects an API error with an ApiError carrying the status and the body fields', async () => {
    const { fetch } = fakeFetch([{ status: 401, body: { error: 'invalid_token', error_description: 'Expired' } }])
    const api = createApiClient({ domain: 'x.reach5.net', clientId: 'cid', fetch })

    const error = await api.userinfo({ accessToken: 'at' }).catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toBeInstanceOf(Error)
    expect(error).toMatchObject({ status: 401, error: 'invalid_token', errorDescription: 'Expired' })
  })

  test('rejects a non-JSON error page with an ApiError carrying the status', async () => {
    const { fetch } = fakeFetch([{ status: 502, text: '<html>Bad gateway</html>' }])
    const api = createApiClient({ domain: 'x.reach5.net', clientId: 'cid', fetch })

    const error = await api.userinfo({ accessToken: 'at' }).catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 502, body: '<html>Bad gateway</html>' })
  })
})
