/**
 * @jest-environment node
 */
import fetchMock from 'jest-fetch-mock'

import { createApiClient } from '../../client'
import type { MockedResponse } from '../../__tests__/helpers/fetchMockCalls'
import { lastCall, queueResponses } from '../../__tests__/helpers/fetchMockCalls'

const origin = 'https://x.reach5.net'
const clientId = 'cid'

function setup(responses: MockedResponse[] = []) {
  queueResponses(responses)
  return { api: createApiClient({ domain: 'x.reach5.net', clientId, fetch: fetchMock }), lastCall }
}

describe('userinfo', () => {
  test('GET /identity/v1/userinfo with the requested fields', async () => {
    const { api, lastCall } = setup([{ status: 200, body: { email: 'john@example.com' } }])

    await expect(api.userinfo({ accessToken: 'at', fields: 'email,given_name' })).resolves.toEqual({
      email: 'john@example.com'
    })

    expect(lastCall()).toMatchObject({
      method: 'GET',
      url: `${origin}/identity/v1/userinfo?fields=email%2Cgiven_name`,
      headers: { Authorization: 'Bearer at' }
    })
  })

  test('without fields, no query string', async () => {
    const { api, lastCall } = setup([{ status: 200, body: {} }])

    await api.userinfo({ accessToken: 'at' })

    expect(lastCall().url).toBe(`${origin}/identity/v1/userinfo`)
  })
})

describe('updateEmail', () => {
  test('POST /identity/v1/update-email, an undefined field left out', async () => {
    const { api, lastCall } = setup([{ status: 200, body: { email: 'new@example.com' } }])

    await expect(
      api.updateEmail({ accessToken: 'at', email: 'new@example.com', redirectUrl: undefined })
    ).resolves.toEqual({ email: 'new@example.com' })

    expect(lastCall()).toMatchObject({
      method: 'POST',
      url: `${origin}/identity/v1/update-email`,
      headers: { Authorization: 'Bearer at' }
    })
    expect(lastCall().body).toEqual({ email: 'new@example.com' })
  })

  test('sends the captcha', async () => {
    const { api, lastCall } = setup([{ status: 200, body: {} }])

    await api.updateEmail({ accessToken: 'at', email: 'e@x.co', captchaToken: 'ct', captchaProvider: 'recaptcha' })

    expect(lastCall().body).toEqual({ email: 'e@x.co', captcha_token: 'ct', captcha_provider: 'recaptcha' })
  })
})

describe('updatePassword', () => {
  test('POST /identity/v1/update-password with the client id, authenticated', async () => {
    const { api, lastCall } = setup()

    await expect(
      api.updatePassword({ accessToken: 'at', password: 'new', oldPassword: 'old' })
    ).resolves.toBeUndefined()

    expect(lastCall()).toMatchObject({
      method: 'POST',
      url: `${origin}/identity/v1/update-password`,
      headers: { Authorization: 'Bearer at' }
    })
    expect(lastCall().body).toEqual({ client_id: clientId, password: 'new', old_password: 'old' })
  })

  test('with a verification code and no access token', async () => {
    const { api, lastCall } = setup()

    await api.updatePassword({ phoneNumber: '+33600000000', verificationCode: '1234', password: 'new' })

    expect(lastCall().headers).not.toHaveProperty('Authorization')
    expect(lastCall().body).toEqual({
      client_id: clientId,
      phone_number: '+33600000000',
      verification_code: '1234',
      password: 'new'
    })
  })
})

describe('updatePhoneNumber', () => {
  test('POST /identity/v1/update-phone-number', async () => {
    const { api, lastCall } = setup([{ status: 200, body: { phone_number: '+33600000000' } }])

    await expect(api.updatePhoneNumber({ accessToken: 'at', phoneNumber: '+33600000000' })).resolves.toEqual({
      phoneNumber: '+33600000000'
    })

    expect(lastCall()).toMatchObject({ method: 'POST', url: `${origin}/identity/v1/update-phone-number` })
    expect(lastCall().body).toEqual({ phone_number: '+33600000000' })
  })
})

describe('updateProfile', () => {
  test('POST /identity/v1/update-profile, custom field and consent keys untouched', async () => {
    const { api, lastCall } = setup()

    await expect(
      api.updateProfile({
        accessToken: 'at',
        redirectUrl: 'https://app.example.com',
        givenName: 'John',
        customFields: { myKey: 1 },
        consents: { myConsent: { granted: true, consentType: 'opt-in', date: '2026-01-01T00:00:00Z' } }
      })
    ).resolves.toBeUndefined()

    expect(lastCall()).toMatchObject({
      method: 'POST',
      url: `${origin}/identity/v1/update-profile`,
      headers: { Authorization: 'Bearer at' }
    })
    expect(lastCall().body).toEqual({
      redirect_url: 'https://app.example.com',
      given_name: 'John',
      custom_fields: { myKey: 1 },
      consents: { myConsent: { granted: true, consent_type: 'opt-in', date: '2026-01-01T00:00:00Z' } }
    })
  })
})

describe('sendEmailVerification', () => {
  test('POST /identity/v1/send-email-verification', async () => {
    const { api, lastCall } = setup([{ status: 200, body: { verification_email_sent: true } }])

    await expect(
      api.sendEmailVerification({
        accessToken: 'at',
        redirectUrl: 'https://app',
        returnToAfterEmailConfirmation: 'https://r'
      })
    ).resolves.toEqual({ verificationEmailSent: true })

    expect(lastCall()).toMatchObject({ method: 'POST', url: `${origin}/identity/v1/send-email-verification` })
    expect(lastCall().body).toEqual({ redirect_url: 'https://app', return_to_after_email_confirmation: 'https://r' })
  })
})

