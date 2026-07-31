"use client";

import { useState, useTransition } from "react";
import { deleteWaitlistEntry } from "@/app/actions/admin";

type Entry = {
  id: string;
  email: string;
  name: string | null;
  created_at: string;
};

export function WaitlistAdminTable({
  initialEntries,
}: {
  initialEntries: Entry[];
}) {
  const [entries, setEntries] = useState(initialEntries);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleDelete(id: string) {
    if (!confirm("Remove this person from the waitlist?")) return;

    const previous = entries;
    setEntries((current) => current.filter((e) => e.id !== id));
    setError(null);

    startTransition(async () => {
      const result = await deleteWaitlistEntry(id);
      if (!result.success) {
        setEntries(previous);
        setError(result.error ?? "Delete failed");
      }
    });
  }

  if (entries.length === 0) {
    return (
      <p className="py-12 text-center text-sm" style={{ color: "var(--text-tertiary)" }}>
        No one on the waitlist yet.
      </p>
    );
  }

  return (
    <div>
      {error ? (
        <p className="mb-4 text-sm" style={{ color: "#c98a8a" }}>
          {error}
        </p>
      ) : null}

      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr
              className="border-b text-sm"
              style={{
                borderColor: "var(--border-subtle)",
                color: "var(--text-tertiary)",
              }}
            >
              <th className="pb-3 font-medium">Name</th>
              <th className="pb-3 font-medium">Email</th>
              <th className="pb-3 font-medium">Joined</th>
              <th className="pb-3 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((entry) => (
              <tr
                key={entry.id}
                className="border-b"
                style={{ borderColor: "var(--divider)" }}
              >
                <td className="py-4" style={{ color: "var(--text-primary)" }}>
                  {entry.name || "—"}
                </td>
                <td className="py-4" style={{ color: "var(--text-primary)" }}>
                  {entry.email}
                </td>
                <td
                  className="py-4 text-sm"
                  style={{ color: "var(--text-tertiary)" }}
                >
                  {new Date(entry.created_at).toLocaleDateString()}
                </td>
                <td className="py-4 text-right">
                  <button
                    type="button"
                    onClick={() => handleDelete(entry.id)}
                    disabled={isPending}
                    className="text-sm transition-opacity disabled:opacity-40"
                    style={{ color: "#c98a8a" }}
                  >
                    Remove
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
