import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { limit } = vi.hoisted(() => ({ limit: vi.fn() }));

vi.mock("@upstash/redis", () => ({ Redis: class {} }));
vi.mock("@upstash/ratelimit", () => ({
  Ratelimit: class {
    static slidingWindow() {}
    limit = limit;
  },
}));

const NOW = new Date("2026-01-01T00:00:00Z");

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  // rate-limit.ts caches its Redis client, so each test needs a fresh module
  vi.resetModules();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("checkRateLimit", () => {
  function stubUpstashEnv(url: string, token: string) {
    vi.stubEnv("UPSTASH_REDIS_REST_URL", url);
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", token);
  }

  it("returns the Upstash result and never sends the raw identifier", async () => {
    stubUpstashEnv("https://redis.test", "token");
    const blocked = { success: false, remaining: 0, reset: NOW.getTime() + 60_000 };
    limit.mockResolvedValue(blocked);
    const { checkRateLimit } = await import("@/lib/rate-limit");

    expect(await checkRateLimit("login", "1.2.3.4:a@b.co")).toEqual(blocked);
    expect(limit).toHaveBeenCalledExactlyOnceWith(expect.stringMatching(/^[a-f0-9]{64}$/));
  });

  it("allows the request when Upstash is not configured", async () => {
    stubUpstashEnv("", "");
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const { checkRateLimit } = await import("@/lib/rate-limit");

    expect(await checkRateLimit("login", "ip")).toMatchObject({ success: true });
    expect(limit).not.toHaveBeenCalled();
  });

  it("allows the request when Upstash errors", async () => {
    stubUpstashEnv("https://redis.test", "token");
    vi.spyOn(console, "error").mockImplementation(() => {});
    limit.mockRejectedValue(new Error("down"));
    const { checkRateLimit } = await import("@/lib/rate-limit");

    expect(await checkRateLimit("login", "ip")).toMatchObject({ success: true });
    expect(limit).toHaveBeenCalledOnce();
  });
});

describe("getClientIp", () => {
  it.each([
    [{ "x-forwarded-for": "1.1.1.1, 2.2.2.2", "x-real-ip": "3.3.3.3" }, "1.1.1.1"],
    [{ "x-real-ip": "3.3.3.3" }, "3.3.3.3"],
    [{}, "unknown"],
  ])("reads %j as %s", async (headers, expected) => {
    const { getClientIp } = await import("@/lib/rate-limit");
    expect(getClientIp(new Headers(headers as Record<string, string>))).toBe(expected);
  });
});

describe("getRateLimitKey", () => {
  it("normalizes the email so casing can't bypass the limit", async () => {
    const { getRateLimitKey } = await import("@/lib/rate-limit");
    expect(getRateLimitKey("1.1.1.1", " User@Example.com ")).toBe("1.1.1.1:user@example.com");
    expect(getRateLimitKey("1.1.1.1")).toBe("1.1.1.1");
  });
});

describe("rateLimitResponse", () => {
  it("returns a 429 with Retry-After and the wait rounded up to minutes", async () => {
    const { rateLimitResponse } = await import("@/lib/rate-limit");
    const response = rateLimitResponse(NOW.getTime() + 61_000);

    expect(response.status).toBe(429);
    expect(response.headers.get("Retry-After")).toBe("61");
    expect(await response.json()).toEqual({
      success: false,
      error: "Too many attempts. Please try again in 2 minutes.",
    });
  });

  it("waits at least one second when the window has already reset", async () => {
    const { rateLimitResponse } = await import("@/lib/rate-limit");
    expect(rateLimitResponse(NOW.getTime() - 5_000).headers.get("Retry-After")).toBe("1");
  });
});
