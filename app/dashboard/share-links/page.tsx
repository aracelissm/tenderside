import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  listMyShareTokens,
  summarizeShareLinks,
} from "@/lib/db/share-tokens";
import { ShareLinksTable } from "@/components/dashboard/ShareLinksTable";

export const metadata = {
  title: "Share links · Tenderside",
};

function resolveOrigin(headerStore: Headers): string {
  const fromEnv =
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (fromEnv) return fromEnv.replace(/\/$/, "");

  const host = headerStore.get("x-forwarded-host") ?? headerStore.get("host");
  const proto = headerStore.get("x-forwarded-proto") ?? "https";
  if (host) return `${proto}://${host}`.replace(/\/$/, "");

  return "https://tenderside.com";
}

/**
 * Share Link Analytics — owner-only.
 *
 * Protection:
 * - middleware: /dashboard/* requires session
 * - layout + page: getUser() redirect if missing
 * - data: list_my_share_tokens filters created_by = auth.uid() + RLS
 */
export default async function ShareLinksDashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/dashboard/share-links");
  }

  const links = await listMyShareTokens();
  const summary = summarizeShareLinks(links);
  const headerStore = await headers();
  const origin = resolveOrigin(headerStore);

  return (
    <div style={{ color: "#F1E4C6" }}>
      <header className="mb-8 sm:mb-10">
        <p
          className="mb-2 text-[11px] font-medium uppercase tracking-[0.2em]"
          style={{ color: "#D4AF37" }}
        >
          Dashboard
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
          Share links
        </h1>
        <p className="max-w-xl text-sm leading-relaxed" style={{ color: "#B8B2A6" }}>
          Quiet analytics for the people you&rsquo;ve invited to read your
          Manual — views, last open, and revoke when you need to.
        </p>
      </header>

      {/* Summary cards */}
      <div className="mb-8 grid gap-3 sm:mb-10 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryCard
          label="Active links"
          value={summary.activeLinks}
          hint="Not revoked or expired"
        />
        <SummaryCard
          label="Total views"
          value={summary.totalViews}
          hint="Across all your links"
          accent
        />
        <SummaryCard
          label="All links"
          value={summary.totalLinks}
          hint="Including past links"
        />
        <SummaryCard
          label="Revoked"
          value={summary.revokedLinks}
          hint={`${summary.expiredLinks} expired`}
        />
      </div>

      {/* Table */}
      <section
        className="overflow-hidden rounded-2xl border"
        style={{
          background: "#141414",
          borderColor: "rgba(212, 175, 55, 0.22)",
        }}
        aria-labelledby="share-links-table-heading"
      >
        <div
          className="flex flex-col gap-1 border-b px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"
          style={{ borderColor: "rgba(245, 239, 226, 0.08)" }}
        >
          <div>
            <h2
              id="share-links-table-heading"
              className="text-lg"
              style={{
                fontFamily: "var(--font-display)",
                color: "#F1E4C6",
              }}
            >
              Your links
            </h2>
            <p className="text-xs sm:text-sm" style={{ color: "#8C8577" }}>
              Only you can see this list
            </p>
          </div>
          <Link
            href="/manual/share"
            className="text-sm transition-opacity hover:opacity-80"
            style={{ color: "#D4AF37" }}
          >
            Manage from Manual →
          </Link>
        </div>

        <ShareLinksTable links={links} origin={origin} />
      </section>

      <p className="mt-8 text-sm" style={{ color: "#8C8577" }}>
        <Link
          href="/manual"
          className="transition-opacity hover:opacity-80"
          style={{ color: "#8C8577" }}
        >
          ← Back to Manual
        </Link>
      </p>
    </div>
  );
}

function SummaryCard({
  label,
  value,
  hint,
  accent = false,
}: {
  label: string;
  value: number;
  hint: string;
  accent?: boolean;
}) {
  return (
    <div
      className="rounded-2xl border px-5 py-4"
      style={{
        background: "#141414",
        borderColor: accent
          ? "rgba(212, 175, 55, 0.35)"
          : "rgba(212, 175, 55, 0.18)",
        boxShadow: accent ? "0 0 28px rgba(212, 175, 55, 0.06)" : undefined,
      }}
    >
      <p
        className="text-[11px] font-medium uppercase tracking-[0.16em]"
        style={{ color: "#8C8577" }}
      >
        {label}
      </p>
      <p
        className="mt-2 text-3xl tabular-nums leading-none"
        style={{
          fontFamily: "var(--font-display)",
          color: accent ? "#D4AF37" : "#F1E4C6",
        }}
      >
        {value}
      </p>
      <p className="mt-2 text-xs" style={{ color: "#8C8577" }}>
        {hint}
      </p>
    </div>
  );
}
