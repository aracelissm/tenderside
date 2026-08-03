import type { Metadata } from "next";
import Image from "next/image";
import { AppHeader } from "@/components/mvp/AppHeader";
import { Button } from "@/components/ui/Button";

type Props = {
  params: Promise<{ token: string }>;
};

export const metadata: Metadata = {
  robots: { index: false, follow: false, nocache: true },
};

/**
 * Recipient invitation when opening a private share link.
 * Later: validate token, track view, load manual.
 */
export default async function ShareInvitePage({ params }: Props) {
  const { token } = await params;

  return (
    <div className="min-h-screen" style={{ background: "var(--bg-page)" }}>
      <AppHeader />

      <main className="relative flex min-h-[calc(100vh-72px)] items-center justify-center px-5 py-16">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background: `
              linear-gradient(180deg, transparent 40%, rgba(11,11,13,0.95) 100%),
              radial-gradient(ellipse 40% 60% at 50% 35%, rgba(212,175,55,0.2) 0%, transparent 70%)
            `,
          }}
        />

        <div className="relative max-w-[440px] text-center">
          <Image
            src="/brand/tenderside-mark.webp"
            alt=""
            width={320}
            height={299}
            className="mx-auto mb-7 h-16 w-auto"
            style={{
              filter: "drop-shadow(0 0 28px rgba(212,175,55,0.4))",
            }}
            priority
          />

          <h1
            className="mb-3"
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "clamp(32px, 5vw, 40px)",
              fontWeight: 400,
              color: "var(--warm-champagne)",
              lineHeight: 1.15,
            }}
          >
            You&rsquo;ve been invited
          </h1>

          <p
            className="mb-9 text-base leading-relaxed"
            style={{ color: "var(--text-secondary)" }}
          >
            Someone who cares about you wants you to understand them better —
            through their Human Manual.
          </p>

          <Button href={`/share/${token}/view`} className="min-w-[200px]">
            Begin Journey →
          </Button>
        </div>
      </main>
    </div>
  );
}
