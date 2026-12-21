export const DEFAULT_SIGN_IN_REDIRECT = "/dashboard";

// Only allow same-site relative paths, so a crafted callbackUrl can't send users off-site
// ("//host" and "/\host" are protocol-relative in browsers)
export function getSafeCallbackUrl(value: unknown): string {
  if (typeof value !== "string" || !/^\/(?![/\\])/.test(value)) {
    return DEFAULT_SIGN_IN_REDIRECT;
  }
  return value;
}
