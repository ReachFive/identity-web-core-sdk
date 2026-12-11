/**
 * Multi-factor authentication credentials, challenges and trusted devices.
 */
export type PasswordlessResponse = MFA.ChallengeId

// Public API: consumers reference `MFA.CredentialsResponse`, `MFA.isPhoneCredential`, and so on.
// Note that `MFA.Credential` shadows the DOM `Credential` type inside this namespace, which is a
// wart worth revisiting whenever a major version allows renaming these.
// eslint-disable-next-line @typescript-eslint/no-namespace
export namespace MFA {
  export type ChallengeId = {
    challengeId?: string
  }

  export function isPhoneCredential(credential: Credential): credential is PhoneCredential {
    return credential.type === 'sms'
  }

  export function isEmailCredential(credential: Credential): credential is EmailCredential {
    return credential.type === 'email'
  }

  export function isPasskeyCredential(credential: Credential): credential is PasskeyCredential {
    return credential.type === 'webauthn'
  }

  export function isTotpCredential(credential: Credential): credential is TotpCredential {
    return credential.type === 'totp'
  }

  export type CredentialType = Credential['type']

  export type Credential = PhoneCredential | EmailCredential | PasskeyCredential | TotpCredential

  export type PhoneCredential = {
    type: 'sms'
    phoneNumber: string
    createdAt: string
    friendlyName: string
  }

  export type EmailCredential = {
    type: 'email'
    email: string
    createdAt: string
    friendlyName: string
  }

  export type PasskeyCredential = {
    type: 'webauthn'
    id: string
    friendlyName: string
    createdAt: string
  }

  export type TotpCredential = {
    type: 'totp'
    createdAt: string
    friendlyName: string
  }

  /** Requires the MFA feature and the `mfa` scope. */
  export type CredentialsResponse = {
    credentials: Credential[]
  }

  export type StepUpResponse = {
    amr: string[]
    token: string
  }
}

/** Requires the MFA and Risk-based Authentication features, and the `mfa` scope. */
export type TrustedDevice = {
  id: string
  metadata: TrustedDeviceMetadata
  userId: string
  createdAt: string
}

export type TrustedDeviceMetadata = {
  ip?: string
  operatingSystem?: string
  userAgent?: string
  deviceClass?: string
  deviceName?: string
  /** Located from the IP address, when it can be. */
  country?: string
  /** Located from the IP address, when it can be. */
  city?: string
}
