import type { z } from "zod";

// The first message per top-level field, for showing below the form's inputs
export function getFieldErrors<T>(error: z.ZodError<T>): Partial<Record<keyof T, string>> {
  const fieldErrors: Partial<Record<PropertyKey, string>> = {};
  for (const { path, message } of error.issues) {
    if (path.length > 0) fieldErrors[path[0]] ??= message;
  }
  return fieldErrors as Partial<Record<keyof T, string>>;
}
