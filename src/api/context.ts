/**
 * What endpoints add to a request on their own, without the caller passing it: the values that are
 * fixed for a client.
 */
export type ApiContext = {
  clientId: string
}
