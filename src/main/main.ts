import type { AuthOptions } from './authOptions'
import type { AuthResult } from './authResult'
import { initCordovaCallbackIfNecessary } from './cordovaHelper'
import type { ApiClientConfig, Config } from './config'
import { createBootstrapHttp, createBrowserHttp } from './http'
import type { Events } from './identityEventManager'
import createEventManager from './identityEventManager'
import type {
  DeleteTrustedDeviceParams,
  ListTrustedDevicesResponse,
  RemoveMfaEmailParams,
  RemoveMfaPhoneNumberParams,
  RemoveMfaTotpParams,
  StartMfaEmailRegistrationParams,
  StartMfaEmailRegistrationResponse,
  StartMfaPhoneNumberRegistrationParams,
  StartMfaPhoneNumberRegistrationResponse,
  StartMfaTotpRegistrationParams,
  StartMfaTotpRegistrationResponse,
  StepUpParams,
  StepUpTotpParams,
  VerifyMfaEmailRegistrationParams,
  VerifyMfaPasswordlessParams,
  VerifyMfaPhoneNumberRegistrationParams,
  VerifyMfaTotpRegistrationParams
} from './mfaClient'
import MfaClient from './mfaClient'
import type {
  EmailVerificationResponse,
  OpenIdUser,
  PasswordStrength,
  PasswordlessResponse,
  PhoneNumberVerificationResponse,
  Profile,
  RemoteSettings,
  SessionDevice,
  SessionInfo
} from '../api/models'
import { MFA } from '../api/models'
import type {
  LoginWithCredentialsParams,
  LoginWithCustomTokenParams,
  LoginWithPasswordParams,
  LogoutParams,
  PasswordlessParams,
  RefreshTokenParams,
  RevocationParams,
  SignupParams,
  SingleFactorPasswordlessParams,
  StepUpPasswordlessParams,
  TokenRequestParameters,
  VerifyPasswordlessParams
} from './oAuthClient'
import OAuthClient from './oAuthClient'
import type { WithPkceParams } from './pkceService'
import type {
  EmailVerificationParams,
  GetUserParams,
  PhoneNumberVerificationParams,
  RemoveSessionDeviceParams,
  RequestAccountRecoveryParams,
  RequestPasswordResetParams,
  UnlinkParams,
  UpdateEmailParams,
  UpdatePasswordParams,
  UpdatePhoneNumberParams,
  UpdateProfileParams,
  VerifyEmailParams,
  VerifyPhoneNumberParams
} from './profileClient'
import ProfileClient from './profileClient'
import createUrlParser from './urlParser'
import type { ResetPasskeysParams } from './webAuthnClient'
import WebAuthnClient from './webAuthnClient'
import type {
  DeviceCredential,
  LoginWithWebAuthnParams,
  SignupWithWebAuthnParams,
  StepUpWithWebAuthnParams
} from './webAuthnService'
import CredentialsResponse = MFA.CredentialsResponse
import StepUpResponse = MFA.StepUpResponse
import TotpCredential = MFA.TotpCredential

export { AuthOptions } from './authOptions'
export { ApiClientConfig, Config } from './config'
export { AuthResult } from './authResult'
export * from '../api/models'
export * from './oAuthClient'
export {
  DeviceCredential,
  LoginWithWebAuthnParams,
  SignupWithWebAuthnParams,
  StepUpWithWebAuthnParams
} from './webAuthnService'
// `AuthResult.idTokenPayload` has always been typed with these, but they were never exported, so
// consumers could not name the type they were already handed.
export type { Gender, IdTokenAddress, IdTokenPayload } from '../utils/jwt'

