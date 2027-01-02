import { beforeEach, describe, expect, it, vi } from "vitest";

import { resetPassword } from "@/actions/auth";
import { resetPasswordWithToken } from "@/lib/password-reset";
import { checkRateLimit } from "@/lib/rate-limit";

const { redirect } = vi.hoisted(() => ({ redirect: vi.fn() }));

vi.mock("@/auth", () => ({ signIn: vi.fn(), signOut: vi.fn() }));
vi.mock("next-auth", () => ({ AuthError: class extends Error {}, CredentialsSignin: class extends Error {} }));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/navigation", () => ({ redirect }));
vi.mock("@/lib/password-reset", () => ({
  requestPasswordResetEmail: vi.fn(),
  resetPasswordWithToken: vi.fn(),
}));
vi.mock("@/lib/verification", () => ({ requestVerificationEmail: vi.fn() }));
vi.mock("@/lib/rate-limit", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/rate-limit")>()),
  checkRateLimit: vi.fn(),
}));

describe("resetPassword", () => {
  const TOKEN = "a".repeat(64);

  beforeEach(() => {
    vi.mocked(checkRateLimit).mockResolvedValue({ success: true, remaining: 4, reset: 0 });
  });

  function submit(overrides: Record<string, string> = {}) {
    const formData = new FormData();
    const fields = {
      token: TOKEN,
      password: "new-password",
      confirmPassword: "new-password",
      ...overrides,
    };
    for (const [name, value] of Object.entries(fields)) formData.set(name, value);
    return resetPassword({ success: false }, formData);
  }

  it("resets the password and redirects to sign-in", async () => {
    vi.mocked(resetPasswordWithToken).mockResolvedValue("reset");

    await submit();

    expect(resetPasswordWithToken).toHaveBeenCalledExactlyOnceWith(TOKEN, "new-password");
    expect(redirect).toHaveBeenCalledExactlyOnceWith("/sign-in?reset=1");
  });

  it.each([
    ["password", { password: "short", confirmPassword: "short" }],
    ["confirmPassword", { confirmPassword: "different" }],
  ])("reports an invalid %s on its field only", async (field, overrides) => {
    expect(await submit(overrides)).toEqual({
      success: false,
      fieldErrors: { [field]: expect.any(String) },
    });
    expect(resetPasswordWithToken).not.toHaveBeenCalled();
  });

  it("shows the invalid link message for a malformed token, even with other errors", async () => {
    expect(await submit({ token: "nope", password: "short" })).toEqual({
      success: false,
      tokenInvalid: true,
      error: expect.stringContaining("reset link is invalid"),
    });
  });

  it("shows the invalid link message when the token is expired", async () => {
    vi.mocked(resetPasswordWithToken).mockResolvedValue("expired");

    expect(await submit()).toMatchObject({ success: false, tokenInvalid: true });
    expect(redirect).not.toHaveBeenCalled();
  });
});
