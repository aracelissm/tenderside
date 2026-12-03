"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import Link from "next/link";
import { AppHeader } from "@/components/mvp/AppHeader";
import { SignOutButton } from "@/components/mvp/SignOutButton";
import { Button } from "@/components/ui/Button";
import { MANUAL_SECTIONS } from "@/lib/mvp/questions";

const DEMO: Record<string, string> = {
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

function EditForm() {
  const search = useSearchParams();
  const sectionId = search.get("section") ?? "communication";
  const meta =
    MANUAL_SECTIONS.find((s) => s.id === sectionId) ?? MANUAL_SECTIONS[0];

  const [content, setContent] = useState(DEMO[sectionId] ?? "");
  const [status, setStatus] = useState<"idle" | "saving" | "saved">("idle");

  async function handleSave() {
    setStatus("saving");
    // TODO: updateManualSection(manualId, sectionId, content)
    await new Promise((r) => setTimeout(r, 600));
    setStatus("saved");
    setTimeout(() => setStatus("idle"), 2000);
  }

  return (
    <div className="mx-auto max-w-[720px] px-5 pb-24 pt-10 sm:px-8">
      <Link
        href="/manual"
        className="mb-6 inline-block text-sm"
        style={{ color: "var(--text-tertiary)" }}
      >
        ← Back to Manual
      </Link>

      <h1
        className="mb-6"
        style={{
          fontFamily: "var(--font-display)",
          fontSize: 28,
          fontWeight: 400,
          color: "var(--antique-gold)",
        }}
      >
        {meta.title}
      </h1>

      <textarea
        value={content}
        onChange={(e) => {
          setContent(e.target.value);
          if (status === "saved") setStatus("idle");
        }}
        rows={10}
        className="mb-5 w-full resize-y rounded-2xl px-5 py-4 text-[15px] leading-relaxed outline-none"
        style={{
          background: "var(--surface-2)",
          border: "1px solid var(--border-default)",
          color: "var(--text-primary)",
          fontFamily: "var(--font-display)",
        }}
      />

      <div className="flex items-center gap-4">
        <Button onClick={handleSave} disabled={status === "saving"}>
          {status === "saving" ? "Saving…" : "Save changes"}
        </Button>
        {status === "saved" && (
          <span className="text-sm" style={{ color: "var(--antique-gold)" }}>
            Saved
          </span>
        )}
      </div>
    </div>
  );
}

export default function ManualEditPage() {
  return (
    <div className="min-h-screen" style={{ background: "var(--bg-page)" }}>
      <AppHeader right={<SignOutButton />} />
      <Suspense fallback={<div className="p-10 text-center" style={{ color: "var(--text-tertiary)" }}>Loading…</div>}>
        <EditForm />
      </Suspense>
    </div>
  );
}
