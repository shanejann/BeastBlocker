/**
 * Reduce user input or a URL to a bare lowercase hostname.
 *
 * Strips the scheme, credentials, port, path, query, fragment and any
 * trailing dot. Does not validate the result; callers should still ignore
 * empty strings.
 */
export function normalizeDomain(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/^[a-z][a-z0-9+.-]*:\/\//, "") // scheme
    .replace(/[/?#].*$/, "") // path, query, fragment
    .replace(/^.*@/, "") // user:pass@
    .replace(/:\d*$/, "") // :port
    .replace(/\.$/, ""); // trailing dot
}
