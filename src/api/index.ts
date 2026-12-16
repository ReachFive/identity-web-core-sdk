/**
 * `@reachfive/identity-core/api`: the Identity API, without a browser.
 *
 * Types are listed one by one rather than re-exported with `export type *`: the declaration bundler
 * turns the latter into value exports, which would promise values the bundle does not have.
 */
export { createApiClient } from './client'
export type { CreateApiClientOptions } from './client'
export type { ApiClient } from './build'
export { ApiError } from './http/errors'
export type { CorrelationIdProvider } from './http/middleware'
export type { Fetch } from './http/transport'
export type {
  UserinfoRequest,
  UpdateEmailRequest,
  UpdatePasswordRequest,
  UpdatePhoneNumberRequest,
  UpdateProfileRequest,
  SendEmailVerificationRequest,
  SendPhoneNumberVerificationRequest,
  VerifyEmailRequest,
  VerifyPhoneNumberRequest,
  UnlinkRequest,
  ListSessionDevicesRequest,
  DeleteSessionDeviceRequest,
  ForgotPasswordRequest,
  AccountRecoveryRequest,
  SignupDataRequest,
  ProfileApi
} from './endpoints/profile'
export type {
  AuthenticationToken,
  CaptchaParams,
  CaptchaProvider,
  Consent,
  ConsentStatus,
  ConsentType,
  ConsentVersion,
  ConsentVersions,
  CustomField,
  CustomFieldType,
  CustomFieldsValues,
  EmailVerificationResponse,
  Emails,
  FacebookIdForPage,
  FieldError,
  Friend,
  Identity,
  Interest,
  LabelTranslation,
  Like,
  LoginSummary,
  LoginTypeAllowed,
  OpenIdAddress,
  OpenIdUser,
  OrchestrationToken,
  PasswordPolicy,
  PasswordStrengthScore,
  PasswordlessResponse,
  PasswordlessSignupData,
  PhoneNumberVerificationResponse,
  Profile,
  ProfileAddress,
  Provider,
  ProviderInfos,
  ProviderMetadata,
  RemoteSettings,
  Scope,
  SelectableValue,
  SessionDevice,
  SessionDeviceListResponse,
  SessionInfo,
  SignupProfile,
  SignupProfileData,
  SuspensionInformation,
  SuspensionStatus,
  ThirdPartyGrant,
  TokenRevocationRecord,
  TokenType,
  TrustedDevice,
  TrustedDeviceMetadata,
  UserConsent,
  UserConsentVersion,
  UserConsents
} from './models'
