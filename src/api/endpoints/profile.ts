import type { ApiContext } from '../context'
import type { Http } from '../http/pipeline'
import type { Profile } from '../models'

export type UserinfoRequest = {
  accessToken: string
  /** Comma-separated profile fields to return, e.g. `email,given_name`. */
  fields?: string
}

/** The profile endpoints: the user's own profile, its verifications, password and session devices. */
export type ProfileApi = {
  /** `GET /identity/v1/userinfo` — the profile of the user the access token belongs to. */
  userinfo(request: UserinfoRequest): Promise<Profile>
}

export function profileEndpoints(http: Http, _context: ApiContext): ProfileApi {
  return {
    userinfo: ({ accessToken, fields }) =>
      http.get<Profile>('/identity/v1/userinfo', { query: { fields }, accessToken })
  }
}
