/**
 * Assembles the API layer: one method per endpoint of the Identity API.
 *
 * Method names and parameters follow the API, mechanically, so that the endpoint behind a method is
 * obvious and new endpoints need no naming decision:
 *
 * 1. The `/identity/v1` prefix is dropped. `/oauth/…` keeps an `oauth` namespace.
 * 2. Every remaining path segment becomes a level, in camelCase.
 * 3. A path that carries a single operation is a method named after its last segment:
 *    `/identity/v1/userinfo` → `userinfo()`, `/identity/v1/passwordless/start` → `passwordless.start()`.
 * 4. A path that carries several distinct operations (list, create, delete) is a namespace with
 *    `list`, `create` and `delete`: `sessionDevices.list()`, `sessionDevices.delete({ id })`.
 * 5. When several HTTP verbs perform the same operation on a path, there is a single method, which
 *    picks the verb from its parameters (a discriminated union).
 * 6. A sub-path of a path that is already a method is a method at the same level, its name
 *    concatenated: `/signup` → `signup()`, `/signup/data` → `signupData()`.
 * 7. An endpoint with several uses is still one method, its parameters a discriminated union
 *    (`oauth.token()` by `grantType`). Use-specific helpers belong to `createClient()`, not here.
 * 8. A method takes the fields of the request, flat — path, query and body parameters, camel-cased —
 *    plus `accessToken` when the endpoint is authenticated. The client id comes from the context,
 *    never from the parameters.
 *
 * The methods resolve with the response body as the API sends it, camel-cased.
 */
import type { ApiContext } from './context'
import type { ProfileApi } from './endpoints/profile'
import { profileEndpoints } from './endpoints/profile'
import type { Http } from './http/pipeline'

export type ApiClient = ProfileApi

/**
 * Internal: `createApiClient()` calls it with the server pipeline, `createClient()` with the browser
 * one, so that every request is defined once.
 */
export function buildApi(http: Http, context: ApiContext): ApiClient {
  return {
    ...profileEndpoints(http, context)
  }
}
