import { z } from "zod";

export const PASSWORD_MIN_LENGTH = 8;
export const BCRYPT_SALT_ROUNDS = 12;
// bcrypt ignores everything after this; accented letters and emoji take more than one byte
const PASSWORD_MAX_BYTES = 72;

const email = z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address"));

const newPassword = z
  .string()
  .min(PASSWORD_MIN_LENGTH, `Password must be at least ${PASSWORD_MIN_LENGTH} characters`)
  .refine((value) => new TextEncoder().encode(value).length <= PASSWORD_MAX_BYTES, {
    message: `Password is too long. Use at most ${PASSWORD_MAX_BYTES} characters, or fewer with accents or emoji.`,
  });

function passwordsMatch(data: { password: string; confirmPassword: string }) {
  return data.password === data.confirmPassword;
}

const PASSWORDS_MATCH_ISSUE = { message: "Passwords do not match", path: ["confirmPassword"] };

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Password is required"),
});

export const registerSchema = z
  .object({
    name: z.string().trim().min(1, "Name is required").max(100, "Name is too long"),
    email,
    password: newPassword,
    confirmPassword: z.string(),
  })
  .refine(passwordsMatch, PASSWORDS_MATCH_ISSUE);

export type RegisterInput = z.infer<typeof registerSchema>;

// 32 random bytes, hex-encoded (see lib/tokens.ts)
export const tokenSchema = z.string().regex(/^[a-f0-9]{64}$/);

export const verifyEmailTokenSchema = tokenSchema;

export const resendVerificationSchema = z.object({ email });

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z
  .object({
    token: tokenSchema,
    password: newPassword,
    confirmPassword: z.string(),
  })
  .refine(passwordsMatch, PASSWORDS_MATCH_ISSUE);

// Typed by the user to confirm account deletion; checked on the client and the server
export const DELETE_ACCOUNT_CONFIRMATION = "DELETE";

export const deleteAccountSchema = z.object({
  confirmation: z.literal(DELETE_ACCOUNT_CONFIRMATION, {
    error: `Type ${DELETE_ACCOUNT_CONFIRMATION} to confirm`,
  }),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required"),
    password: newPassword,
    confirmPassword: z.string(),
  })
  .refine(passwordsMatch, PASSWORDS_MATCH_ISSUE);