describe('sendPhoneNumberVerification', () => {
  test('POST /identity/v1/send-phone-number-verification, without a body', async () => {
    const { api, lastCall } = setup([{ status: 200, body: { verification_sms_sent: true } }])

    await expect(api.sendPhoneNumberVerification({ accessToken: 'at' })).resolves.toEqual({ verificationSmsSent: true })

    expect(lastCall()).toMatchObject({
      method: 'POST',
      url: `${origin}/identity/v1/send-phone-number-verification`,
      headers: { Authorization: 'Bearer at' }
    })
    expect(lastCall().body).toBeUndefined()
  })
})

describe('verifyEmail', () => {
  test('POST /identity/v1/verify-email, the access token in the header only', async () => {
    const { api, lastCall } = setup()

    await expect(
      api.verifyEmail({ accessToken: 'at', email: 'e@x.co', verificationCode: '1234' })
    ).resolves.toBeUndefined()

    expect(lastCall()).toMatchObject({
      method: 'POST',
      url: `${origin}/identity/v1/verify-email`,
      headers: { Authorization: 'Bearer at' }
    })
    expect(lastCall().body).toEqual({ email: 'e@x.co', verification_code: '1234' })
  })
})

describe('verifyPhoneNumber', () => {
  test('POST /identity/v1/verify-phone-number', async () => {
    const { api, lastCall } = setup()

    await api.verifyPhoneNumber({ accessToken: 'at', phoneNumber: '+33600000000', verificationCode: '1234' })

    expect(lastCall()).toMatchObject({ method: 'POST', url: `${origin}/identity/v1/verify-phone-number` })
    expect(lastCall().body).toEqual({ phone_number: '+33600000000', verification_code: '1234' })
  })
})

describe('unlink', () => {
  test('POST /identity/v1/unlink, keepInLiteProfile in the query under its camelCase name', async () => {
    const { api, lastCall } = setup([{ status: 200, body: { given_name: 'John' } }])

    await expect(api.unlink({ accessToken: 'at', identityId: 'i1', keepInLiteProfile: false })).resolves.toEqual({
      givenName: 'John'
    })

    expect(lastCall()).toMatchObject({ method: 'POST', url: `${origin}/identity/v1/unlink?keepInLiteProfile=false` })
    expect(lastCall().body).toEqual({ identity_id: 'i1' })
  })

  test('without keepInLiteProfile, no query string', async () => {
    const { api, lastCall } = setup()

    await expect(api.unlink({ accessToken: 'at', identityId: 'i1' })).resolves.toBeUndefined()

    expect(lastCall().url).toBe(`${origin}/identity/v1/unlink`)
  })
})

describe('sessionDevices', () => {
  test('list: GET /identity/v1/session-devices, the body as sent', async () => {
    const { api, lastCall } = setup([{ status: 200, body: { session_devices: [{ id: 'g1', token_type: 'RT' }] } }])

    await expect(api.sessionDevices.list({ accessToken: 'at' })).resolves.toEqual({
      sessionDevices: [{ id: 'g1', tokenType: 'RT' }]
    })

    expect(lastCall()).toMatchObject({
      method: 'GET',
      url: `${origin}/identity/v1/session-devices`,
      headers: { Authorization: 'Bearer at' }
    })
  })

  test('delete: DELETE /identity/v1/session-devices/{id}', async () => {
    const { api, lastCall } = setup()

    await expect(api.sessionDevices.delete({ accessToken: 'at', id: 'g1' })).resolves.toBeUndefined()

    expect(lastCall()).toMatchObject({ method: 'DELETE', url: `${origin}/identity/v1/session-devices/g1` })
  })
})

describe('forgotPassword', () => {
  test('POST /identity/v1/forgot-password with the client id', async () => {
    const { api, lastCall } = setup()

    await expect(
      api.forgotPassword({
        email: 'e@x.co',
        redirectUrl: 'https://app',
        returnToAfterPasswordReset: 'https://r',
        state: 's'
      })
    ).resolves.toBeUndefined()

    expect(lastCall()).toMatchObject({ method: 'POST', url: `${origin}/identity/v1/forgot-password` })
    expect(lastCall().headers).not.toHaveProperty('Authorization')
    expect(lastCall().body).toEqual({
      client_id: clientId,
      email: 'e@x.co',
      redirect_url: 'https://app',
      return_to_after_password_reset: 'https://r',
      state: 's'
    })
  })

  test('by phone number', async () => {
    const { api, lastCall } = setup()

    await api.forgotPassword({ phoneNumber: '+33600000000' })

    expect(lastCall().body).toEqual({ client_id: clientId, phone_number: '+33600000000' })
  })
})

describe('accountRecovery', () => {
  test('POST /identity/v1/account-recovery with the client id', async () => {
    const { api, lastCall } = setup()

    await expect(api.accountRecovery({ phoneNumber: '+33600000000' })).resolves.toBeUndefined()

    expect(lastCall()).toMatchObject({ method: 'POST', url: `${origin}/identity/v1/account-recovery` })
    expect(lastCall().body).toEqual({ client_id: clientId, phone_number: '+33600000000' })
  })
})

describe('signupData', () => {
  test('GET /identity/v1/signup/data with the client id and the token, unauthenticated', async () => {
    const { api, lastCall } = setup([{ status: 200, body: { given_name: 'John' } }])

    await expect(api.signupData({ token: 't' })).resolves.toEqual({ givenName: 'John' })

    expect(lastCall()).toMatchObject({
      method: 'GET',
      url: `${origin}/identity/v1/signup/data?client_id=${clientId}&token=t`
    })
    expect(lastCall().headers).not.toHaveProperty('Authorization')
  })
})
