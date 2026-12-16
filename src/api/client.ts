import type { ApiClient } from './build'
import { buildApi } from './build'
import {
  withBaseUrl,
  withBearerAuth,
  withCaseTransform,
  withCorrelationId,
  withErrorMapping,
  withJsonBody,
  withLocaleHeaders
} from './http/middleware'
import type { CorrelationIdProvider } from './http/middleware'
import { compose, createHttp } from './http/pipeline'
import type { Fetch, Middleware } from './http/transport'
import { fetchTransport } from './http/transport'

export type CreateApiClientOptions = {
  /** The ReachFive domain, e.g. `example.reach5.co`. A full origin such as `http://localhost:1234` is kept as is. */
  domain: string
  clientId: string
  /** Sent as `Accept-Language`. */
  language?: string
  /** Sent as `Custom-Locale`. */
  locale?: string
  /** The `fetch` to send requests with. Defaults to the global one. */
  fetch?: Fetch
  /** Supplies the `X-R5-Correlation-Id` header, which ties requests together in the server logs. */
  correlationId?: CorrelationIdProvider
}

/**
 * A client for the Identity API that runs anywhere `fetch` does: Node.js, a browser, an edge runtime.
 * It sends no cookies and keeps no state. Non-2xx responses reject with an `ApiError`.
 */
export function createApiClient(options: CreateApiClientOptions): ApiClient {
  const { domain, clientId, language, locale, fetch, correlationId } = options
  const middlewares: Middleware[] = [
    withErrorMapping(),
    withCaseTransform(),
    withBaseUrl(toOrigin(domain)),
    withBearerAuth(),
    withLocaleHeaders({ language, locale }),
    withJsonBody(),
    ...(correlationId ? [withCorrelationId(correlationId)] : [])
  ]
  return buildApi(createHttp(compose(fetchTransport(fetch), middlewares)), { clientId })
}

/** `example.reach5.co` → `https://example.reach5.co`; a value with a scheme is kept; a trailing `/` is dropped. */
export function toOrigin(domain: string): string {
  const origin = domain.includes('://') ? domain : `https://${domain}`
  return origin.replace(/\/+$/, '')
}
