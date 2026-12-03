"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { deleteWaitlistEntry } from "@/app/actions/admin";
import type { WaitlistRow } from "@/lib/db/admin-waitlist";

function formatJoined(iso: string): string {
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

type Props = {
  entries: WaitlistRow[];
  /** True when the full waitlist is empty (not just this page / filter). */
  isAbsolutelyEmpty: boolean;
  /** True when a search is active but no rows matched. */
  hasActiveSearch: boolean;
};

/**
 * Waitlist rows + optimistic delete.
 * Pagination and search live on the server via URL params.
 */
export function WaitlistAdminTable({
  entries,
  isAbsolutelyEmpty,
  hasActiveSearch,
}: Props) {
  const router = useRouter();
  const [rows, setRows] = useState(entries);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  // Keep local state in sync when server props change (search / pagination / refresh).
  useEffect(() => {
    setRows(entries);
  }, [entries]);

  function handleDelete(id: string, label: string) {
    if (
      !confirm(
        `Remove ${label} from the waitlist?\n\nThis cannot be undone.`
      )
    ) {
      return;
    }

    const previous = rows;
    setError(null);
    setPendingId(id);

    // Optimistic: remove immediately for a calm, instant UI.
    setRows((current) => current.filter((e) => e.id !== id));

    startTransition(async () => {
      const result = await deleteWaitlistEntry(id);
      setPendingId(null);

      if (!result.success) {
        // Rollback on failure.
        setRows(previous);
        setError(result.error ?? "Delete failed");
        return;
      }

      // Confirm server state (totals, pagination edges).
      router.refresh();
    });
  }

  if (rows.length === 0) {
    return (
      <div className="px-4 py-16 text-center sm:px-5" role="status">
        <p
          className="text-lg"
          style={{
            fontFamily: "var(--font-display)",
            color: "#F1E4C6",
          }}
        >
          {isAbsolutelyEmpty
            ? "No one on the waitlist yet"
            : hasActiveSearch
              ? "No matches"
              : "No entries on this page"}
        </p>
        <p className="mt-2 text-sm" style={{ color: "#8C8577" }}>
          {isAbsolutelyEmpty
            ? "When someone joins from the homepage, they’ll appear here."
            : hasActiveSearch
              ? "Try a different name or email."
              : "Go back a page to see more entries."}
        </p>
      </div>
    );
  }

  return (
    <div>
      {error ? (
        <p
          className="border-b px-4 py-3 text-sm sm:px-5"
          style={{
            borderColor: "rgba(245, 239, 226, 0.08)",
            color: "#C98A5C",
          }}
          role="alert"
        >
          {error}
        </p>
      ) : null}

      {/* Desktop table */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[640px] text-left">
          <thead>
            <tr
              className="border-b text-[11px] uppercase tracking-[0.14em]"
              style={{
                borderColor: "rgba(245, 239, 226, 0.08)",
                color: "#8C8577",
              }}
            >
              <th className="px-5 py-3 font-medium">Name</th>
              <th className="px-5 py-3 font-medium">Email</th>
              <th className="px-5 py-3 font-medium">Date joined</th>
              <th className="px-5 py-3 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((entry) => {
              const busy = isPending && pendingId === entry.id;
              return (
                <tr
                  key={entry.id}
                  className="border-b transition-colors last:border-b-0 hover:bg-[rgba(212,175,55,0.04)]"
                  style={{ borderColor: "rgba(245, 239, 226, 0.06)" }}
                >
                  <td
                    className="px-5 py-3.5 text-sm"
                    style={{ color: entry.name ? "#F5EFE2" : "#8C8577" }}
                  >
                    {entry.name || "—"}
                  </td>
                  <td
                    className="max-w-[280px] truncate px-5 py-3.5 text-sm"
                    style={{ color: "#F1E4C6" }}
                    title={entry.email}
                  >
                    {entry.email}
                  </td>
                  <td
                    className="whitespace-nowrap px-5 py-3.5 text-sm tabular-nums"
                    style={{ color: "#B8B2A6" }}
                  >
                    {formatJoined(entry.created_at)}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => handleDelete(entry.id, entry.email)}
                      disabled={isPending}
                      className="inline-flex items-center gap-1.5 text-sm transition-opacity hover:opacity-80 disabled:opacity-40"
                      style={{ color: "#C98A5C" }}
                      aria-label={`Remove ${entry.email}`}
                    >
                      {busy ? (
                        <Loader2
                          size={14}
                          className="animate-spin"
                          aria-hidden
                        />
                      ) : (
                        <Trash2 size={14} aria-hidden />
                      )}
                      Remove
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <ul className="md:hidden">
        {rows.map((entry) => {
          const busy = isPending && pendingId === entry.id;
          return (
            <li
              key={entry.id}
              className="border-b px-4 py-4 last:border-b-0"
              style={{ borderColor: "rgba(245, 239, 226, 0.06)" }}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p
                    className="text-sm font-medium"
                    style={{ color: entry.name ? "#F5EFE2" : "#8C8577" }}
                  >
                    {entry.name || "No name"}
                  </p>
                  <p
                    className="mt-1 truncate text-sm"
                    style={{ color: "#F1E4C6" }}
                    title={entry.email}
                  >
                    {entry.email}
                  </p>
                  <p
                    className="mt-1.5 text-xs tabular-nums"
                    style={{ color: "#8C8577" }}
                  >
                    {formatJoined(entry.created_at)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(entry.id, entry.email)}
                  disabled={isPending}
                  className="inline-flex shrink-0 items-center gap-1 text-sm transition-opacity hover:opacity-80 disabled:opacity-40"
                  style={{ color: "#C98A5C" }}
                  aria-label={`Remove ${entry.email}`}
                >
                  {busy ? (
                    <Loader2 size={14} className="animate-spin" aria-hidden />
                  ) : (
                    <Trash2 size={14} aria-hidden />
                  )}
                  Remove
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
