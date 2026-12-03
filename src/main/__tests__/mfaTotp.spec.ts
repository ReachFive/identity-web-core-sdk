import fetchMock from 'jest-fetch-mock'
import type { MFA } from '../../api/models'
import { createDefaultTestClient } from './helpers/clientFactory'
import { defineWindowProperty, headers, mockWindowCrypto } from './helpers/testHelpers'

beforeAll(() => {
  fetchMock.enableMocks()
  defineWindowProperty('crypto', mockWindowCrypto)
})

beforeEach(() => {
  jest.resetAllMocks()
  fetchMock.resetMocks()
})

describe('mfa totp', () => {
  const accessToken = '456'

  const invalidGrant = { error: 'invalid_grant', error_description: 'Invalid verification code' }

  describe('start registration', () => {
    test('posts to the totp start endpoint and returns the provisioning uri and secret', async () => {
      const { client, domain } = createDefaultTestClient()

      // Given
      const startCall = fetchMock.mockResponseOnce(
        JSON.stringify({ totp_auth_uri: 'otpauth://totp/Reach5:user?secret=ABC', secret: 'ABC' })
      )

      // When
      const response = await client.startMfaTotpRegistration({ accessToken })

      // Then
      expect(startCall).toHaveBeenCalledWith(`https://${domain}/identity/v1/mfa/credentials/totp/start`, {
        method: 'POST',
        headers: expect.objectContaining({
          ...headers.accessToken(accessToken)
        })
      })
      expect(response).toEqual({ totpAuthUri: 'otpauth://totp/Reach5:user?secret=ABC', secret: 'ABC' })
    })

    test('rejects with the API error', async () => {
      const { client } = createDefaultTestClient()

      // Given
      fetchMock.mockResponseOnce(JSON.stringify(invalidGrant), { status: 400 })

      // When / Then
      await expect(client.startMfaTotpRegistration({ accessToken })).rejects.toEqual({
        error: 'invalid_grant',
        errorDescription: 'Invalid verification code'
      })
    })
  })

  describe('verify registration', () => {
    const totpCredential: MFA.TotpCredential = {
      type: 'totp',
      createdAt: '2026-01-01T00:00:00.000Z',
      friendlyName: 'My authenticator'
    }
    const wireTotpCredential = {
      type: 'totp',
      created_at: totpCredential.createdAt,
      friendly_name: totpCredential.friendlyName
    }

    test('posts the verification code without trusting the device by default', async () => {
      const { client, domain } = createDefaultTestClient()

      // Given
      const verifyCall = fetchMock.mockResponseOnce(JSON.stringify(wireTotpCredential))

      // When
      const response = await client.verifyMfaTotpRegistration({ accessToken, verificationCode: '123456' })

      // Then
      expect(verifyCall).toHaveBeenCalledWith(`https://${domain}/identity/v1/mfa/credentials/totp/verify`, {
        method: 'POST',
        headers: expect.objectContaining({
          ...headers.accessToken(accessToken)
        }),
        body: JSON.stringify({ trust_device: false, verification_code: '123456' })
      })
      expect(response).toEqual(totpCredential)
    })

    test('forwards trustDevice when set', async () => {
      const { client } = createDefaultTestClient()

      // Given
      const verifyCall = fetchMock.mockResponseOnce(JSON.stringify(wireTotpCredential))

      // When
      await client.verifyMfaTotpRegistration({ accessToken, verificationCode: '123456', trustDevice: true })

      // Then
      expect(verifyCall).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          body: JSON.stringify({ trust_device: true, verification_code: '123456' })
        })
      )
    })

    test('rejects an invalid code with the API error', async () => {
      const { client } = createDefaultTestClient()

      // Given
      fetchMock.mockResponseOnce(JSON.stringify(invalidGrant), { status: 400 })

      // When / Then
      await expect(client.verifyMfaTotpRegistration({ accessToken, verificationCode: '000000' })).rejects.toEqual({
        error: 'invalid_grant',
        errorDescription: 'Invalid verification code'
      })
    })
  })

  describe('remove', () => {
    test('deletes the totp credential', async () => {
      const { client, domain } = createDefaultTestClient()

      // Given
      const removeCall = fetchMock.mockResponseOnce(JSON.stringify(''))

      // When
      await client.removeMfaTotp({ accessToken })

      // Then
      expect(removeCall).toHaveBeenCalledWith(`https://${domain}/identity/v1/mfa/credentials/totp`, {
        method: 'DELETE',
        headers: expect.objectContaining({
          ...headers.accessToken(accessToken)
        })
      })
    })
  })
})