// The sub-client parameter and response types are named all over the `Client` signature below.
// They used to reach consumers through `es/main/<module>` deep imports; the bundled declarations
// no longer publish those paths, so the entry point has to re-export them explicitly.
export type { CaptchaParams, CaptchaProvider } from './captcha'
export type { Events } from './identityEventManager'
export type {
  DeleteTrustedDeviceParams,
  ListTrustedDevicesResponse,
  RemoveMfaEmailParams,
  RemoveMfaPhoneNumberParams,
  RemoveMfaTotpParams,
  StartMfaEmailRegistrationParams,
  StartMfaEmailRegistrationResponse,
  StartMfaPhoneNumberRegistrationParams,
  StartMfaPhoneNumberRegistrationResponse,
  StartMfaTotpRegistrationParams,
  StartMfaTotpRegistrationResponse,
  StepUpParams,
  StepUpTotpParams,
  VerifyMfaEmailRegistrationParams,
  VerifyMfaPasswordlessParams,
  VerifyMfaPhoneNumberRegistrationParams,
  VerifyMfaTotpRegistrationParams
} from './mfaClient'
export type { WithPkceParams } from './pkceService'
export type {
  EmailVerificationParams,
  GetUserParams,
  PhoneNumberVerificationParams,
  RemoveSessionDeviceParams,
  RequestAccountRecoveryParams,
  RequestPasswordResetParams,
  UnlinkParams,
  UpdateEmailParams,
  UpdatePasswordParams,
  UpdatePhoneNumberParams,
  UpdateProfileParams,
  VerifyEmailParams,
  VerifyPhoneNumberParams
} from './profileClient'
export type { ResetPasskeysParams } from './webAuthnClient'

