import { describe, expect, it } from "vitest";
import { z } from "zod";

import { getFieldErrors } from "@/lib/validations/field-errors";

describe("getFieldErrors", () => {
  const schema = z
    .object({
      name: z.string().min(3, "Too short").regex(/^\d+$/, "Digits only"),
      tags: z.array(z.string().min(1, "Empty tag")),
    })
    .refine(({ name }) => name !== "999", "Form-level problem");

  function errorsFor(input: unknown) {
    const { error } = schema.safeParse(input);
    return error && getFieldErrors(error);
  }

  it("keeps the first message per field and leaves out valid fields", () => {
    expect(errorsFor({ name: "a", tags: [] })).toEqual({ name: "Too short" });
  });

  it("reports nested problems on the top-level field", () => {
    expect(errorsFor({ name: "123", tags: ["ok", ""] })).toEqual({ tags: "Empty tag" });
  });

  it("ignores problems that belong to no field", () => {
    expect(errorsFor({ name: "999", tags: [] })).toEqual({});
  });
});
