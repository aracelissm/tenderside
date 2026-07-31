"use client";

import Image from "next/image";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { AppHeader } from "@/components/mvp/AppHeader";

/**
 * Loading state while the Manual is "generated".
 * Later: call streamHumanManual / generateHumanManual here.
 * For now: brief pause then route to /manual with demo content.
 */
export default function GeneratingPage() {
  const router = useRouter();

  useEffect(() => {
    const t = setTimeout(() => {
      router.replace("/manual");
    }, 2800);
    return () => clearTimeout(t);
  }, [router]);

  return (
    <div className="min-h-screen" style={{ background: "var(--bg-page)" }}>
      <AppHeader />

      <main className="relative flex min-h-[calc(100vh-72px)] flex-col items-center justify-center overflow-hidden px-5 py-16 text-center">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background: `
              radial-gradient(ellipse 50% 40% at 50% 45%, rgba(212,175,55,0.15) 0%, transparent 65%),
              radial-gradient(circle at 20% 30%, rgba(231,201,122,0.06) 0%, transparent 40%),
              radial-gradient(circle at 80% 60%, rgba(212,175,55,0.05) 0%, transparent 35%)
            `,
          }}
        />

        <Image
          src="/brand/tenderside-mark.webp"
          alt=""
          width={320}
          height={299}
          className="relative mb-9 h-[120px] w-auto"
          style={{
            filter: "drop-shadow(0 0 40px rgba(212,175,55,0.35))",
          }}
          priority
        />

        <h1
          className="relative mb-2.5"
          style={{
            fontFamily: "var(--font-display)",
            fontSize: "clamp(26px, 3vw, 32px)",
            fontWeight: 400,
            color: "var(--warm-champagne)",
          }}
        >
          Creating your Human Manual…
        </h1>
        <p
          className="relative text-sm"
          style={{ color: "var(--text-tertiary)" }}
        >
          This may take a moment
        </p>
      </main>
    </div>
  );
}
