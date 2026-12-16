import type { ApiClient } from '../api/build'
import type {
  EmailVerificationResponse,
  OpenIdUser,
  PhoneNumberVerificationResponse,
  Profile,
  SessionDevice
} from '../api/models'
import type { CaptchaParams } from './captcha'
import type { IdentityEventManager } from './identityEventManager'

export type UpdateEmailParams = {
  accessToken: string
  email: string
  redirectUrl?: string
} & CaptchaParams

export type EmailVerificationParams = {
  accessToken: string
  redirectUrl?: string
  returnToAfterEmailConfirmation?: string
}

export type PhoneNumberVerificationParams = { accessToken: string }

type EmailRequestPasswordResetParams = {
  email: string
  /** Returned to `redirectUrl` along with the reset. */
  state?: string
  origin?: string
  redirectUrl?: string
  returnToAfterPasswordReset?: string
} & CaptchaParams

type SmsRequestPasswordResetParams = {
  phoneNumber: string
  origin?: string
  state?: string
} & CaptchaParams

type CustomIdentifierRequestPasswordResetParams = {
  customIdentifier: string
  origin?: string
  redirectUrl?: string
  returnToAfterPasswordReset?: string
  state?: string
} & CaptchaParams

export type RequestPasswordResetParams =
  EmailRequestPasswordResetParams | SmsRequestPasswordResetParams | CustomIdentifierRequestPasswordResetParams

type EmailRequestAccountRecoveryParams = {
  email: string
  redirectUrl?: string
  returnToAfterAccountRecovery?: string
} & CaptchaParams

type SmsRequestAccountRecoveryParams = {
  phoneNumber: string
} & CaptchaParams

export type RequestAccountRecoveryParams = EmailRequestAccountRecoveryParams | SmsRequestAccountRecoveryParams

type AccessTokenUpdatePasswordParams = {
  /** Without a verification code, the API identifies the user by this token: the call fails without it. */
  accessToken?: string
  password: string
  oldPassword?: string
}
type EmailVerificationCodeUpdatePasswordParams = {
  accessToken?: string
  email: string
  verificationCode: string
  password: string
}

export type RemoveSessionDeviceParams = {
  accessToken: string
  sessionDeviceId: string
}

type SmsVerificationCodeUpdatePasswordParams = {
  accessToken?: string
  phoneNumber: string
  verificationCode: string
  password: string
}
export type UpdatePasswordParams =
  AccessTokenUpdatePasswordParams | EmailVerificationCodeUpdatePasswordParams | SmsVerificationCodeUpdatePasswordParams

export type GetUserParams = {
  accessToken: string
  fields?: string
}

export type UnlinkParams = {
  accessToken: string
  identityId: string
  /** Keeps the identity's data in a lite profile instead of discarding it. */
  keepInLiteProfile?: boolean
}

export type UpdatePhoneNumberParams = {
  accessToken: string
  phoneNumber: string
}

export type UpdateProfileParams = {
  accessToken: string
  redirectUrl?: string
  /**
   * The API only updates `email`, `phoneNumber`, `givenName`, `middleName`, `familyName`, `name`, `nickname`,
   * `username`, `birthdate`, `gender`, `addresses`, `picture`, `company`, `locale`, `customFields`, `consents`
   * and `customIdentifier`. Any other field is silently ignored.
   */
  data: Partial<Profile>
}

export type VerifyPhoneNumberParams = {
  accessToken: string
  phoneNumber: string
  verificationCode: string
}

export type VerifyEmailParams = {
  email: string
  verificationCode: string
  accessToken: string
}

/**
 * The profile methods of `createClient()`. Requests are made by the API layer; this keeps the shapes
 * `createClient()` has always accepted and returned, and the `profile_updated` events.
 */
export default class ProfileClient {
  private api: ApiClient
  private eventManager: IdentityEventManager

  constructor(props: { api: ApiClient; eventManager: IdentityEventManager }) {
    this.api = props.api
    this.eventManager = props.eventManager
  }

  listSessionDevices(accessToken: string): Promise<SessionDevice[]> {
    return this.api.sessionDevices.list({ accessToken }).then((res) => res.sessionDevices)
  }

  removeSessionDevice({ accessToken, sessionDeviceId }: RemoveSessionDeviceParams): Promise<void> {
    return this.api.sessionDevices.delete({ accessToken, id: sessionDeviceId })
  }

  getSignupData(signupToken: string): Promise<OpenIdUser> {
    return this.api.signupData({ token: signupToken })
  }

  getUser(params: GetUserParams): Promise<Profile> {
    return this.api.userinfo(params)
  }

  requestAccountRecovery(params: RequestAccountRecoveryParams): Promise<void> {
    return this.api.accountRecovery(params)
  }

  requestPasswordReset(params: RequestPasswordResetParams): Promise<void> {
    return this.api.forgotPassword(params)
  }

  sendEmailVerification(params: EmailVerificationParams): Promise<EmailVerificationResponse> {
    return this.api.sendEmailVerification(params)
  }

  sendPhoneNumberVerification(params: PhoneNumberVerificationParams): Promise<PhoneNumberVerificationResponse> {
    return this.api.sendPhoneNumberVerification(params)
  }

  /** Resolves with the profile, or with nothing when unlinking leaves no profile behind. */
  unlink(params: UnlinkParams): Promise<Profile | void> {
    return this.api.unlink(params)
  }

  updateEmail({ accessToken, email, redirectUrl, captchaToken, captchaProvider }: UpdateEmailParams): Promise<Profile> {
    // Callers pass form data spread into the parameters: only the fields of the request may be sent.
    return this.api.updateEmail({ accessToken, email, redirectUrl, captchaToken, captchaProvider })
  }

  updatePhoneNumber(params: UpdatePhoneNumberParams): Promise<Profile> {
    return this.api.updatePhoneNumber(params)
  }

  updateProfile({ accessToken, redirectUrl, data }: UpdateProfileParams): Promise<void> {
    return this.api
      .updateProfile({ ...data, accessToken, redirectUrl })
      .then(() => this.eventManager.fireEvent('profile_updated', data))
  }

  updatePassword(params: UpdatePasswordParams): Promise<void> {
    return this.api.updatePassword(params)
  }

  verifyPhoneNumber(params: VerifyPhoneNumberParams): Promise<void> {
    const { phoneNumber } = params
    return this.api
      .verifyPhoneNumber(params)
      .then(() => this.eventManager.fireEvent('profile_updated', { phoneNumber, phoneNumberVerified: true }))
  }

  verifyEmail(params: VerifyEmailParams): Promise<void> {
    const { email } = params
    return this.api
      .verifyEmail(params)
      .then(() => this.eventManager.fireEvent('profile_updated', { email, emailVerified: true }))
  }
}
