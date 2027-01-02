export const DEFAULT_SIGN_IN_REDIRECT = "/dashboard";

// Only used to resolve relative paths
const PLACEHOLDER_ORIGIN = "http://localhost";

// Only allow same-site relative paths, so a crafted callbackUrl can't send users off-site
// ("//host" and "/\host" are protocol-relative in browsers). Parsed like a browser would, because
// "/.//host" and "/<tab>/host" only turn into "//host" once dots and tabs are removed.
export function getSafeCallbackUrl(value: unknown): string {
  if (typeof value !== "string" || !/^\/(?![/\\])/.test(value)) {
    return DEFAULT_SIGN_IN_REDIRECT;
  }

  try {
    const { origin, pathname, search, hash } = new URL(value, PLACEHOLDER_ORIGIN);
    if (origin !== PLACEHOLDER_ORIGIN || pathname.startsWith("//")) return DEFAULT_SIGN_IN_REDIRECT;
    return pathname + search + hash;
  } catch {
    return DEFAULT_SIGN_IN_REDIRECT;
  }
}