export type Client = {
  addNewWebAuthnDevice: (accessToken: string, friendlyName?: string) => Promise<void>
  achieveStepUpWithTotp: (params: StepUpTotpParams) => Promise<AuthResult>
  achieveStepUpWithWebAuthn: (params: StepUpWithWebAuthnParams) => Promise<AuthResult>
  checkSession: (options?: WithPkceParams<AuthOptions>) => Promise<AuthResult>
  checkUrlFragment: (url?: string) => boolean
  exchangeAuthorizationCodeWithPkce: (params: TokenRequestParameters) => Promise<AuthResult>
  getMfaStepUpToken: (params: WithPkceParams<StepUpParams>) => Promise<StepUpResponse>
  getPasswordStrength: (password: string) => Promise<PasswordStrength>
  getSessionInfo: () => Promise<SessionInfo>
  getSignupData: (signupToken: string) => Promise<OpenIdUser>
  getUser: (params: GetUserParams) => Promise<Profile>
  listMfaCredentials: (accessToken: string) => Promise<CredentialsResponse>
  listSessionDevices: (accessToken: string) => Promise<SessionDevice[]>
  listTrustedDevices: (accessToken: string) => Promise<ListTrustedDevicesResponse>
  listWebAuthnDevices: (accessToken: string) => Promise<DeviceCredential[]>
  loginFromSession: (options?: WithPkceParams<AuthOptions>) => Promise<void>
  loginWithCredentials: (params: LoginWithCredentialsParams) => Promise<AuthResult>
  /**
   * @deprecated The API has no custom token login endpoint: this redirects to a page that does not exist.
   */
  loginWithCustomToken: (params: LoginWithCustomTokenParams) => Promise<void>
  loginWithPassword: (params: LoginWithPasswordParams) => Promise<AuthResult>
  instantiateOneTap: (opts?: AuthOptions) => void
  loginWithSocialProvider: (provider: string, options?: WithPkceParams<AuthOptions>) => Promise<void | InAppBrowser>
  loginWithWebAuthn: (params: LoginWithWebAuthnParams) => Promise<AuthResult>
  logout: (params?: LogoutParams, revocationParams?: RevocationParams) => Promise<void>
  off: <K extends keyof Events>(eventName: K, listener: (payload: Events[K]) => void) => void
  on: <K extends keyof Events>(eventName: K, listener: (payload: Events[K]) => void) => void
  refreshTokens: (params: RefreshTokenParams) => Promise<AuthResult>
  remoteSettings: Promise<RemoteSettings>
  removeMfaEmail: (params: RemoveMfaEmailParams) => Promise<void>
  removeMfaPhoneNumber: (params: RemoveMfaPhoneNumberParams) => Promise<void>
  removeMfaTotp: (params: RemoveMfaTotpParams) => Promise<void>
  removeSessionDevice: (params: RemoveSessionDeviceParams) => Promise<void>
  removeTrustedDevice: (params: DeleteTrustedDeviceParams) => Promise<void>
  removeWebAuthnDevice: (accessToken: string, deviceId: string) => Promise<void>
  requestAccountRecovery: (params: RequestAccountRecoveryParams) => Promise<void>
  requestPasswordReset: (params: RequestPasswordResetParams) => Promise<void>
  resetPasskeys: (params: ResetPasskeysParams) => Promise<void>
  sendEmailVerification: (params: EmailVerificationParams) => Promise<EmailVerificationResponse>
  sendPhoneNumberVerification: (params: PhoneNumberVerificationParams) => Promise<PhoneNumberVerificationResponse>
  signup: (params: SignupParams) => Promise<AuthResult>
  signupWithWebAuthn: (params: SignupWithWebAuthnParams, auth?: AuthOptions) => Promise<AuthResult>
  startMfaEmailRegistration: (params: StartMfaEmailRegistrationParams) => Promise<StartMfaEmailRegistrationResponse>
  startMfaPhoneNumberRegistration: (
    params: StartMfaPhoneNumberRegistrationParams
  ) => Promise<StartMfaPhoneNumberRegistrationResponse>
  startMfaTotpRegistration: (params: StartMfaTotpRegistrationParams) => Promise<StartMfaTotpRegistrationResponse>
  startPasswordless: {
    /** Single-factor passwordless: the API answers with no body. */
    (
      params: SingleFactorPasswordlessParams,
      options?: Omit<WithPkceParams<AuthOptions>, 'useWebMessage'>
    ): Promise<void>
    /** Step-up passwordless: the API answers with the challenge to verify. */
    (
      params: StepUpPasswordlessParams,
      options?: Omit<WithPkceParams<AuthOptions>, 'useWebMessage'>
    ): Promise<PasswordlessResponse>
    /** For callers holding the `PasswordlessParams` union, which neither overload above accepts. */
    (
      params: PasswordlessParams,
      options?: Omit<WithPkceParams<AuthOptions>, 'useWebMessage'>
    ): Promise<PasswordlessResponse | void>
  }
  /** Resolves with the profile, or with nothing when unlinking leaves no profile behind. */
  unlink: (params: UnlinkParams) => Promise<Profile | void>
  updateEmail: (params: UpdateEmailParams) => Promise<Profile>
  updatePassword: (params: UpdatePasswordParams) => Promise<void>
  updatePhoneNumber: (params: UpdatePhoneNumberParams) => Promise<Profile>
  updateProfile: (params: UpdateProfileParams) => Promise<void>
  verifyEmail: (params: VerifyEmailParams) => Promise<void>
  verifyMfaEmailRegistration: (params: VerifyMfaEmailRegistrationParams) => Promise<MFA.EmailCredential>
  verifyMfaPasswordless: (params: VerifyMfaPasswordlessParams) => Promise<AuthResult>
  verifyMfaPhoneNumberRegistration: (params: VerifyMfaPhoneNumberRegistrationParams) => Promise<MFA.PhoneCredential>
  verifyMfaTotpRegistration: (params: VerifyMfaTotpRegistrationParams) => Promise<TotpCredential>
  verifyPasswordless: (params: VerifyPasswordlessParams, options?: AuthOptions) => Promise<AuthResult | void>
  verifyPhoneNumber: (params: VerifyPhoneNumberParams) => Promise<void>
}

function checkParam<T>(data: T, key: keyof T) {
  const value = data[key]
  if (value === undefined || value === null) {
    throw new Error(`The reach5 creation config has errors: ${key as string} is not set`)
  }
}

