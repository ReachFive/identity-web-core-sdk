/**
 * Server-side account settings, fetched once at client creation.
 */
import type { Consent } from './consents'
import type { CustomField } from './customFields'
import type { PasswordPolicy } from './password'

export type LoginTypeAllowed = {
  email: boolean
  phoneNumber: boolean
  customIdentifier: boolean
}

/**
 * A custom social provider, as configured on the account. The button colors are absent when they are not configured.
 */
export type Provider = {
  key: string
  name: string
  color: string
  btnBackgroundColor?: string
  btnBorderColor?: string
  btnTextColor?: string
  icon: string
  /** The scope requested from the provider. */
  scope?: string[]
}

/**
 * A ReachFive account's configuration, returned by `GET /identity/v1/config`.
 *
 * Several of these fields gate behaviour at runtime rather than merely describing it: `sso` decides
 * whether requests send cookies, `isPublic` and `pkceEnforced` decide which OAuth flow is allowed,
 * and `scope` supplies the default scopes.
 */
export type RemoteSettings = {
  sso: boolean
  sms: boolean
  webAuthn: boolean
  language: string
  countryCode?: string
  pkceEnforced: boolean
  isPublic: boolean
  scope?: string
  socialProviders: string[]
  customProviders?: Record<string, Provider>
  googleClientId?: string
  passwordPolicy: PasswordPolicy
  consents?: Consent[]
  customFields: CustomField[]
  addressFields?: CustomField[]
  resourceBaseUrl: string
  mfaSmsEnabled: boolean
  mfaEmailEnabled: boolean
  /** Whether a passkey can be used as a second factor. */
  mfaWebauthnEnabled: boolean
  rbaEnabled: boolean
  isImplicitFlowForbidden: boolean
  loginTypeAllowed: LoginTypeAllowed
  /** The number of digits of the verification codes the account sends (email, SMS). */
  verificationCodeLength: number
  /** The wrong codes a verification code accepts before it is deleted. */
  verificationCodeMaxTrials: number
  /** The codes a single step-up token can send, the first one included. */
  stepUpTokenMaxUses: number
  /** The days a device stays trusted after the user ticks "Trust this device". */
  trustedDeviceLifetime: number
}
