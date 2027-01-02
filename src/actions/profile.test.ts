import { beforeEach, describe, expect, it, vi } from "vitest";

import { changePassword, deleteAccount } from "@/actions/profile";
import { changeUserPassword, deleteUserAccount } from "@/lib/account";
import { checkRateLimit } from "@/lib/rate-limit";

const { auth, signOut } = vi.hoisted(() => ({ auth: vi.fn(), signOut: vi.fn() }));

vi.mock("@/auth", () => ({ auth, signOut }));
vi.mock("@/lib/account", () => ({ changeUserPassword: vi.fn(), deleteUserAccount: vi.fn() }));
vi.mock("@/lib/rate-limit", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/rate-limit")>()),
  checkRateLimit: vi.fn(),
}));

beforeEach(() => {
  auth.mockResolvedValue({ user: { id: "user-1" } });
  vi.mocked(checkRateLimit).mockResolvedValue({ success: true, remaining: 4, reset: 0 });
});

describe("changePassword", () => {
  function submit(overrides: Record<string, string> = {}) {
    const formData = new FormData();
    const fields = {
      currentPassword: "old-password",
      password: "new-password",
      confirmPassword: "new-password",
      ...overrides,
    };
    for (const [name, value] of Object.entries(fields)) formData.set(name, value);
    return changePassword({ success: false }, formData);
  }

  it("changes the password of the signed-in user", async () => {
    vi.mocked(changeUserPassword).mockResolvedValue("changed");

    expect(await submit()).toMatchObject({ success: true });
    expect(changeUserPassword).toHaveBeenCalledExactlyOnceWith(
      "user-1",
      "old-password",
      "new-password",
    );
  });

  it("rejects signed-out users", async () => {
    auth.mockResolvedValue(null);

    expect(await submit()).toEqual({
      success: false,
      error: expect.stringContaining("session has ended"),
    });
    expect(changeUserPassword).not.toHaveBeenCalled();
  });

  it("returns field errors for invalid input", async () => {
    const result = await submit({ currentPassword: "", confirmPassword: "different" });

    expect(result.success).toBe(false);
    expect(result.fieldErrors).toHaveProperty("currentPassword");
    expect(changeUserPassword).not.toHaveBeenCalled();
  });

  it("reports mismatched passwords on the confirm field", async () => {
    expect(await submit({ confirmPassword: "different" })).toEqual({
      success: false,
      fieldErrors: { confirmPassword: "Passwords do not match" },
    });
  });

  it("reports a wrong current password on its field", async () => {
    vi.mocked(changeUserPassword).mockResolvedValue("wrong-password");

    expect(await submit()).toEqual({
      success: false,
      fieldErrors: { currentPassword: "Current password is incorrect" },
    });
  });

  it("blocks the user after too many attempts, before checking the password", async () => {
    vi.mocked(checkRateLimit).mockResolvedValue({
      success: false,
      remaining: 0,
      reset: Date.now() + 60_000,
    });

    expect(await submit()).toEqual({
      success: false,
      rateLimitError: expect.stringContaining("Too many attempts"),
    });
    expect(checkRateLimit).toHaveBeenCalledExactlyOnceWith("changePassword", "user-1");
    expect(changeUserPassword).not.toHaveBeenCalled();
  });

  it("refuses accounts without a password", async () => {
    vi.mocked(changeUserPassword).mockResolvedValue("no-password");

    expect(await submit()).toEqual({ success: false, error: expect.stringContaining("GitHub") });
  });

  it("hides internal errors from the user", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(changeUserPassword).mockRejectedValue(new Error("db down"));

    expect(await submit()).toEqual({
      success: false,
      error: "Something went wrong. Please try again.",
    });
  });
});

describe("deleteAccount", () => {
  it("deletes the signed-in user and signs out", async () => {
    expect(await deleteAccount("DELETE")).toEqual({ success: true });
    expect(deleteUserAccount).toHaveBeenCalledExactlyOnceWith("user-1");
    expect(signOut).toHaveBeenCalledExactlyOnceWith({ redirectTo: "/sign-in?deleted=1" });
  });

  it("rejects signed-out users", async () => {
    auth.mockResolvedValue(null);

    expect(await deleteAccount("DELETE")).toMatchObject({ success: false });
    expect(deleteUserAccount).not.toHaveBeenCalled();
  });

  it("requires the exact confirmation text", async () => {
    expect(await deleteAccount("delete")).toMatchObject({ success: false });
    expect(deleteUserAccount).not.toHaveBeenCalled();
  });

  it("keeps the user signed in when the delete fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(deleteUserAccount).mockRejectedValue(new Error("db down"));

    expect(await deleteAccount("DELETE")).toMatchObject({ success: false });
    expect(signOut).not.toHaveBeenCalled();
  });
});
