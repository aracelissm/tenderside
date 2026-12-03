import { formatAdminAction, type AdminLogRow } from "@/lib/db/admin-logs";

function formatWhen(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

/**
 * Server Component: last N admin audit events.
 */
export function AdminRecentActivity({
  logs,
  error,
}: {
  logs: AdminLogRow[];
  error?: string | null;
}) {
  return (
    <section
      className="mt-10 overflow-hidden rounded-2xl border"
      style={{
        background: "#141414",
        borderColor: "rgba(212, 175, 55, 0.22)",
      }}
      aria-labelledby="admin-activity-heading"
    >
      <div
        className="border-b px-4 py-4 sm:px-5"
        style={{ borderColor: "rgba(245, 239, 226, 0.08)" }}
      >
        <h2
          id="admin-activity-heading"
          className="text-lg"
          style={{
            fontFamily: "var(--font-display)",
            color: "#D4AF37",
          }}
        >
          Recent Admin Activity
        </h2>
        <p className="mt-1 text-xs sm:text-sm" style={{ color: "#8C8577" }}>
          Last {logs.length > 0 ? logs.length : 10} actions · audit trail
        </p>
      </div>

      {error ? (
        <p
          className="px-4 py-6 text-sm sm:px-5"
          style={{ color: "#C98A5C" }}
          role="alert"
        >
          Could not load activity. Confirm admin JWT claim and RLS on
          admin_logs.
        </p>
      ) : logs.length === 0 ? (
        <p
          className="px-4 py-12 text-center text-sm sm:px-5"
          style={{ color: "#8C8577" }}
          role="status"
        >
          No admin actions recorded yet. Deletions and other sensitive
          operations will appear here.
        </p>
      ) : (
        <ul className="divide-y" style={{ borderColor: "rgba(245, 239, 226, 0.06)" }}>
          {logs.map((log) => (
            <li
              key={log.id}
              className="flex flex-col gap-1 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-5"
              style={{ borderColor: "rgba(245, 239, 226, 0.06)" }}
            >
              <div className="min-w-0">
                <p className="text-sm" style={{ color: "#F1E4C6" }}>
                  {formatAdminAction(log.action)}
                </p>
                {log.target ? (
                  <p
                    className="mt-0.5 truncate text-xs sm:text-sm"
                    style={{ color: "#B8B2A6" }}
                    title={log.target}
                  >
                    {log.target}
                  </p>
                ) : null}
              </div>
              <time
                dateTime={log.created_at}
                className="shrink-0 text-xs tabular-nums sm:text-sm"
                style={{ color: "#8C8577" }}
              >
                {formatWhen(log.created_at)}
              </time>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
