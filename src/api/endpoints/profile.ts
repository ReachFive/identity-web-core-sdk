import type { ApiContext } from '../context'
import type { Http } from '../http/pipeline'
import type {
  CaptchaParams,
  EmailVerificationResponse,
  OpenIdUser,
  PhoneNumberVerificationResponse,
  Profile,
  SessionDeviceListResponse
} from '../models'

export type UserinfoRequest = {
  accessToken: string
  /** Comma-separated profile fields to return, e.g. `email,given_name`. */
  fields?: string
}

export type UpdateEmailRequest = {
  accessToken: string
  email: string
  redirectUrl?: string
} & CaptchaParams

type AccessTokenUpdatePasswordRequest = {
  /** Without a verification code, the API identifies the user by this token: the call fails without it. */
  accessToken?: string
  password: string
  oldPassword?: string
}
type EmailVerificationCodeUpdatePasswordRequest = {
  accessToken?: string
  email: string
  verificationCode: string
  password: string
}
type SmsVerificationCodeUpdatePasswordRequest = {
  accessToken?: string
  phoneNumber: string
  verificationCode: string
  password: string
}
export type UpdatePasswordRequest =
  | AccessTokenUpdatePasswordRequest
  | EmailVerificationCodeUpdatePasswordRequest
  | SmsVerificationCodeUpdatePasswordRequest

export type UpdatePhoneNumberRequest = {
  accessToken: string
  phoneNumber: string
}

/**
 * The API only updates `email`, `phoneNumber`, `givenName`, `middleName`, `familyName`, `name`, `nickname`,
 * `username`, `birthdate`, `gender`, `addresses`, `picture`, `company`, `locale`, `customFields`, `consents`
 * and `customIdentifier`. Any other field is silently ignored.
 */
export type UpdateProfileRequest = {
  accessToken: string
  redirectUrl?: string
} & Partial<Profile>

export type SendEmailVerificationRequest = {
  accessToken: string
  redirectUrl?: string
  returnToAfterEmailConfirmation?: string
}

export type SendPhoneNumberVerificationRequest = {
  accessToken: string
}

export type VerifyEmailRequest = {
  accessToken: string
  email: string
  verificationCode: string
}

export type VerifyPhoneNumberRequest = {
  accessToken: string
  phoneNumber: string
  verificationCode: string
}

export type UnlinkRequest = {
  accessToken: string
  identityId: string
  /** Keeps the identity's data in a lite profile instead of discarding it. */
  keepInLiteProfile?: boolean
}

export type ListSessionDevicesRequest = {
  accessToken: string
}

export type DeleteSessionDeviceRequest = {
  accessToken: string
  id: string
}

type EmailForgotPasswordRequest = {
  email: string
  /** Returned to `redirectUrl` along with the reset. */
  state?: string
  origin?: string
  redirectUrl?: string
  returnToAfterPasswordReset?: string
} & CaptchaParams
type SmsForgotPasswordRequest = {
  phoneNumber: string
  origin?: string
  state?: string
} & CaptchaParams
type CustomIdentifierForgotPasswordRequest = {
  customIdentifier: string
  origin?: string
  redirectUrl?: string
  returnToAfterPasswordReset?: string
  state?: string
} & CaptchaParams
export type ForgotPasswordRequest =
  EmailForgotPasswordRequest | SmsForgotPasswordRequest | CustomIdentifierForgotPasswordRequest

type EmailAccountRecoveryRequest = {
  email: string
  redirectUrl?: string
  returnToAfterAccountRecovery?: string
} & CaptchaParams
type SmsAccountRecoveryRequest = {
  phoneNumber: string
} & CaptchaParams
export type AccountRecoveryRequest = EmailAccountRecoveryRequest | SmsAccountRecoveryRequest

/** The token of a pre-registration invitation. */
export type SignupDataRequest = {
  token: string
}

