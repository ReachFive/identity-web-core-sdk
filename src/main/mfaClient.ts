import type { AuthOptions } from './authOptions'
import type { AuthResult } from './authResult'
import { enrichAuthResult } from './authResult'
import type { Http } from '../api/http/pipeline'
import type { ApiClientConfig } from './config'
import type { TrustedDevice } from '../api/models'
import { MFA } from '../api/models'
import type OAuthClient from './oAuthClient'
import type { WithPkceParams } from './pkceService'
import CredentialsResponse = MFA.CredentialsResponse
import EmailCredential = MFA.EmailCredential
import StepUpResponse = MFA.StepUpResponse
import PhoneCredential = MFA.PhoneCredential
import { toQueryString } from '../utils/queryString'
import { getStepUpContext, removeStepUpContext, storeStepUpContext } from './stepUpContextService'
import TotpCredential = MFA.TotpCredential

export type RemoveMfaEmailParams = {
  accessToken: string
}

export type RemoveMfaPhoneNumberParams = {
  accessToken: string
  phoneNumber: string
}

export type RemoveMfaTotpParams = {
  accessToken: string
}

export type StartMfaEmailRegistrationParams = {
  accessToken: string
  trustDevice?: boolean
  action?: string
  /**
   * Used to build the verification link (`{{link}}`) of the email template; ignored if the template has none.
   * Defaults to the URL configured on the account. Must be an allowed redirect URI of the client.
   */
  redirectUrl?: string
}

export type StartMfaEmailRegistrationResponse =
  { status: 'email_sent' } | { status: 'enabled'; credential: EmailCredential }

export type StartMfaPhoneNumberRegistrationParams = {
  accessToken: string
  phoneNumber: string
  trustDevice?: boolean
  action?: string
}

export type StartMfaPhoneNumberRegistrationResponse =
  { status: 'sms_sent' } | { status: 'enabled'; credential: PhoneCredential }

export type StartMfaTotpRegistrationParams = {
  accessToken: string
}

export type StartMfaTotpRegistrationResponse = {
  totpAuthUri: string
  secret: string
}

export type StepUpParams = {
  options?: WithPkceParams<AuthOptions>
  accessToken?: string
  tkn?: string
  action?: string
}

export type VerifyMfaEmailRegistrationParams = {
  accessToken: string
  verificationCode: string
  trustDevice?: boolean
}

export type VerifyMfaPasswordlessParams = {
  challengeId: string
  verificationCode: string
  trustDevice?: boolean
}

export type VerifyMfaPhoneNumberRegistrationParams = {
  accessToken: string
  verificationCode: string
  trustDevice?: boolean
}

export type VerifyMfaTotpRegistrationParams = {
  accessToken: string
  verificationCode: string
  trustDevice?: boolean
}

export type DeleteTrustedDeviceParams = {
  accessToken: string
  trustedDeviceId: string
}
export type ListTrustedDevicesResponse = {
  trustedDevices: TrustedDevice[]
}

export type StepUpTotpParams = {
  stepUpToken: string
  verificationCode: string
  trustDevice?: boolean
}

/**
 * Identity Rest API Client
 */
export default class MfaClient {
  private config: ApiClientConfig
  private http: Http
  private oAuthClient: OAuthClient

  private credentialsUrl: string
  private emailCredentialUrl: string
  private emailCredentialVerifyUrl: string
  private passwordlessVerifyAuthCodeUrl: string
  private passwordlessVerifyUrl: string
  private phoneNumberCredentialUrl: string
  private phoneNumberCredentialVerifyUrl: string
  private stepUpUrl: string
  private trustedDeviceUrl: string
  private totpCredentialUrl: string
  private totpCredentialStartUrl: string
  private totpCredentialVerifyUrl: string
  private totpAchieveStepUpUrl: string

