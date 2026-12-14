import fetchMock from 'jest-fetch-mock'
import { createDefaultTestClient } from './helpers/clientFactory'
import { defineWindowProperty, lastAssignedUrl } from './helpers/testHelpers'
import { storeStepUpContext } from '../stepUpContextService'
import { setWithExpiry } from '../../utils/sessionStorage'

beforeAll(() => {
  fetchMock.enableMocks()
})

beforeEach(() => {
  jest.restoreAllMocks()
  fetchMock.resetMocks()
  defineWindowProperty('location')
  document.body.innerHTML = ''
  localStorage.clear()
  sessionStorage.clear()
})

// As taken by a login requiring MFA, which leaves them to the step-up
const lockAuthorizationFlow = () => {
  setWithExpiry('authorize_state', 'state', 20000)
  setWithExpiry('session_state', 'state', 20000)
}

const expectAuthorizationFlowReleased = () => {
  expect(sessionStorage.getItem('authorize_state')).toBeNull()
  expect(sessionStorage.getItem('session_state')).toBeNull()
}

describe('achieveStepUpWithTotp', () => {
  describe('in redirect mode', () => {
    test('navigates to the verification, so that the page follows the redirection', async () => {
      const { client, domain } = createDefaultTestClient()

      await expect(
        client.achieveStepUpWithTotp({ stepUpToken: 'step-up-token', verificationCode: '123456' })
      ).resolves.toEqual({})

      const url = lastAssignedUrl()
      expect(`${url.origin}${url.pathname}`).toBe(`https://${domain}/identity/v1/totp/stepup/verify`)
      expect(Object.fromEntries(url.searchParams)).toEqual({
        step_up_token: 'step-up-token',
        verification_code: '123456'
      })
    })

    test('forwards the trust device choice', async () => {
      const { client } = createDefaultTestClient()

      await client.achieveStepUpWithTotp({
        stepUpToken: 'step-up-token',
        verificationCode: '123456',
        trustDevice: true
      })

      expect(lastAssignedUrl().searchParams.get('trust_device')).toBe('true')
    })

    test('removes the context and releases the locks before the page navigates', async () => {
      const { client } = createDefaultTestClient()
      storeStepUpContext('step-up-token', { redirectUri: 'https://example.com/callback' })
      lockAuthorizationFlow()

      await client.achieveStepUpWithTotp({ stepUpToken: 'step-up-token', verificationCode: '123456' })

      expect(window.location.assign).toHaveBeenCalledTimes(1)
      expect(localStorage.getItem('stepup_context:step-up-token')).toBeNull()
      expectAuthorizationFlowReleased()
    })
  })

  describe('in web message mode', () => {
    const webMessage = (origin: string, response: object) =>
      new MessageEvent('message', { origin, data: { type: 'authorization_response', response } })

    // The src of the iframe, as it is removed once the response is received
    let iframeSrc: string | null | undefined

    const answerWithWebMessage = (origin: string, response: object) => {
      const appendChild = document.body.appendChild.bind(document.body)
      jest.spyOn(document.body, 'appendChild').mockImplementationOnce((node) => {
        const appended = appendChild(node)
        iframeSrc = (node as unknown as HTMLIFrameElement).getAttribute('src')
        window.dispatchEvent(webMessage(origin, response))
        return appended
      })
    }

    beforeEach(() => {
      iframeSrc = undefined
      storeStepUpContext('step-up-token', { responseMode: 'web_message', redirectUri: 'https://example.com/callback' })
    })

    test('loads the verification in an iframe, and resolves with the posted authorization response', async () => {
      const { client, domain } = createDefaultTestClient({ isPublic: false })
      answerWithWebMessage(`https://${domain}`, { code: 'step-up-code' })

      await expect(
        client.achieveStepUpWithTotp({ stepUpToken: 'step-up-token', verificationCode: '123456' })
      ).resolves.toEqual({ code: 'step-up-code' })

      // The iframe navigates, not the page
      expect(window.location.assign).not.toHaveBeenCalled()
      const url = new URL(iframeSrc as string)
      expect(`${url.origin}${url.pathname}`).toBe(`https://${domain}/identity/v1/totp/stepup/verify`)
      expect(Object.fromEntries(url.searchParams)).toEqual({
        step_up_token: 'step-up-token',
        verification_code: '123456'
      })
      // The iframe is removed once the response is received
      expect(document.querySelector('iframe')).toBeNull()
    })

    test('exchanges the code of a public client with the redirect URI of the step-up request', async () => {
      const { client, domain } = createDefaultTestClient({ isPublic: true })
      answerWithWebMessage(`https://${domain}`, { code: 'step-up-code' })
      const tokenCall = fetchMock.mockResponseOnce(JSON.stringify({ access_token: 'access-token' }))

      await client.achieveStepUpWithTotp({ stepUpToken: 'step-up-token', verificationCode: '123456' })

      expect(tokenCall).toHaveBeenLastCalledWith(
        `https://${domain}/oauth/token`,
        expect.objectContaining({
          body: expect.stringContaining('"redirect_uri":"https://example.com/callback"')
        })
      )
    })

    test('removes the context and releases the locks once the step-up succeeds', async () => {
      const { client, domain } = createDefaultTestClient({ isPublic: false })
      answerWithWebMessage(`https://${domain}`, { code: 'step-up-code' })
      lockAuthorizationFlow()

      await client.achieveStepUpWithTotp({ stepUpToken: 'step-up-token', verificationCode: '123456' })

      expect(localStorage.getItem('stepup_context:step-up-token')).toBeNull()
      expectAuthorizationFlowReleased()
    })

    test('keeps the context after an invalid code, so that a new attempt still uses web message', async () => {
      const { client, domain } = createDefaultTestClient({ isPublic: false })
      answerWithWebMessage(`https://${domain}`, { error: 'invalid_grant', errorDescription: 'Invalid code' })
      lockAuthorizationFlow()

      await expect(
        client.achieveStepUpWithTotp({ stepUpToken: 'step-up-token', verificationCode: '000000' })
      ).rejects.toEqual({ error: 'invalid_grant', errorDescription: 'Invalid code' })
      expect(localStorage.getItem('stepup_context:step-up-token')).not.toBeNull()
      expectAuthorizationFlowReleased()

      answerWithWebMessage(`https://${domain}`, { code: 'step-up-code' })
      await expect(
        client.achieveStepUpWithTotp({ stepUpToken: 'step-up-token', verificationCode: '123456' })
      ).resolves.toEqual({ code: 'step-up-code' })
      expect(window.location.assign).not.toHaveBeenCalled()
    })
  })
})
