"use client";

import Link from "next/link";
import { AppHeader } from "@/components/mvp/AppHeader";
import { SignOutButton } from "@/components/mvp/SignOutButton";
import { Button } from "@/components/ui/Button";
import { MANUAL_SECTIONS } from "@/lib/mvp/questions";

/** Demo section previews until generation is wired. */
const DEMO_PREVIEWS: Record<string, string> = {
  communication:
    "I usually write things down first, then share when I feel safe. Face-to-face and voice notes work best for me.",
  safety:
    "Consistency, honesty, and space to feel without fixing. Reassurance matters more than solutions sometimes.",
  overwhelm:
    "I go quiet and need space. Sitting with me without pressure helps more than questions.",
  conflict:
    "I need time before responding. Calm voices and a clear path back to repair matter most.",
  love: "I show love through presence and small thoughtful acts. I receive it best through quality time and specific words.",
  wish: "I care deeply even when I go quiet. Silence is how I protect the connection, not how I leave it.",
};

export default function ManualPage() {
  return (
    <div className="min-h-screen" style={{ background: "var(--bg-page)" }}>
      <AppHeader
        right={
          <>
            <SignOutButton />
            <Button href="/manual/share" size="sm">
              Share My Manual
            </Button>
          </>
        }
      />

      <main className="mx-auto max-w-[960px] px-5 pb-24 pt-10 sm:px-8">
        <div className="mb-8">
          <h1
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "clamp(30px, 4vw, 36px)",
              fontWeight: 400,
              color: "var(--antique-gold)",
            }}
          >
            My Human Manual
          </h1>
          <p
            className="mt-1.5 text-[13px] uppercase tracking-[0.06em]"
            style={{
              fontFamily: "var(--font-mono)",
              color: "var(--text-tertiary)",
            }}
          >
            Updated just now · {MANUAL_SECTIONS.length} sections
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          {MANUAL_SECTIONS.map((section) => (
            <div
              key={section.id}
              className="rounded-2xl border p-5 transition-colors"
              style={{
                background: "var(--surface-2)",
                borderColor: "var(--border-default)",
              }}
            >
              <h3
                className="mb-2"
                style={{
                  fontFamily: "var(--font-display)",
                  fontSize: 20,
                  fontWeight: 500,
                  color: "var(--text-primary)",
                }}
              >
                {section.title}
              </h3>
              <p
                className="mb-3.5 line-clamp-2 text-sm leading-relaxed"
                style={{ color: "var(--text-secondary)" }}
              >
                {DEMO_PREVIEWS[section.id] ?? "—"}
              </p>
              <Link
                href={`/manual/edit?section=${section.id}`}
                className="text-[13px] transition-colors"
                style={{ color: "var(--antique-gold)" }}
              >
                Edit
              </Link>
            </div>
          ))}
        </div>

        <div className="mt-10 flex justify-center sm:hidden">
          <Button href="/manual/share" className="w-full max-w-xs">
            Share My Manual
          </Button>
        </div>
      </main>
    </div>
  );
}
