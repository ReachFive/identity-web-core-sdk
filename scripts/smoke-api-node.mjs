/**
 * Proves that the API entry point works under plain Node, outside any test framework: no `window`, no
 * `document`, no jsdom. Run by `smoke-package.mjs` from a project where the packed tarball is installed.
 *
 * It starts a local HTTP server, sends a request through `createApiClient`, and checks what the server
 * received and that an error response rejects with an `ApiError` carrying its status.
 */
import { createServer } from 'node:http'
import { createApiClient } from '@reachfive/identity-core/api'

const received = []
const server = createServer((request, response) => {
  received.push({ method: request.method, url: request.url, authorization: request.headers.authorization })
  const authorized = request.headers.authorization === 'Bearer valid'
  response.writeHead(authorized ? 200 : 401, { 'Content-Type': 'application/json' })
  response.end(JSON.stringify(authorized ? { given_name: 'John' } : { error: 'invalid_token' }))
})

const fail = (message) => {
  console.error(message)
  process.exitCode = 1
}

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
try {
  const api = createApiClient({ domain: `http://127.0.0.1:${server.address().port}`, clientId: 'smoke' })

  const profile = await api.userinfo({ accessToken: 'valid' })
  if (profile.givenName !== 'John') fail(`unexpected profile: ${JSON.stringify(profile)}`)
  const [first] = received
  if (first.method !== 'GET' || first.url !== '/identity/v1/userinfo' || first.authorization !== 'Bearer valid') {
    fail(`unexpected request: ${JSON.stringify(first)}`)
  }

  const error = await api.userinfo({ accessToken: 'expired' }).then(
    () => undefined,
    (e) => e
  )
  if (
    !(error instanceof Error) ||
    error.name !== 'ApiError' ||
    error.status !== 401 ||
    error.error !== 'invalid_token'
  ) {
    fail(`expected an ApiError with status 401, got: ${error}`)
  }
} finally {
  server.close()
}