/** The profile endpoints: the user's own profile, its verifications, password and session devices. */
export type ProfileApi = {
  /** `GET /identity/v1/userinfo` — the profile of the user the access token belongs to. */
  userinfo(request: UserinfoRequest): Promise<Profile>
  /** `POST /identity/v1/update-email` — starts the change of the user's email. */
  updateEmail(request: UpdateEmailRequest): Promise<Profile>
  /** `POST /identity/v1/update-password` — with the old password, or with a verification code. */
  updatePassword(request: UpdatePasswordRequest): Promise<void>
  /** `POST /identity/v1/update-phone-number` */
  updatePhoneNumber(request: UpdatePhoneNumberRequest): Promise<Profile>
  /** `POST /identity/v1/update-profile` */
  updateProfile(request: UpdateProfileRequest): Promise<void>
  /** `POST /identity/v1/send-email-verification` */
  sendEmailVerification(request: SendEmailVerificationRequest): Promise<EmailVerificationResponse>
  /** `POST /identity/v1/send-phone-number-verification` */
  sendPhoneNumberVerification(request: SendPhoneNumberVerificationRequest): Promise<PhoneNumberVerificationResponse>
  /** `POST /identity/v1/verify-email` — checks the code sent by `sendEmailVerification`. */
  verifyEmail(request: VerifyEmailRequest): Promise<void>
  /** `POST /identity/v1/verify-phone-number` — checks the code sent by `sendPhoneNumberVerification`. */
  verifyPhoneNumber(request: VerifyPhoneNumberRequest): Promise<void>
  /** `POST /identity/v1/unlink` — resolves with the profile, or with nothing when no profile is left. */
  unlink(request: UnlinkRequest): Promise<Profile | void>
  sessionDevices: {
    /** `GET /identity/v1/session-devices` */
    list(request: ListSessionDevicesRequest): Promise<SessionDeviceListResponse>
    /** `DELETE /identity/v1/session-devices/{id}` */
    delete(request: DeleteSessionDeviceRequest): Promise<void>
  }
  /** `POST /identity/v1/forgot-password` — sends a password reset link or code. */
  forgotPassword(request: ForgotPasswordRequest): Promise<void>
  /** `POST /identity/v1/account-recovery` — sends an account recovery link or code. */
  accountRecovery(request: AccountRecoveryRequest): Promise<void>
  /** `GET /identity/v1/signup/data` — the data an administrator pre-registered for an invited user. */
  signupData(request: SignupDataRequest): Promise<OpenIdUser>
}

export function profileEndpoints(http: Http, { clientId }: ApiContext): ProfileApi {
  return {
    userinfo: ({ accessToken, fields }) => http.get('/identity/v1/userinfo', { query: { fields }, accessToken }),
    updateEmail: ({ accessToken, ...body }) => http.post('/identity/v1/update-email', { body, accessToken }),
    updatePassword: ({ accessToken, ...body }) =>
      http.post('/identity/v1/update-password', { body: { clientId, ...body }, accessToken }),
    updatePhoneNumber: ({ accessToken, ...body }) =>
      http.post('/identity/v1/update-phone-number', { body, accessToken }),
    updateProfile: ({ accessToken, ...body }) => http.post('/identity/v1/update-profile', { body, accessToken }),
    sendEmailVerification: ({ accessToken, ...body }) =>
      http.post('/identity/v1/send-email-verification', { body, accessToken }),
    sendPhoneNumberVerification: ({ accessToken }) =>
      http.post('/identity/v1/send-phone-number-verification', { accessToken }),
    verifyEmail: ({ accessToken, ...body }) => http.post('/identity/v1/verify-email', { body, accessToken }),
    verifyPhoneNumber: ({ accessToken, ...body }) =>
      http.post('/identity/v1/verify-phone-number', { body, accessToken }),
    unlink: ({ accessToken, keepInLiteProfile, ...body }) =>
      // The API reads `keepInLiteProfile` from the query string under that exact camelCase name, which
      // the query serialisation would snake-case.
      http.post(
        keepInLiteProfile === undefined
          ? '/identity/v1/unlink'
          : `/identity/v1/unlink?keepInLiteProfile=${keepInLiteProfile}`,
        { body, accessToken }
      ),
    sessionDevices: {
      list: ({ accessToken }) => http.get('/identity/v1/session-devices', { accessToken }),
      delete: ({ accessToken, id }) =>
        http.delete(`/identity/v1/session-devices/${encodeURIComponent(id)}`, { accessToken })
    },
    forgotPassword: (request) => http.post('/identity/v1/forgot-password', { body: { clientId, ...request } }),
    accountRecovery: (request) => http.post('/identity/v1/account-recovery', { body: { clientId, ...request } }),
    signupData: ({ token }) => http.get('/identity/v1/signup/data', { query: { clientId, token } })
  }
}
