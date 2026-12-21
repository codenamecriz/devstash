import { NextResponse, type NextRequest } from "next/server";

import { verifyEmailTokenSchema } from "@/lib/validations/auth";
import { verifyEmailToken, type VerifyEmailResult } from "@/lib/verification";

// The email link lands here so the token is consumed in a request handler,
// then the user is sent to the page that shows the result.
export async function GET(request: NextRequest) {
  const parsed = verifyEmailTokenSchema.safeParse(request.nextUrl.searchParams.get("token"));

  let status: VerifyEmailResult = "invalid";
  if (parsed.success) {
    try {
      status = await verifyEmailToken(parsed.data);
    } catch (error) {
      console.error("Email verification failed:", error);
      status = "invalid";
    }
  }

  return NextResponse.redirect(new URL(`/verify-email?status=${status}`, request.url));
}
