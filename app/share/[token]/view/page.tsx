import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AppHeader } from "@/components/mvp/AppHeader";
import { TrackShareView } from "@/components/mvp/TrackShareView";
import { getManualByShareToken } from "@/lib/db/share";
import { MANUAL_SECTIONS } from "@/lib/mvp/questions";

type Props = {
  params: Promise<{ token: string }>;
};

export const metadata: Metadata = {
  robots: { index: false, follow: false, nocache: true },
};

/**
 * Read-only Manual for a recipient.
 * Loads via security-definer RPC (RLS-safe for anon).
 */
export default async function ShareViewPage({ params }: Props) {
  const { token } = await params;
  const manual = await getManualByShareToken(token);

  if (!manual) {
    notFound();
  }

  return (
    <div className="min-h-screen" style={{ background: "var(--bg-page)" }}>
      <AppHeader />
      <TrackShareView token={token} />

      <main className="mx-auto max-w-[720px] px-5 pb-24 pt-10 sm:px-8">
        <p
          className="mb-2 text-[11px] uppercase tracking-[0.18em]"
          style={{
            fontFamily: "var(--font-mono)",
            color: "var(--antique-gold)",
          }}
        >
          Shared with you
        </p>
        <h1
          className="mb-10"
          style={{
            fontFamily: "var(--font-display)",
            fontSize: "clamp(30px, 4vw, 36px)",
            fontWeight: 400,
            color: "var(--warm-champagne)",
          }}
        >
          {manual.title || "Their Human Manual"}
        </h1>

        <div className="flex flex-col gap-6">
          {MANUAL_SECTIONS.map((section) => {
            const body =
              manual.content[section.id] ?? manual.content[section.title];
            if (!body) return null;
            return (
              <section key={section.id}>
                <h2
                  className="mb-3"
                  style={{
                    fontFamily: "var(--font-display)",
                    fontSize: 22,
                    fontWeight: 500,
                    color: "var(--antique-gold)",
                  }}
                >
                  {section.title}
                </h2>
                <p
                  className="whitespace-pre-wrap text-[16px] leading-relaxed"
                  style={{
                    color: "var(--text-primary)",
                    fontFamily: "var(--font-display)",
                  }}
                >
                  {body}
                </p>
              </section>
            );
          })}
        </div>

        <p
          className="mt-14 text-center text-sm"
          style={{ color: "var(--text-tertiary)" }}
        >
          <Link href="/" style={{ color: "var(--antique-gold)" }}>
            Create your own Manual
          </Link>
        </p>
      </main>
    </div>
  );
}
