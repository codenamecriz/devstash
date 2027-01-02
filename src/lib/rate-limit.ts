import { createHash } from "node:crypto";
import { Ratelimit, type Duration } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

interface RateLimitRule {
  limit: number;
  window: Duration;
}

export const RATE_LIMITS = {
  login: { limit: 5, window: "15 m" },
  register: { limit: 3, window: "1 h" },
  forgotPassword: { limit: 3, window: "1 h" },
  resetPassword: { limit: 5, window: "15 m" },
  resendVerification: { limit: 3, window: "15 m" },
  changePassword: { limit: 5, window: "15 m" },
} as const satisfies Record<string, RateLimitRule>;

export type RateLimitAction = keyof typeof RATE_LIMITS;

export interface RateLimitResult {
  success: boolean;
  remaining: number;
  // Unix timestamp in milliseconds when the window frees up
  reset: number;
}

// Upstash allows the request through after this long, so a slow Redis never blocks sign-in
const UPSTASH_TIMEOUT_MS = 2000;

let redis: Redis | null | undefined;
const limiters = new Map<RateLimitAction, Ratelimit>();

function getRedis(): Redis | null {
  if (redis !== undefined) return redis;

  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) {
    console.warn("Rate limiting disabled: UPSTASH_REDIS_REST_URL or UPSTASH_REDIS_REST_TOKEN is missing");
    redis = null;
  } else {
    redis = new Redis({ url, token });
  }
  return redis;
}

function getLimiter(action: RateLimitAction): Ratelimit | null {
  const existing = limiters.get(action);
  if (existing) return existing;

  const client = getRedis();
  if (!client) return null;

  const { limit, window } = RATE_LIMITS[action];
  const limiter = new Ratelimit({
    redis: client,
    limiter: Ratelimit.slidingWindow(limit, window),
    prefix: `devstash:ratelimit:${action}`,
    timeout: UPSTASH_TIMEOUT_MS,
  });
  limiters.set(action, limiter);
  return limiter;
}

/**
 * Counts one attempt for `identifier` against the action's limit.
 * Fails open: if Upstash is not configured or errors, the request is allowed.
 */
export async function checkRateLimit(
  action: RateLimitAction,
  identifier: string,
): Promise<RateLimitResult> {
  const allowed: RateLimitResult = {
    success: true,
    remaining: RATE_LIMITS[action].limit,
    reset: Date.now(),
  };

  const limiter = getLimiter(action);
  if (!limiter) return allowed;

  try {
    // Hashed so raw IPs and emails are never stored in Redis
    const key = createHash("sha256").update(identifier).digest("hex");
    const { success, remaining, reset } = await limiter.limit(key);
    return { success, remaining, reset };
  } catch (error) {
    console.error(`Rate limit check failed for "${action}", allowing request:`, error);
    return allowed;
  }
}

export function getClientIp(headers: Headers): string {
  // On Vercel the first x-forwarded-for entry is the client
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || headers.get("x-real-ip")?.trim() || "unknown";
}

export function getRateLimitKey(ip: string, email?: string): string {
  return email ? `${ip}:${email.trim().toLowerCase()}` : ip;
}

export function getRetryAfterSeconds(reset: number): number {
  return Math.max(1, Math.ceil((reset - Date.now()) / 1000));
}

export function getRateLimitMessage(retryAfterSeconds: number): string {
  const minutes = Math.max(1, Math.ceil(retryAfterSeconds / 60));
  return `Too many attempts. Please try again in ${minutes} minute${minutes === 1 ? "" : "s"}.`;
}

export function rateLimitResponse(reset: number): Response {
  const retryAfterSeconds = getRetryAfterSeconds(reset);
  return Response.json(
    { success: false, error: getRateLimitMessage(retryAfterSeconds) },
    { status: 429, headers: { "Retry-After": String(retryAfterSeconds) } },
  );
}
