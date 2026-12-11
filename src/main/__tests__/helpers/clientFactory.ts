import fetchMock from 'jest-fetch-mock'
import type { RemoteSettings } from '../../../api/models'
import type { Client, Config } from '../../main'
import { createClient } from '../../main'

fetchMock.enableMocks()

export type TestKit = {
  client: Client
  remoteSettings: RemoteSettings
  domain: string
  clientId: string
}

export function createDefaultTestClient(remoteSettings: Partial<RemoteSettings> = {}): TestKit {
  const clientId = 'ijzdfpidjf'
  const domain = 'local.reach5.net'
  const configUrl = `https://${domain}/identity/v1/config`

  const actualRemoteSettings: RemoteSettings = {
    sso: false,
    sms: false,
    pkceEnforced: false,
    pkceEnabled: false,
    isPublic: false,
    isImplicitFlowForbidden: false,
    language: 'en',
    rbaEnabled: false,
    webAuthn: false,
    socialProviders: [],
    customProviders: {},
    customFields: [],
    addressFields: [],
    passwordPolicy: {
      minLength: 8,
      minStrength: 2,
      allowUpdateWithAccessTokenOnly: true
    },
    resourceBaseUrl: `https://${domain}/hassets/sdk`,
    mfaEmailEnabled: false,
    mfaSmsEnabled: false,
    mfaWebauthnEnabled: false,
    loginTypeAllowed: {
      email: true,
      phoneNumber: true,
      customIdentifier: true
    },
    verificationCodeLength: 6,
    verificationCodeMaxTrials: 3,
    stepUpTokenMaxUses: 3,
    trustedDeviceLifetime: 90,
    ...remoteSettings
  }

  // Mocks the initial config fetching
  const remoteSettingsCall = fetchMock.mockResponseOnce(JSON.stringify(actualRemoteSettings), { status: 200 })
  const client = createClient({ clientId, domain })
  expect(remoteSettingsCall).toHaveBeenCalledWith(`${configUrl}?client_id=${clientId}`, undefined)

  return {
    client,
    remoteSettings: actualRemoteSettings,
    domain,
    clientId
  }
}

export function createTestClient(config: Config, remoteSettings: Partial<RemoteSettings> = {}) {
  const actualRemoteSettings = {
    sso: false,
    pkceEnforced: false,
    language: config.language,
    ...remoteSettings
  }

  // Mocks the initial config fetching
  fetchMock.mockResponseOnce(JSON.stringify(actualRemoteSettings), { status: 200 })

  return createClient(config)
}
