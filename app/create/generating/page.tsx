"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppHeader } from "@/components/mvp/AppHeader";

/**
 * The "creating your manual" moment. During beta the manual is the person's own
 * answers laid out (no AI writes it), so this is a short, calm pause rather
 * than real work. Nothing here says or implies an AI is involved.
 */
const STEPS = [
  "Gathering your answers…",
  "Laying out your manual…",
  "Almost ready…",
];

export default function GeneratingPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);

  useEffect(() => {
    const a = setTimeout(() => setStep(1), 1800);
    const b = setTimeout(() => setStep(2), 3600);
    const done = setTimeout(() => router.replace("/manual"), 5400);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
      clearTimeout(done);
    };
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
          Creating your manual…
        </h1>
        <p
          key={step}
          aria-live="polite"
          className="relative animate-fade-up text-sm"
          style={{ color: "var(--text-tertiary)" }}
        >
          {STEPS[step]}
        </p>
      </main>
    </div>
  );
}
