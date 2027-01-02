import { describe, expect, it } from "vitest";

import { loginSchema, registerSchema } from "@/lib/validations/auth";

describe("new password length", () => {
  function register(password: string) {
    return registerSchema.safeParse({
      name: "Ada",
      email: "ada@example.com",
      password,
      confirmPassword: password,
    });
  }

  it.each([
    ["72 one-byte characters", "a".repeat(72)],
    ["36 two-byte characters", "é".repeat(36)],
  ])("accepts %s", (_label, password) => {
    expect(register(password).success).toBe(true);
  });

  it.each([
    ["73 one-byte characters", "a".repeat(73)],
    ["37 two-byte characters", "é".repeat(37)],
  ])("rejects %s", (_label, password) => {
    const result = register(password);

    expect(result.success).toBe(false);
    expect(result.error?.issues).toMatchObject([{ path: ["password"] }]);
  });

  it("doesn't apply to signing in, so existing passwords keep working", () => {
    const result = loginSchema.safeParse({ email: "ada@example.com", password: "é".repeat(40) });

    expect(result.success).toBe(true);
  });
});
