import { describe, expect, it, vi } from "vitest";

import { requireUserId } from "@/lib/session";

const { auth, redirect } = vi.hoisted(() => ({ auth: vi.fn(), redirect: vi.fn() }));

vi.mock("@/auth", () => ({ auth }));
vi.mock("next/navigation", () => ({ redirect }));
vi.mock("next/server", () => ({ connection: vi.fn() }));

describe("requireUserId", () => {
  it("returns the signed-in user's id", async () => {
    auth.mockResolvedValue({ user: { id: "user-1" } });

    expect(await requireUserId()).toBe("user-1");
    expect(redirect).not.toHaveBeenCalled();
  });

  it.each([
    ["no session", null],
    ["a session without a user id", { user: { email: "a@b.co" } }],
  ])("redirects to sign-in with %s", async (_name, session) => {
    auth.mockResolvedValue(session);
    // Like the real redirect(), which throws to stop rendering
    redirect.mockImplementation(() => {
      throw new Error("NEXT_REDIRECT");
    });

    await expect(requireUserId()).rejects.toThrow("NEXT_REDIRECT");
    expect(redirect).toHaveBeenCalledExactlyOnceWith("/sign-in");
  });
});
