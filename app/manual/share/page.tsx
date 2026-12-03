"use client";

import { useState } from "react";
import { AppHeader } from "@/components/mvp/AppHeader";
import { SignOutButton } from "@/components/mvp/SignOutButton";
import { Button } from "@/components/ui/Button";

type ShareLink = {
  id: string;
  token: string;
  viewCount: number;
  expiresLabel: string;
  warning?: boolean;
};

const INITIAL: ShareLink[] = [
  {
    id: "1",
    token: "xK9m2aF8pQ",
    viewCount: 12,
    expiresLabel: "Expires in 18 days",
  },
  {
    id: "2",
    token: "pQ3nb7HmR4",
    viewCount: 4,
    expiresLabel: "Expires in 2 days",
    warning: true,
  },
  {
    id: "3",
    token: "mR8tc1K9xL",
    viewCount: 31,
    expiresLabel: "No expiry · Last viewed yesterday",
  },
];

export default function ShareLinksPage() {
  const [links, setLinks] = useState(INITIAL);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  function handleCreate() {
    const id = `temp-${Date.now()}`;
    const token = Math.random().toString(36).slice(2, 12);
    setLinks((prev) => [
      {
        id,
        token,
        viewCount: 0,
        expiresLabel: "Expires in 30 days",
      },
      ...prev,
    ]);
  }

  async function handleCopy(link: ShareLink) {
    const url = `${typeof window !== "undefined" ? window.location.origin : ""}/share/${link.token}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(link.id);
      setTimeout(() => {
        setCopiedId((c) => (c === link.id ? null : c));
      }, 2000);
    } catch {
      /* ignore */
    }
  }

  function handleRevoke(id: string) {
    if (!confirm("Revoke this link? It will stop working immediately.")) return;
    setLinks((prev) => prev.filter((l) => l.id !== id));
  }

  return (
    <div className="min-h-screen" style={{ background: "var(--bg-page)" }}>
      <AppHeader right={<SignOutButton />} />

      <main className="mx-auto max-w-[1000px] px-5 pb-24 pt-10 sm:px-8">
        <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
          <h1
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "clamp(28px, 3.5vw, 32px)",
              fontWeight: 400,
              color: "var(--antique-gold)",
            }}
          >
            Share Links
          </h1>
          <Button onClick={handleCreate} size="sm">
            Create new link
          </Button>
        </div>

        {links.length === 0 ? (
          <p
            className="py-16 text-center text-sm"
            style={{ color: "var(--text-tertiary)" }}
          >
            No share links yet.
          </p>
        ) : (
          <div className="flex flex-col gap-2.5">
            {links.map((link) => (
              <div
                key={link.id}
                className="flex flex-wrap items-center gap-4 rounded-2xl border px-[18px] py-4"
                style={{
                  background: "var(--surface-2)",
                  borderColor: "var(--border-default)",
                }}
              >
                <span
                  className="min-w-[140px] text-[13px]"
                  style={{
                    fontFamily: "var(--font-mono)",
                    color: "var(--text-primary)",
                  }}
                >
                  /share/{link.token.slice(0, 8)}…
                </span>
                <span
                  className="flex-1 text-xs"
                  style={{
                    color: link.warning
                      ? "var(--gold-300)"
                      : "var(--text-tertiary)",
                  }}
                >
                  {link.viewCount} {link.viewCount === 1 ? "view" : "views"} ·{" "}
                  {link.expiresLabel}
                </span>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopy(link)}
                    className="rounded-pill px-3 py-1.5 text-xs transition-colors"
                    style={{
                      background: "var(--antique-gold)",
                      color: "var(--text-on-gold)",
                    }}
                  >
                    {copiedId === link.id ? "Copied" : "Copy"}
                  </button>
                  <button
                    type="button"
                    className="rounded-pill border px-3 py-1.5 text-xs transition-colors"
                    style={{
                      borderColor: "var(--border-default)",
                      color: "var(--text-secondary)",
                    }}
                  >
                    QR
                  </button>
                  <button
                    type="button"
                    className="rounded-pill border px-3 py-1.5 text-xs transition-colors"
                    style={{
                      borderColor: "var(--border-default)",
                      color: "var(--text-secondary)",
                    }}
                  >
                    Extend
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRevoke(link.id)}
                    className="rounded-pill border px-3 py-1.5 text-xs transition-colors"
                    style={{
                      borderColor: "var(--border-default)",
                      color: "#c98a8a",
                    }}
                  >
                    Revoke
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
