import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import authConfig from "./auth.config";
import { getItemTypeName } from "@/lib/constants/item-types";

const { auth } = NextAuth(authConfig);

export const proxy = auth((req) => {
  if (!req.auth) {
    const signInUrl = new URL("/sign-in", req.nextUrl.origin);
    signInUrl.searchParams.set("callbackUrl", `${req.nextUrl.pathname}${req.nextUrl.search}`);
    return NextResponse.redirect(signInUrl);
  }

  // The items page streams, so its own notFound() is too late to set the status.
  // /not-found has no route, so Next.js serves the 404 page with a real 404 status.
  const itemTypeSlug = req.nextUrl.pathname.match(/^\/items\/([^/]+)\/?$/)?.[1];
  if (itemTypeSlug && !getItemTypeName(itemTypeSlug)) {
    return NextResponse.rewrite(new URL("/not-found", req.nextUrl.origin));
  }
});

export const config = {
  matcher: ["/dashboard/:path*", "/profile/:path*", "/items/:path*"],
};
