# Auth Security Review

**Last audit:** 2026-12-22
**Scope:** `src/auth.ts`, `src/auth.config.ts`, `src/proxy.ts`, `src/app/api/auth/**`, `src/actions/auth.ts`, `src/actions/profile.ts`, `src/lib/{tokens,verification,password-reset,email,account,auth-redirect,auth-errors}.ts`, `src/lib/validations/auth.ts`, `src/lib/db/profile.ts`, `src/app/(auth)/**`, `src/app/(dashboard)/profile/**`, `src/components/profile/**`, and the auth models in `prisma/schema.prisma`.

## Summary

| Severity | Count |
| -------- | ----- |
| Critical | 0 |
| High     | 0 |
| Medium   | 1 |
| Low      | 1 |

The auth code is in good shape. Tokens, hashing, single-use claims, server-side authorization and redirect handling are all done correctly. The one real gap is that nothing limits the rate of password guesses or account creation by IP or account.

## Findings

### [MEDIUM] No rate limiting on credentials sign-in, registration or change password
- **File:** `src/auth.ts:16-30`, `src/actions/auth.ts:62-87`, `src/app/api/auth/register/route.ts:31-79`, `src/actions/profile.ts:28-64`
- **Issue:** A search of `src/` for rate, limit and throttle code found only the 60s per-email cooldowns in `src/lib/verification.ts` and `src/lib/password-reset.ts`. These cover resend verification and forgot password only. Credentials `authorize` has no attempt counter, lockout or per-IP limit. It is reachable both through the `signInWithCredentials` server action and directly through NextAuth's `POST /api/auth/callback/credentials`. `POST /api/auth/register` runs a bcrypt hash at cost 12 and, when verification is on, sends a Resend email for every request. `changePassword` allows unlimited guesses of `currentPassword`, but it needs a valid session.
- **Attack scenario:**
  - An attacker can run unlimited online password guesses against a known email, for example with a credential-stuffing list. Only bcrypt cost (about 250 ms per guess per request) slows them, and parallel requests multiply the rate.
  - A script can call `/api/auth/register` repeatedly with throwaway addresses. That burns the Resend quota and sender reputation and loads the CPU with bcrypt hashing.
  - The per-email cooldown on resend and forgot password does not stop an attacker rotating through many victim addresses. Each victim still gets one email per minute.
- **Fix:** Add per-IP and per-email limiting, backed by shared storage because the app runs serverless. For example, use Upstash Ratelimit or a small `rate_limits` table in Neon. A reasonable setup is 5 to 10 failed sign-ins per 15 minutes per email+IP, and 5 registrations per hour per IP. Apply a similar limit to `changePassword` per user ID. For the NextAuth route handler, wrap `POST` in `src/app/api/auth/[...nextauth]/route.ts`, or check inside `authorize` using the request headers.
- **Verified:** Read all the listed files and grepped `src/` for rate/limit/throttle code. The only matches were the cooldowns and unrelated query `limit`s. The cooldowns do work as designed for their own endpoints, which is why this is Medium and not High.

### [LOW] Account enumeration through the registration response and sign-in timing
- **File:** `src/app/api/auth/register/route.ts:47-50`, `src/auth.ts:21-25`
- **Issue:**
  - Registration returns `409 "An account with this email already exists"`, which confirms an email is registered.
  - In `authorize`, an unknown email or an account without a password returns at line 22 without running bcrypt. A known email with a password runs `bcrypt.compare` at cost 12 (hundreds of ms). The response time therefore shows whether the email has a password account. The error text itself is identical ("Invalid email or password"), so only timing leaks.
- **Attack scenario:** An attacker with a list of emails can learn which are DevStash users, either through the 409 or by timing sign-in attempts. They can then target those users for phishing or credential stuffing. Without rate limiting (see above) this can be done at volume.
- **Fix:** For timing, compare against a fixed dummy hash when the user is missing:
  ```ts
  const hash = user?.password ?? DUMMY_BCRYPT_HASH; // precomputed at cost 12
  const isValid = await bcrypt.compare(password, hash);
  if (!user?.password || !isValid) return null;
  ```
  For registration, the 409 is a common product trade-off. If enumeration matters, return the same "check your email" response for existing addresses and send a "you already have an account" email instead. At minimum, rate limit the endpoint.
- **Verified:** Read the `authorize` flow and the register route. The sign-in error messages are uniform. Forgot password and resend verification return identical messages for existing and unknown emails, so those flows are not affected.

## Passed Checks

