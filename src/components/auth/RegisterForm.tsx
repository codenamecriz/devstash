"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { z } from "zod";

import { registerSchema, type RegisterInput } from "@/lib/validations/auth";
import { Button } from "@/components/ui/button";
import { FormError, FormField } from "@/components/shared/FormField";

type FieldErrors = Partial<Record<keyof RegisterInput, string>>;

interface RegisterResponse {
  success: boolean;
  data?: { verificationRequired: boolean };
  error?: string;
  // Set on a 429, so the error shows as a toast instead of inline
  rateLimited?: boolean;
}

function getFieldErrors(error: z.ZodError<RegisterInput>): FieldErrors {
  const { fieldErrors } = z.flattenError(error);
  return Object.fromEntries(
    Object.entries(fieldErrors).map(([field, messages]) => [field, messages?.[0]]),
  );
}

async function registerUser(input: RegisterInput): Promise<RegisterResponse> {
  try {
    const response = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    const result = (await response.json()) as RegisterResponse;
    return { ...result, rateLimited: response.status === 429 };
  } catch {
    return { success: false, error: "Could not reach the server. Please try again." };
  }
}

export function RegisterForm() {
  const router = useRouter();
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string>();
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(undefined);

    const parsed = registerSchema.safeParse(Object.fromEntries(new FormData(event.currentTarget)));
    if (!parsed.success) {
      setFieldErrors(getFieldErrors(parsed.error));
      return;
    }
    setFieldErrors({});

    setPending(true);
    const result = await registerUser(parsed.data);
    if (!result.success) {
      setPending(false);
      if (result.rateLimited) {
        toast.error(result.error ?? "Too many attempts. Please try again later.");
        return;
      }
      setFormError(result.error ?? "Registration failed. Please try again.");
      return;
    }
    router.push(`/sign-in?registered=${result.data?.verificationRequired ? "verify" : "1"}`);
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="grid gap-4">
      <FormError message={formError} />
      <FormField
        name="name"
        label="Name"
        autoComplete="name"
        error={fieldErrors.name}
      />
      <FormField
        name="email"
        type="email"
        label="Email"
        autoComplete="email"
        placeholder="you@example.com"
        error={fieldErrors.email}
      />
      <FormField
        name="password"
        type="password"
        label="Password"
        autoComplete="new-password"
        error={fieldErrors.password}
      />
      <FormField
        name="confirmPassword"
        type="password"
        label="Confirm password"
        autoComplete="new-password"
        error={fieldErrors.confirmPassword}
      />
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Creating account..." : "Create account"}
      </Button>
    </form>
  );
}