export function createClient(creationConfig: Config): Client {
  checkParam(creationConfig, 'domain')
  checkParam(creationConfig, 'clientId')

  const { domain, clientId, googleVariant, language, locale, webAuthnOrigin } = creationConfig

  const eventManager = createEventManager()

  const urlParser = createUrlParser(eventManager)

  initCordovaCallbackIfNecessary(urlParser)

  const baseUrl = `https://${domain}`

  const remoteSettings = createBootstrapHttp(baseUrl).get<RemoteSettings>('/identity/v1/config', {
    query: { clientId, lang: language, googleVariant }
  })

  const apiClients = remoteSettings.then((remoteConfig) => {
    const { language, sso } = remoteConfig

    const params = new URLSearchParams(window.location.search)
    const orchestrationToken = params.get('r5_request_token') || undefined

    const config: ApiClientConfig = {
      clientId,
      baseUrl,
      orchestrationToken,
      ...remoteConfig
    }

    const http = createBrowserHttp({
      baseUrl,
      language,
      acceptCookies: sso,
      locale
    })

    const oAuthClient = new OAuthClient({
      config,
      http,
      eventManager
    })
    const mfaClient = new MfaClient({
      config,
      http,
      oAuthClient
    })
    oAuthClient.setMfaClient(mfaClient)

    return {
      oAuth: oAuthClient,
      mfa: mfaClient,
      webAuthn: new WebAuthnClient({
        config,
        http,
        eventManager,
        oAuthClient
      }),
      profile: new ProfileClient({
        config,
        http,
        eventManager
      })
    }
  })

  function addNewWebAuthnDevice(accessToken: string, friendlyName?: string) {
    return apiClients.then((clients) =>
      clients.webAuthn.addNewWebAuthnDevice(accessToken, friendlyName, webAuthnOrigin)
    )
  }

  function checkSession(options: AuthOptions = {}) {
    return apiClients.then((clients) => clients.oAuth.checkSession(options))
  }

  function checkUrlFragment(url: string = window.location.href): boolean {
    const authResponseDetected = urlParser.checkUrlFragment(url)
    if (authResponseDetected && url === window.location.href) {
      window.location.hash = ''
    }
    return authResponseDetected
  }

  function exchangeAuthorizationCodeWithPkce(params: TokenRequestParameters) {
    return apiClients.then((clients) => clients.oAuth.exchangeAuthorizationCodeWithPkce(params))
  }

  function getPasswordStrength(password: string) {
    return apiClients.then((clients) => clients.oAuth.getPasswordStrength(password))
  }

  function getMfaStepUpToken(params: StepUpParams) {
    return apiClients.then((clients) => clients.mfa.getMfaStepUpToken(params))
  }

  function getSessionInfo() {
    return apiClients.then((clients) => clients.oAuth.getSessionInfo())
  }

  function getSignupData(signupToken: string) {
    return apiClients.then((clients) => clients.profile.getSignupData(signupToken))
  }

  function getUser(params: GetUserParams) {
    return apiClients.then((clients) => clients.profile.getUser(params))
  }

  function listMfaCredentials(accessToken: string) {
    return apiClients.then((clients) => clients.mfa.listMfaCredentials(accessToken))
  }

  function listSessionDevices(accessToken: string) {
    return apiClients.then((clients) => clients.profile.listSessionDevices(accessToken))
  }

  function listWebAuthnDevices(accessToken: string) {
    return apiClients.then((clients) => clients.webAuthn.listWebAuthnDevices(accessToken))
  }

  function loginFromSession(options: AuthOptions = {}) {
    return apiClients.then((clients) => clients.oAuth.loginFromSession(options))
  }

  function loginWithCredentials(params: LoginWithCredentialsParams) {
    return apiClients.then((clients) => clients.oAuth.loginWithCredentials(params))
  }

  function loginWithCustomToken(params: LoginWithCustomTokenParams) {
    return apiClients.then((clients) => clients.oAuth.loginWithCustomToken(params))
  }

  function loginWithPassword(params: LoginWithPasswordParams) {
    return apiClients.then((clients) => clients.oAuth.loginWithPassword(params))
  }

  function instantiateOneTap(opts: AuthOptions = {}) {
    return apiClients.then((clients) => clients.oAuth.instantiateOneTap(opts))
  }

  function listTrustedDevices(accessToken: string) {
    return apiClients.then((clients) => clients.mfa.listTrustedDevices(accessToken))
  }

  function loginWithSocialProvider(provider: string, options: WithPkceParams<AuthOptions> = {}) {
    return apiClients.then((clients) => clients.oAuth.loginWithSocialProvider(provider, options))
  }

  function loginWithWebAuthn(params: LoginWithWebAuthnParams) {
    return apiClients.then((clients) =>
      clients.webAuthn.loginWithWebAuthn({
        ...params,
        webAuthnOrigin
      })
    )
  }

  function achieveStepUpWithWebAuthn(params: StepUpWithWebAuthnParams) {
    return apiClients.then((clients) =>
      clients.webAuthn.achieveStepUpWithWebAuthn({
        ...params,
        webAuthnOrigin
      })
    )
  }

  function achieveStepUpWithTotp(params: StepUpTotpParams) {
    return apiClients.then((clients) => clients.mfa.achieveStepUpWithTotp(params))
  }

  function logout(params: LogoutParams = {}, revocationParams?: RevocationParams) {
    return apiClients.then((clients) => clients.oAuth.logout(params, revocationParams))
  }

  function off<K extends keyof Events>(eventName: K, listener: (payload: Events[K]) => void): void {
    return eventManager.off(eventName, listener)
  }

  function on<K extends keyof Events>(eventName: K, listener: (payload: Events[K]) => void): void {
    eventManager.on(eventName, listener)

    if ((eventName as string) === 'authenticated' || (eventName as string) === 'authentication_failed') {
      // This call must be asynchronous to ensure the listener cannot be called synchronously
      // (this type of behavior is generally unexpected for the developer)
      setTimeout(() => checkUrlFragment(), 0)
    }
  }

  function refreshTokens(params: RefreshTokenParams) {
    return apiClients.then((clients) => clients.oAuth.refreshTokens(params))
  }

  function removeMfaEmail(params: RemoveMfaEmailParams) {
    return apiClients.then((clients) => clients.mfa.removeMfaEmail(params))
  }

  function removeMfaPhoneNumber(params: RemoveMfaPhoneNumberParams) {
    return apiClients.then((clients) => clients.mfa.removeMfaPhoneNumber(params))
  }

  function removeMfaTotp(params: RemoveMfaTotpParams) {
    return apiClients.then((clients) => clients.mfa.removeMfaTotp(params))
  }

  function removeSessionDevice(params: RemoveSessionDeviceParams) {
    return apiClients.then((clients) => clients.profile.removeSessionDevice(params))
  }

  function removeTrustedDevice(params: DeleteTrustedDeviceParams) {
    return apiClients.then((clients) => clients.mfa.deleteTrustedDevices(params))
  }

  function removeWebAuthnDevice(accessToken: string, deviceId: string) {
    return apiClients.then((clients) => clients.webAuthn.removeWebAuthnDevice(accessToken, deviceId))
  }

  function requestAccountRecovery(params: RequestAccountRecoveryParams) {
    return apiClients.then((clients) => clients.profile.requestAccountRecovery(params))
  }
  function requestPasswordReset(params: RequestPasswordResetParams) {
    return apiClients.then((clients) => clients.profile.requestPasswordReset(params))
  }

  function resetPasskeys(params: ResetPasskeysParams) {
    return apiClients.then((clients) =>
      clients.webAuthn.resetPasskeys({
        ...params,
        webAuthnOrigin
      })
    )
  }

  function sendEmailVerification(params: EmailVerificationParams) {
    return apiClients.then((clients) => clients.profile.sendEmailVerification(params))
  }

  function sendPhoneNumberVerification(params: PhoneNumberVerificationParams) {
    return apiClients.then((clients) => clients.profile.sendPhoneNumberVerification(params))
  }

  function signup(params: SignupParams) {
    return apiClients.then((clients) => clients.oAuth.signup(params))
  }

  function signupWithWebAuthn(params: SignupWithWebAuthnParams, auth?: AuthOptions) {
    return apiClients.then((clients) =>
      clients.webAuthn.signupWithWebAuthn(
        {
          ...params,
          webAuthnOrigin
        },
        auth
      )
    )
  }

  function startMfaEmailRegistration(params: StartMfaEmailRegistrationParams) {
    return apiClients.then((clients) => clients.mfa.startMfaEmailRegistration(params))
  }

  function startMfaPhoneNumberRegistration(params: StartMfaPhoneNumberRegistrationParams) {
    return apiClients.then((clients) => clients.mfa.startMfaPhoneNumberRegistration(params))
  }

  function startMfaTotpRegistration(params: StartMfaTotpRegistrationParams) {
    return apiClients.then((clients) => clients.mfa.startMfaTotpRegistration(params))
  }

  function startPasswordless(
    params: SingleFactorPasswordlessParams,
    options?: WithPkceParams<AuthOptions>
  ): Promise<void>
  function startPasswordless(
    params: StepUpPasswordlessParams,
    options?: WithPkceParams<AuthOptions>
  ): Promise<PasswordlessResponse>
  function startPasswordless(
    params: PasswordlessParams,
    options?: WithPkceParams<AuthOptions>
  ): Promise<PasswordlessResponse | void>
  function startPasswordless(params: PasswordlessParams, options: WithPkceParams<AuthOptions> = {}) {
    return apiClients.then((clients) => clients.oAuth.startPasswordless(params, options))
  }

  function unlink(params: UnlinkParams) {
    return apiClients.then((clients) => clients.profile.unlink(params))
  }

  function updateEmail(params: UpdateEmailParams) {
    return apiClients.then((clients) => clients.profile.updateEmail(params))
  }

  function updatePassword(params: UpdatePasswordParams) {
    return apiClients.then((clients) => clients.profile.updatePassword(params))
  }

  function updatePhoneNumber(params: UpdatePhoneNumberParams) {
    return apiClients.then((clients) => clients.profile.updatePhoneNumber(params))
  }

  function updateProfile(params: UpdateProfileParams) {
    return apiClients.then((clients) => clients.profile.updateProfile(params))
  }

  function verifyEmail(params: VerifyEmailParams) {
    return apiClients.then((clients) => clients.profile.verifyEmail(params))
  }

  function verifyMfaEmailRegistration(params: VerifyMfaEmailRegistrationParams) {
    return apiClients.then((clients) => clients.mfa.verifyMfaEmailRegistration(params))
  }

  function verifyMfaPasswordless(params: VerifyMfaPasswordlessParams) {
    return apiClients.then((clients) => clients.mfa.verifyMfaPasswordless(params))
  }

  function verifyMfaPhoneNumberRegistration(params: VerifyMfaPhoneNumberRegistrationParams) {
    return apiClients.then((clients) => clients.mfa.verifyMfaPhoneNumberRegistration(params))
  }

  function verifyMfaTotpRegistration(params: VerifyMfaTotpRegistrationParams) {
    return apiClients.then((clients) => clients.mfa.verifyMfaTotpRegistration(params))
  }

  function verifyPasswordless(params: VerifyPasswordlessParams, auth?: AuthOptions) {
    return apiClients.then((clients) => clients.oAuth.verifyPasswordless(params, auth))
  }

  function verifyPhoneNumber(params: VerifyPhoneNumberParams) {
    return apiClients.then((clients) => clients.profile.verifyPhoneNumber(params))
  }

  return {
    addNewWebAuthnDevice,
    achieveStepUpWithTotp,
    achieveStepUpWithWebAuthn,
    checkSession,
    checkUrlFragment,
    exchangeAuthorizationCodeWithPkce,
    getMfaStepUpToken,
    getPasswordStrength,
    getSessionInfo,
    getSignupData,
    getUser,
    listMfaCredentials,
    listSessionDevices,
    listTrustedDevices,
    listWebAuthnDevices,
    loginFromSession,
    loginWithCredentials,
    loginWithCustomToken,
    loginWithPassword,
    instantiateOneTap,
    loginWithSocialProvider,
    loginWithWebAuthn,
    logout,
    off,
    on,
    refreshTokens,
    remoteSettings,
    removeMfaEmail,
    removeMfaPhoneNumber,
    removeMfaTotp,
    removeSessionDevice,
    removeTrustedDevice,
    removeWebAuthnDevice,
    requestAccountRecovery,
    resetPasskeys,
    requestPasswordReset,
    sendEmailVerification,
    sendPhoneNumberVerification,
    signup,
    signupWithWebAuthn,
    startMfaEmailRegistration,
    startMfaPhoneNumberRegistration,
    startMfaTotpRegistration,
    startPasswordless,
    unlink,
    updateEmail,
    updatePassword,
    updatePhoneNumber,
    updateProfile,
    verifyEmail,
    verifyMfaEmailRegistration,
    verifyMfaPasswordless,
    verifyMfaPhoneNumberRegistration,
    verifyMfaTotpRegistration,
    verifyPasswordless,
    verifyPhoneNumber
  }
}