### Passwords
- ✅ bcryptjs with 12 salt rounds (`BCRYPT_SALT_ROUNDS` in `src/lib/validations/auth.ts:4`), used in register, reset and change password.
- ✅ New passwords are limited to 8-72 characters (`src/lib/validations/auth.ts:8-11`). This is shared by register, reset and change password, so the bcrypt limit is covered.
- ✅ `authorize` validates input with `loginSchema`, normalizes the email (trim, lowercase) exactly as registration does, and rejects users without a password (`src/auth.ts:17-22`).
- ✅ The `EmailNotVerifiedError` is thrown only after the password matches (`src/auth.ts:24-27`), so it does not leak whether an email exists.
- ✅ Hashes never leave the server. `getProfile` destructures `password` out and returns only `hasPassword` (`src/lib/db/profile.ts:48-52`). Register selects only `id`, `name` and `email`. `authorize` returns only `id`, `name`, `email` and `image`.
- ✅ Registration uses a Zod-parsed body, and `data` contains only `name`, `email` and the hash, so `isPro` and `emailVerified` cannot be mass-assigned (`src/app/api/auth/register/route.ts:44-56`). The P2002 race is handled.

### Email Verification
- ✅ Tokens are 32 bytes from `crypto.randomBytes` (256 bits) (`src/lib/tokens.ts:12-14`). Only the SHA-256 hash is stored.
- ✅ Expiry is 24 hours and is enforced on use by comparing against `new Date()` (`src/lib/verification.ts:87`).
- ✅ Tokens are single-use (`deleteMany` in a transaction with the update) and old tokens are replaced when a new one is created (`src/lib/verification.ts:18-27`).
- ✅ The verify endpoint rejects reset tokens through the `reset:` identifier prefix (`src/lib/verification.ts:85`). The reset flow rejects verification tokens in the same way (`src/lib/password-reset.ts:93`). The token is also validated against a 64-hex-character schema first.
- ✅ Resend gives the same response for known and unknown emails, has a 60s cooldown, and only sends to unverified password accounts.
- ✅ `EMAIL_VERIFICATION_ENABLED` is read only from server env (`src/lib/verification.ts:11-13`). It defaults to on and cannot be set by a client.

### Password Reset
- ✅ Tokens use 32 CSPRNG bytes, are stored hashed, and expire after 1 hour. Expiry is enforced both in `getResetTokenStatus` and inside the claiming transaction (`expires: { gt: new Date() }`, `src/lib/password-reset.ts:113-115`).
- ✅ The claim is atomic: `deleteMany` count inside `$transaction`, and a `count` of 0 returns invalid. Parallel submits cannot both succeed.
- ✅ The new password goes through the same `newPassword` schema as registration.
- ✅ The request form returns the same message for every email and only emails users that have a password. There is a 60s cooldown per email.
- ✅ The link host comes from `getAppUrl()`, which reads `APP_URL` or `AUTH_URL` (`src/lib/email.ts:25-27`), not from the request Host header.
- ✅ The reset page sets `referrer: "no-referrer"`, and the token is not logged. The verify route redirects to a URL that carries no token.
- ✅ A deleted user's token is claimed but updates nothing, and the action returns invalid.

### Profile & Account
- ✅ Both server actions call `auth()` on the server and use `session.user.id` only. No user ID comes from the client (`src/actions/profile.ts:32-33, 67-68`). The page also checks the session (`src/app/(dashboard)/profile/page.tsx:36-40`) in addition to the proxy matcher.
- ✅ Change password requires the current password and returns `no-password` server-side for accounts without one (`src/lib/account.ts:14-22`). Inputs are validated with Zod on the server.
- ✅ Delete account checks the `DELETE` confirmation server-side with `deleteAccountSchema`. It deletes only the session user's data in one transaction, removes the user's tokens, and then calls `signOut`.
- ✅ Profile queries select only safe fields.

### Redirects & Misc
- ✅ `getSafeCallbackUrl` allows only single-slash relative paths and rejects `//` and `/\` (`src/lib/auth-redirect.ts:5-10`). Its output is passed as `redirectTo` to NextAuth, whose default redirect callback prefixes relative URLs with the base URL. The proxy builds `callbackUrl` as a relative path.
- ✅ No `allowDangerousEmailAccountLinking`. A GitHub sign-in cannot take over an existing password account with the same email.
- ✅ Errors are logged server-side only (`console.error` of error objects). No tokens or secrets appear in logs or API responses. The only API routes are NextAuth, register and verify-email.
- ✅ Session callback copies `token.sub` into `session.user.id`, so the client cannot influence it.

### Informational (not counted)
- Other JWT sessions stay valid after a password reset or change. The project already documents this as a decision in `context/current-feature.md`, so it is not reported.

## Out of Scope

Handled by NextAuth v5 and Next.js and not reviewed: CSRF tokens on NextAuth routes, the Origin check on server actions, session cookie flags and prefixes, JWT signing and encryption, OAuth state, PKCE and nonce for GitHub, and `AUTH_SECRET` handling. Also not reviewed: the `.env` file (gitignored), unbuilt features (2FA, Stripe, Pro gating), and dashboard pages that read demo user data.
