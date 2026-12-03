import { Suspense } from "react";
import Link from "next/link";
import { requireAdminAccess } from "@/lib/auth/is-admin";
import {
  queryWaitlistPage,
  WAITLIST_PAGE_SIZE,
} from "@/lib/db/admin-waitlist";
import { listRecentAdminLogs } from "@/lib/db/admin-logs";
import { WaitlistAdminTable } from "@/components/admin/WaitlistAdminTable";
import { WaitlistPagination } from "@/components/admin/WaitlistPagination";
import { WaitlistSearch } from "@/components/admin/WaitlistSearch";
import { WaitlistSkeleton } from "@/components/admin/WaitlistSkeleton";
import { AdminRecentActivity } from "@/components/admin/AdminRecentActivity";

export const metadata = {
  title: "Waitlist · Admin · Tenderside",
};

type SearchParams = Promise<{
  page?: string | string[];
  q?: string | string[];
}>;

function first(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? "";
  return value ?? "";
}

/**
 * Complete admin waitlist system.
 *
 * RBAC:
 * - Middleware: signed-in for /admin/*
 * - Layout + page: requireAdminAccess() → profiles.role === 'admin' else /forbidden
 * - Server Action: assertAdmin() before delete
 * - RLS: waitlist + admin_logs admin-only policies
 *
 * Features: count, table, search, pagination (12), optimistic delete, audit feed.
 */
export default async function AdminWaitlistPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  await requireAdminAccess({ loginNext: "/admin/waitlist" });

  const params = await searchParams;
  const q = first(params.q).trim();
  const pageRaw = parseInt(first(params.page), 10);
  const page = Number.isFinite(pageRaw) && pageRaw > 0 ? pageRaw : 1;

  return (
    <div style={{ color: "#F1E4C6" }}>
      <header className="mb-8 sm:mb-10">
        <p
          className="mb-2 text-[11px] font-medium uppercase tracking-[0.2em]"
          style={{ color: "#D4AF37" }}
        >
          Admin
        </p>
        <h1
          className="mb-2"
          style={{
            fontFamily: "var(--font-display)",
            fontSize: "clamp(28px, 4vw, 36px)",
            lineHeight: 1.15,
            color: "#D4AF37",
          }}
        >
          Waitlist
        </h1>
        <p className="text-sm leading-relaxed" style={{ color: "#B8B2A6" }}>
          Founding members · newest first · audited actions
        </p>
      </header>

      <Suspense key={`${q}|${page}`} fallback={<WaitlistSkeleton />}>
        <WaitlistContent page={page} query={q} />
      </Suspense>

      <Suspense
        fallback={
          <div
            className="mt-10 h-48 animate-pulse rounded-2xl border"
            style={{
              background: "#141414",
              borderColor: "rgba(212, 175, 55, 0.18)",
            }}
            aria-hidden
          />
        }
      >
        <RecentActivitySection />
      </Suspense>

      <p className="mt-8 text-sm">
        <Link
          href="/admin"
          className="transition-opacity hover:opacity-80"
          style={{ color: "#8C8577" }}
        >
          ← Back to admin
        </Link>
      </p>
    </div>
  );
}

async function WaitlistContent({
  page,
  query,
}: {
  page: number;
  query: string;
}) {
  const { rows, filteredTotal, absoluteTotal, error } =
    await queryWaitlistPage({
      page,
      pageSize: WAITLIST_PAGE_SIZE,
      query: query || undefined,
    });

  const totalPages = Math.max(
    1,
    Math.ceil(filteredTotal / WAITLIST_PAGE_SIZE)
  );
  const safePage = Math.min(page, totalPages);

  return (
    <>
      <div className="mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-center sm:justify-between">
        <div
          className="inline-flex shrink-0 items-baseline gap-2 rounded-2xl border px-5 py-3"
          style={{
            background: "#141414",
            borderColor: "rgba(212, 175, 55, 0.28)",
            boxShadow: "0 0 32px rgba(212, 175, 55, 0.06)",
          }}
        >
          <span
            className="text-3xl tabular-nums leading-none"
            style={{
              fontFamily: "var(--font-display)",
              color: "#F1E4C6",
            }}
          >
            {absoluteTotal}
          </span>
          <span className="text-sm" style={{ color: "#8C8577" }}>
            {absoluteTotal === 1 ? "person" : "people"} on the waitlist
          </span>
        </div>

        {query ? (
          <p className="text-sm" style={{ color: "#8C8577" }}>
            <span style={{ color: "#B8B2A6" }}>{filteredTotal}</span>
            {filteredTotal === 1 ? " match" : " matches"} for &ldquo;
            <span style={{ color: "#F1E4C6" }}>{query}</span>
            &rdquo;
          </p>
        ) : null}
      </div>

      {error ? (
        <div
          className="mb-6 rounded-xl border px-4 py-3 text-sm"
          style={{
            borderColor: "rgba(201, 138, 92, 0.4)",
            background: "rgba(201, 138, 92, 0.1)",
            color: "#C98A5C",
          }}
          role="alert"
        >
          Could not load the waitlist. Check admin role and RLS policies.
        </div>
      ) : null}

      <div
        className="overflow-hidden rounded-2xl border"
        style={{
          background: "#141414",
          borderColor: "rgba(212, 175, 55, 0.22)",
        }}
      >
        <div
          className="flex flex-col gap-3 border-b px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"
          style={{ borderColor: "rgba(245, 239, 226, 0.08)" }}
        >
          <Suspense fallback={null}>
            <WaitlistSearch initialQuery={query} />
          </Suspense>
          <p
            className="shrink-0 text-xs sm:text-sm"
            style={{ color: "#8C8577" }}
          >
            Page {safePage} of {totalPages}
          </p>
        </div>

        <WaitlistAdminTable
          entries={rows}
          isAbsolutelyEmpty={absoluteTotal === 0}
          hasActiveSearch={Boolean(query)}
        />

        <WaitlistPagination
          page={safePage}
          pageSize={WAITLIST_PAGE_SIZE}
          total={filteredTotal}
          query={query}
        />
      </div>
    </>
  );
}

async function RecentActivitySection() {
  const { rows, error } = await listRecentAdminLogs(10);
  return <AdminRecentActivity logs={rows} error={error} />;
}
