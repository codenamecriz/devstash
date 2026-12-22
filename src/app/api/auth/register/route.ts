import bcrypt from "bcryptjs";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIp, rateLimitResponse } from "@/lib/rate-limit";
import { BCRYPT_SALT_ROUNDS, registerSchema } from "@/lib/validations/auth";
import { isEmailVerificationEnabled, sendVerificationEmail } from "@/lib/verification";

interface RegisteredUser {
  id: string;
  name: string | null;
  email: string;
}

interface RegisterResult {
  user: RegisteredUser;
  // Tells the client whether to ask the user to check their email
  verificationRequired: boolean;
}

type RegisterResponse =
  | { success: true; data: RegisterResult; error?: never }
  | { success: false; data?: never; error: string };

function errorResponse(error: string, status: number) {
  return Response.json({ success: false, error } satisfies RegisterResponse, { status });
}

function isUniqueConstraintError(error: unknown) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse("Invalid JSON body", 400);
  }

  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse(parsed.error.issues[0]?.message ?? "Invalid input", 400);
  }

  const limit = await checkRateLimit("register", getClientIp(request.headers));
  if (!limit.success) return rateLimitResponse(limit.reset);

  const { name, email, password } = parsed.data;

  try {
    const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (existing) {
      return errorResponse("An account with this email already exists", 409);
    }

    const hashedPassword = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);
    const user = await prisma.user.create({
      data: { name, email, password: hashedPassword },
      select: { id: true, name: true, email: true },
    });

    const verificationRequired = isEmailVerificationEnabled();
    if (verificationRequired) {
      // The account stays created if this fails; the user can resend from the sign-in page
      try {
        await sendVerificationEmail(user.email);
      } catch (error) {
        console.error("Failed to send verification email:", error);
      }
    }

    return Response.json(
      { success: true, data: { user, verificationRequired } } satisfies RegisterResponse,
      { status: 201 },
    );
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return errorResponse("An account with this email already exists", 409);
    }
    console.error("Registration failed:", error);
    return errorResponse("Something went wrong. Please try again.", 500);
  }
}
