/**
 * Loading placeholder for the waitlist table (Suspense fallback).
 */
export function WaitlistSkeleton() {
  return (
    <div
      className="overflow-hidden rounded-2xl border"
      style={{
        background: "#141414",
        borderColor: "rgba(212, 175, 55, 0.22)",
      }}
      aria-busy="true"
      aria-label="Loading waitlist"
    >
      <div
        className="border-b px-4 py-4 sm:px-5"
        style={{ borderColor: "rgba(245, 239, 226, 0.08)" }}
      >
        <div
          className="h-10 w-full max-w-sm animate-pulse rounded-lg"
          style={{ background: "rgba(245, 239, 226, 0.06)" }}
        />
      </div>
      <div className="space-y-0 px-0">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="flex items-center gap-4 border-b px-5 py-4 last:border-b-0"
            style={{ borderColor: "rgba(245, 239, 226, 0.06)" }}
          >
            <div
              className="h-4 w-24 animate-pulse rounded"
              style={{ background: "rgba(245, 239, 226, 0.06)" }}
            />
            <div
              className="h-4 flex-1 animate-pulse rounded"
              style={{ background: "rgba(245, 239, 226, 0.05)" }}
            />
            <div
              className="hidden h-4 w-28 animate-pulse rounded sm:block"
              style={{ background: "rgba(245, 239, 226, 0.05)" }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
