"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteMyAnswers } from "@/app/actions/beta";

/**
 * "Delete my answers": two steps so it can't happen by accident. The second
 * step says plainly what goes and what stays.
 */
export function DeleteAnswers() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function confirmDelete() {
    setError(null);
    startTransition(async () => {
      const result = await deleteMyAnswers();
      if (!result.success) {
        setError(result.error);
        return;
      }
      router.push("/create");
      router.refresh();
    });
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-sm underline-offset-4 transition-colors hover:underline"
        style={{ color: "var(--text-tertiary)" }}
      >
        Delete my answers
      </button>
    );
  }

  return (
    <div
      role="alertdialog"
      aria-labelledby="delete-title"
      className="max-w-[56ch] rounded-2xl border p-5"
      style={{ borderColor: "var(--border-default)", background: "var(--surface-2)" }}
    >
      <h2
        id="delete-title"
        className="mb-2"
        style={{ fontFamily: "var(--font-display)", fontSize: 20, color: "var(--warm-champagne)" }}
      >
        Delete everything?
      </h2>
      <p className="mb-4 text-[15px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
        This permanently deletes all your answers and every link you have
        shared. Those links stop working right away. It can&rsquo;t be undone.
        You stay signed in and can start again whenever you like.
      </p>
      {error && (
        <p role="alert" className="mb-3 text-sm" style={{ color: "var(--text-secondary)" }}>
          {error}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={confirmDelete}
          disabled={pending}
          className="rounded-pill px-4 py-2 text-sm transition-colors disabled:opacity-50"
          style={{ background: "#c98a8a", color: "#1a1010" }}
        >
          {pending ? "Deleting…" : "Yes, delete everything"}
        </button>
        <button
          type="button"
          onClick={() => setOpen(false)}
          disabled={pending}
          className="text-sm"
          style={{ color: "var(--text-secondary)" }}
        >
          Keep my answers
        </button>
      </div>
    </div>
  );
}
