"use client";

import dynamic from "next/dynamic";

// The dialog and drawer are part of every dashboard page, so the editors only load once shown
export const CodeEditor = dynamic(
  () => import("@/components/items/CodeEditor").then((mod) => mod.CodeEditor),
  { loading: EditorSkeleton },
);

export const MarkdownEditor = dynamic(
  () => import("@/components/items/MarkdownEditor").then((mod) => mod.MarkdownEditor),
  { loading: EditorSkeleton },
);

function EditorSkeleton() {
  return (
    <div role="status" aria-label="Loading editor" className="h-50 animate-pulse rounded-lg bg-muted" />
  );
}
