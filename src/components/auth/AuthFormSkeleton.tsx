export function AuthFormSkeleton({ fields }: { fields: number }) {
  return (
    <div className="grid gap-4" aria-hidden>
      {Array.from({ length: fields }, (_, i) => (
        <div key={i} className="grid gap-2">
          <div className="h-3.5 w-20 animate-pulse rounded bg-muted" />
          <div className="h-8 animate-pulse rounded-lg bg-muted" />
        </div>
      ))}
      <div className="h-8 animate-pulse rounded-lg bg-muted" />
    </div>
  );
}