  constructor(props: { config: ApiClientConfig; http: Http; oAuthClient: OAuthClient }) {
    this.http = props.http
    this.oAuthClient = props.oAuthClient
    this.config = props.config

    this.credentialsUrl = '/identity/v1/mfa/credentials'
    this.emailCredentialUrl = `${this.credentialsUrl}/emails`
    this.emailCredentialVerifyUrl = `${this.emailCredentialUrl}/verify`
    this.passwordlessVerifyUrl = '/identity/v1/passwordless/verify'
    this.passwordlessVerifyAuthCodeUrl = '/identity/v1/verify-auth-code'
    this.phoneNumberCredentialUrl = `${this.credentialsUrl}/phone-numbers`
    this.phoneNumberCredentialVerifyUrl = `${this.phoneNumberCredentialUrl}/verify`
    this.stepUpUrl = '/identity/v1/mfa/stepup'
    this.trustedDeviceUrl = '/identity/v1/mfa/trusteddevices'
    this.totpCredentialUrl = `${this.credentialsUrl}/totp`
    this.totpCredentialStartUrl = `${this.totpCredentialUrl}/start`
    this.totpCredentialVerifyUrl = `${this.totpCredentialUrl}/verify`
    this.totpAchieveStepUpUrl = '/identity/v1/totp/stepup/verify'
  }

  getMfaStepUpToken(params: WithPkceParams<StepUpParams>): Promise<StepUpResponse> {
    const authParams = this.oAuthClient.authParams(params.options ?? {})
    const correctedAuthParams = this.config.orchestrationToken
      ? Promise.resolve(authParams)
      : this.oAuthClient.getPkceParams(authParams).then((challenge) => ({ ...authParams, ...challenge }))

    return correctedAuthParams.then((authRequest) =>
      this.http
        .post<StepUpResponse>(this.stepUpUrl, {
          body: {
            ...authRequest,
            tkn: params.tkn,
            action: params.action
          },
          accessToken: params.accessToken
        })
        .then((stepUpResponse) => {
          storeStepUpContext(stepUpResponse.token, {
            // An orchestrated flow should always redirect
            responseMode: this.config.orchestrationToken ? undefined : authParams.responseMode,
            redirectUri: authParams.redirectUri
          })
          return stepUpResponse
        })
    )
  }

  listMfaCredentials(accessToken: string): Promise<CredentialsResponse> {
    return this.http.get<CredentialsResponse>(this.credentialsUrl, {
      accessToken
    })
  }

  removeMfaEmail(params: RemoveMfaEmailParams): Promise<void> {
    const { accessToken } = params
    return this.http.delete<void>(this.emailCredentialUrl, {
      accessToken
    })
  }

  removeMfaPhoneNumber(params: RemoveMfaPhoneNumberParams): Promise<void> {
    const { accessToken, phoneNumber } = params
    return this.http.delete<void>(this.phoneNumberCredentialUrl, {
      body: {
        phoneNumber
      },
      accessToken
    })
  }

  startMfaEmailRegistration(params: StartMfaEmailRegistrationParams): Promise<StartMfaEmailRegistrationResponse> {
    const { accessToken, trustDevice, action, redirectUrl } = params
    return this.http.post<StartMfaEmailRegistrationResponse>(this.emailCredentialUrl, {
      body: {
        trustDevice,
        action,
        redirectUrl
      },
      accessToken
    })
  }

  startMfaPhoneNumberRegistration(
    params: StartMfaPhoneNumberRegistrationParams
  ): Promise<StartMfaPhoneNumberRegistrationResponse> {
    const { accessToken, phoneNumber, trustDevice, action } = params
    return this.http.post<StartMfaPhoneNumberRegistrationResponse>(this.phoneNumberCredentialUrl, {
      body: {
        phoneNumber,
        trustDevice,
        action
      },
      accessToken
    })
  }

  startMfaTotpRegistration(params: StartMfaTotpRegistrationParams): Promise<StartMfaTotpRegistrationResponse> {
    const { accessToken } = params
    return this.http.post<StartMfaTotpRegistrationResponse>(this.totpCredentialStartUrl, {
      accessToken
    })
  }

