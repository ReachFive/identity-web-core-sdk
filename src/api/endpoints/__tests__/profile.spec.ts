/**
 * @jest-environment node
 */
import { createApiClient } from '../../client'
import type { FakeResponse } from '../../__tests__/helpers/fakeFetch'
import { fakeFetch } from '../../__tests__/helpers/fakeFetch'

const origin = 'https://x.reach5.net'
const clientId = 'cid'

function setup(responses: FakeResponse[] = []) {
  const fake = fakeFetch(responses)
  return { api: createApiClient({ domain: 'x.reach5.net', clientId, fetch: fake.fetch }), ...fake }
}

describe('userinfo', () => {
  test('GET /identity/v1/userinfo with the requested fields', async () => {
    const { api, lastCall } = setup([{ status: 200, body: { email: 'john@example.com' } }])

    await expect(api.userinfo({ accessToken: 'at', fields: 'email,given_name' })).resolves.toEqual({
      email: 'john@example.com'
    })

    expect(lastCall()).toMatchObject({
      method: 'GET',
      url: `${origin}/identity/v1/userinfo?fields=email%2Cgiven_name`,
      headers: { Authorization: 'Bearer at' }
    })
  })

  test('without fields, no query string', async () => {
    const { api, lastCall } = setup([{ status: 200, body: {} }])

    await api.userinfo({ accessToken: 'at' })

    expect(lastCall().url).toBe(`${origin}/identity/v1/userinfo`)
  })
})
