"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState, useTransition } from "react";
import { Search, Loader2 } from "lucide-react";

/**
 * Server-driven search: updates `?q=` and resets to page 1.
 * Debounced so typing stays smooth.
 */
export function WaitlistSearch({
  initialQuery = "",
}: {
  initialQuery?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [value, setValue] = useState(initialQuery);
  const [isPending, startTransition] = useTransition();

  // Sync if the URL changes externally (e.g. clear link).
  useEffect(() => {
    setValue(initialQuery);
  }, [initialQuery]);

  const commit = useCallback(
    (next: string) => {
      const params = new URLSearchParams(searchParams.toString());
      const trimmed = next.trim();
      if (trimmed) {
        params.set("q", trimmed);
      } else {
        params.delete("q");
      }
      params.delete("page"); // reset pagination on new search
      const qs = params.toString();
      startTransition(() => {
        router.push(qs ? `${pathname}?${qs}` : pathname);
      });
    },
    [pathname, router, searchParams]
  );

  useEffect(() => {
    const handle = window.setTimeout(() => {
      if (value.trim() !== initialQuery.trim()) {
        commit(value);
      }
    }, 350);
    return () => window.clearTimeout(handle);
  }, [value, initialQuery, commit]);

  return (
    <label className="relative block min-w-0 flex-1 sm:max-w-sm">
      <span className="sr-only">Search waitlist by name or email</span>
      {isPending ? (
        <Loader2
          size={16}
          strokeWidth={1.75}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 animate-spin"
          style={{ color: "#D4AF37" }}
          aria-hidden
        />
      ) : (
        <Search
          size={16}
          strokeWidth={1.75}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"
          style={{ color: "#8C8577" }}
          aria-hidden
        />
      )}
      <input
        type="search"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            commit(value);
          }
        }}
        placeholder="Search by name or email…"
        autoComplete="off"
        className="w-full rounded-lg border bg-transparent py-2.5 pl-9 pr-3 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(212,175,55,0.35)]"
        style={{
          borderColor: "rgba(245, 239, 226, 0.12)",
          background: "#0B0B0D",
          color: "#F1E4C6",
        }}
      />
    </label>
  );
}
