import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

type Props = {
  page: number;
  pageSize: number;
  total: number;
  /** Current search query (preserved across pages). */
  query?: string;
};

function hrefFor(page: number, query?: string): string {
  const params = new URLSearchParams();
  if (query?.trim()) params.set("q", query.trim());
  if (page > 1) params.set("page", String(page));
  const qs = params.toString();
  return qs ? `/admin/waitlist?${qs}` : "/admin/waitlist";
}

/**
 * Server Component pagination — plain links, no client JS required.
 */
export function WaitlistPagination({ page, pageSize, total, query }: Props) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  if (totalPages <= 1 || total === 0) return null;

  const safePage = Math.min(Math.max(1, page), totalPages);
  const from = (safePage - 1) * pageSize + 1;
  const to = Math.min(safePage * pageSize, total);

  const linkClass =
    "inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-sm transition-opacity hover:opacity-90 disabled:pointer-events-none disabled:opacity-35";

  const linkStyle = {
    borderColor: "rgba(212, 175, 55, 0.28)",
    background: "#0B0B0D",
    color: "#F1E4C6",
  } as const;

  return (
    <nav
      className="flex flex-col items-center justify-between gap-3 border-t px-4 py-4 sm:flex-row sm:px-5"
      style={{ borderColor: "rgba(245, 239, 226, 0.08)" }}
      aria-label="Waitlist pagination"
    >
      <p className="text-xs sm:text-sm" style={{ color: "#8C8577" }}>
        Showing{" "}
        <span className="tabular-nums" style={{ color: "#B8B2A6" }}>
          {from}–{to}
        </span>{" "}
        of{" "}
        <span className="tabular-nums" style={{ color: "#B8B2A6" }}>
          {total}
        </span>
      </p>

      <div className="flex items-center gap-2">
        {safePage <= 1 ? (
          <span
            className={linkClass}
            style={{ ...linkStyle, opacity: 0.35 }}
            aria-disabled
          >
            <ChevronLeft size={16} aria-hidden />
            Prev
          </span>
        ) : (
          <Link
            href={hrefFor(safePage - 1, query)}
            className={linkClass}
            style={linkStyle}
            prefetch
          >
            <ChevronLeft size={16} aria-hidden />
            Prev
          </Link>
        )}

        <span
          className="min-w-[4.5rem] text-center text-sm tabular-nums"
          style={{ color: "#B8B2A6" }}
        >
          {safePage} / {totalPages}
        </span>

        {safePage >= totalPages ? (
          <span
            className={linkClass}
            style={{ ...linkStyle, opacity: 0.35 }}
            aria-disabled
          >
            Next
            <ChevronRight size={16} aria-hidden />
          </span>
        ) : (
          <Link
            href={hrefFor(safePage + 1, query)}
            className={linkClass}
            style={linkStyle}
            prefetch
          >
            Next
            <ChevronRight size={16} aria-hidden />
          </Link>
        )}
      </div>
    </nav>
  );
}
