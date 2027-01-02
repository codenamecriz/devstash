"use client";

import { ErrorMessage, type ErrorPageProps } from "@/components/shared/ErrorMessage";

export default function ErrorPage(props: ErrorPageProps) {
  return <ErrorMessage {...props} />;
}