  achieveStepUpWithTotp(params: StepUpTotpParams): Promise<AuthResult> {
    const context = getStepUpContext(params.stepUpToken)
    const url = `${this.config.baseUrl}${this.totpAchieveStepUpUrl}?${toQueryString(params)}`

    if (context?.responseMode === 'web_message') {
      return this.oAuthClient.getWebMessage(url, this.config.baseUrl, context.redirectUri).then((authResult) => {
        removeStepUpContext(params.stepUpToken)
        return authResult
      })
    } else {
      removeStepUpContext(params.stepUpToken)
      this.oAuthClient.releaseAuthorizationLock()
      this.oAuthClient.releaseSessionLock()
      window.location.assign(url)
      return Promise.resolve({})
    }
  }

  verifyMfaTotpRegistration(params: VerifyMfaTotpRegistrationParams): Promise<TotpCredential> {
    const { accessToken, trustDevice, verificationCode } = params
    return this.http.post<TotpCredential>(this.totpCredentialVerifyUrl, {
      body: {
        trustDevice,
        verificationCode
      },
      accessToken
    })
  }

  removeMfaTotp(params: RemoveMfaTotpParams): Promise<void> {
    const { accessToken } = params
    return this.http.delete<void>(this.totpCredentialUrl, {
      accessToken
    })
  }

  verifyMfaEmailRegistration(params: VerifyMfaEmailRegistrationParams): Promise<MFA.EmailCredential> {
    const { accessToken, verificationCode, trustDevice } = params
    return this.http.post<MFA.EmailCredential>(this.emailCredentialVerifyUrl, {
      body: {
        verificationCode,
        trustDevice
      },
      accessToken
    })
  }

  verifyMfaPasswordless(params: VerifyMfaPasswordlessParams): Promise<AuthResult> {
    const { challengeId, verificationCode, trustDevice } = params
    if (this.config.orchestrationToken) {
      const verification = { challengeId, verificationCode, trustDevice }
      const queryString = toQueryString(verification)
      return this.http
        .post(this.passwordlessVerifyAuthCodeUrl, { body: verification })
        .then(() => {
          this.oAuthClient.releaseSessionLock()
          this.oAuthClient.releaseAuthorizationLock()
          window.location.assign(`${this.config.baseUrl}${this.passwordlessVerifyUrl}?${queryString}`)
          return Promise.resolve({}) as AuthResult
        })
        .finally(() => {
          this.oAuthClient.releaseSessionLock()
          this.oAuthClient.releaseAuthorizationLock()
        })
    } else {
      return this.http
        .post<AuthResult>(this.passwordlessVerifyUrl, {
          body: {
            challengeId,
            verificationCode,
            trustDevice
          }
        })
        .then(enrichAuthResult)
        .finally(() => {
          this.oAuthClient.releaseSessionLock()
          this.oAuthClient.releaseAuthorizationLock()
        })
    }
  }

  verifyMfaPhoneNumberRegistration(params: VerifyMfaPhoneNumberRegistrationParams): Promise<MFA.PhoneCredential> {
    const { accessToken, verificationCode, trustDevice } = params
    return this.http.post<MFA.PhoneCredential>(this.phoneNumberCredentialVerifyUrl, {
      body: {
        verificationCode,
        trustDevice
      },
      accessToken
    })
  }

  listTrustedDevices(accessToken: string): Promise<ListTrustedDevicesResponse> {
    return this.http.get<ListTrustedDevicesResponse>(this.trustedDeviceUrl, {
      accessToken
    })
  }

  deleteTrustedDevices(params: DeleteTrustedDeviceParams): Promise<void> {
    const { accessToken, trustedDeviceId } = params
    return this.http.delete<void>(this.trustedDeviceUrl + '/' + trustedDeviceId, { accessToken })
  }
}
