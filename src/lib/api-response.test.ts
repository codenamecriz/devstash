import { expect, it } from "vitest";

import { errorResponse } from "@/lib/api-response";

it("returns the error as JSON with the given status", async () => {
  const response = errorResponse("Not found", 404);

  expect(response.status).toBe(404);
  expect(await response.json()).toEqual({ success: false, error: "Not found" });
});
