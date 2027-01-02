"use client";

import { ErrorMessage, type ErrorPageProps } from "@/components/shared/ErrorMessage";

// Catches what the route groups can't: errors in their own layouts, e.g. signing out in the sidebar
export default function ErrorPage(props: ErrorPageProps) {
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <ErrorMessage {...props} />
    </main>
  );
}
