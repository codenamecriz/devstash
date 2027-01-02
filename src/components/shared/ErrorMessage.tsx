"use client";

import { useEffect } from "react";

import { Button } from "@/components/ui/button";

export interface ErrorPageProps {
  error: unknown;
  retry: () => void;
}

// Shared body of the error.tsx files
export function ErrorMessage({ error, retry }: ErrorPageProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div role="alert" className="flex flex-col items-center gap-4 py-12 text-center">
      <div className="space-y-1">
        <h1 className="text-lg font-semibold">Something went wrong</h1>
        <p className="text-sm text-muted-foreground">Check your connection and try again.</p>
      </div>
      <Button variant="outline" onClick={() => retry()}>
        Try again
      </Button>
    </div>
  );
}
