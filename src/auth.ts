import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { PrismaAdapter } from "@auth/prisma-adapter";
import bcrypt from "bcryptjs";
import { EmailNotVerifiedError, RateLimitedError } from "@/lib/auth-errors";
import { prisma } from "@/lib/prisma";
import {
  checkRateLimit,
  getClientIp,
  getRateLimitKey,
  getRetryAfterSeconds,
} from "@/lib/rate-limit";
import { loginSchema } from "@/lib/validations/auth";
import { isEmailVerificationEnabled } from "@/lib/verification";
import authConfig from "./auth.config";

const credentialsProvider = Credentials({
  credentials: {
    email: { label: "Email", type: "email" },
    password: { label: "Password", type: "password" },
  },
  async authorize(credentials, request) {
    const parsed = loginSchema.safeParse(credentials);
    if (!parsed.success) return null;

    const { email, password } = parsed.data;

    const ip = getClientIp(request.headers);
    const limit = await checkRateLimit("login", getRateLimitKey(ip, email));
    if (!limit.success) throw new RateLimitedError(getRetryAfterSeconds(limit.reset));

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user?.password) return null;

    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) return null;

    if (!user.emailVerified && isEmailVerificationEnabled()) throw new EmailNotVerifiedError();

    return { id: user.id, name: user.name, email: user.email, image: user.image };
  },
});

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  session: { strategy: "jwt" },
  ...authConfig,
  providers: authConfig.providers.map((provider) =>
    typeof provider !== "function" && provider.id === "credentials"
      ? credentialsProvider
      : provider,
  ),
  callbacks: {
    session({ session, token }) {
      if (token.sub) {
        session.user.id = token.sub;
      }
      return session;
    },
  },
});
