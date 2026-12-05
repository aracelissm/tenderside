"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import {
  createMyShareLink,
  extendShareLink,
  revokeShareLink,
} from "@/app/actions/share";

export type ShareLinkView = {
  id: string;
  token: string;
  viewCount: number;
  expiresAt: string | null;
  revokedAt: string | null;
  createdAt: string;
  /** How many answers this link carries. */
  answerCount: number;
};

export type AnsweredQuestion = { id: string; prompt: string };

function statusOf(link: ShareLinkView): "active" | "revoked" | "expired" {
  if (link.revokedAt) return "revoked";
  if (link.expiresAt && Date.parse(link.expiresAt) <= Date.now()) return "expired";
  return "active";
}

function expiryLabel(link: ShareLinkView): string {
  const status = statusOf(link);
  if (status === "revoked") return "Revoked";
  if (status === "expired") return "Expired";
  if (!link.expiresAt) return "No expiry";
  const days = Math.ceil((Date.parse(link.expiresAt) - Date.now()) / 86_400_000);
  return days <= 1 ? "Expires today" : `Expires in ${days} days`;
}

/**
 * The visible name of a link. People who aren't technical shouldn't have to
 * look at a long random string, so the list shows when the link was made and
 * what it carries. The real, secret address is only used when copying or
 * sharing. (A timestamp must never BE the address: it's guessable.)
 */
function displayName(link: ShareLinkView): string {
  const when = new Date(link.createdAt).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
  return `Link from ${when}`;
}

/**
 * Real share links for the signed-in person's answers: pick what to share (or
 * share everything), then copy, send, extend or revoke. Everything runs through
 * the server actions in app/actions/share.ts.
 */
export function ShareLinks({
  links,
  questions,
  betaEndsLabel,
  betaEndsAtIso,
}: {
  links: ShareLinkView[];
  questions: AnsweredQuestion[];
  betaEndsLabel: string;
  betaEndsAtIso: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  // Which link's QR code is open, and its image (drawn in the browser).
  const [qr, setQr] = useState<{ id: string; src: string } | null>(null);
  const [selected, setSelected] = useState<string[]>(() => questions.map((q) => q.id));

  const allSelected = questions.length > 0 && selected.length === questions.length;
  const canShareNative =
    typeof navigator !== "undefined" && typeof navigator.share === "function";
  const betaEndMs = Date.parse(betaEndsAtIso);

  function run(task: () => Promise<{ success: boolean; error?: string }>) {
    setMessage(null);
    startTransition(async () => {
      const result = await task();
      if (!result.success) setMessage(result.error ?? "Something went wrong.");
      router.refresh();
    });
  }

  function toggle(id: string) {
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  }

  function toggleAll() {
    setSelected(allSelected ? [] : questions.map((q) => q.id));
  }

  // The invitation page: the warm landing before the answers.
  const urlFor = (link: ShareLinkView) => `${window.location.origin}/share/${link.token}`;

  async function copy(link: ShareLinkView) {
    try {
      await navigator.clipboard.writeText(urlFor(link));
      setCopiedId(link.id);
      setTimeout(() => setCopiedId((c) => (c === link.id ? null : c)), 2000);
    } catch {
      setMessage("Couldn't copy automatically. Please try again.");
    }
  }

  async function send(link: ShareLinkView) {
    try {
      await navigator.share({
        title: "Understanding me",
        text: "I want to share something with you.",
        url: urlFor(link),
      });
    } catch {
      /* the person closed the share sheet: nothing to do */
    }
  }

  async function toggleQr(link: ShareLinkView) {
    if (qr?.id === link.id) {
      setQr(null);
      return;
    }
    try {
      // Loaded on demand and drawn locally: the secret link never goes to a
      // third-party QR service.
      const QRCode = (await import("qrcode")).default;
      const src = await QRCode.toDataURL(urlFor(link), {
        width: 260,
        margin: 2,
        errorCorrectionLevel: "M",
        color: { dark: "#000000", light: "#ffffff" },
      });
      setQr({ id: link.id, src });
    } catch {
      setMessage("Couldn't make the QR code. Please try again.");
    }
  }

  function revoke(link: ShareLinkView) {
    if (!confirm("Revoke this link? It will stop working immediately.")) return;
    run(() => revokeShareLink(link.id));
  }

  return (
    <>
      <h1
        className="mb-3"
        style={{
          fontFamily: "var(--font-display)",
          fontSize: "clamp(28px, 3.5vw, 34px)",
          fontWeight: 400,
          color: "var(--warm-champagne)",
        }}
      >
        Share my manual
      </h1>
      <p
        className="mb-8 max-w-[56ch] text-[15px] leading-relaxed"
        style={{ color: "var(--text-secondary)" }}
      >
        Choose what you want to share. Anyone with the link can read those
        answers, exactly as you wrote them, and nothing else. You can stop a
        link any time, and every link stops working on {betaEndsLabel}, when the
        beta ends.
      </p>

      {questions.length === 0 ? (
        <p
          className="mb-8 rounded-2xl border px-5 py-4 text-[15px]"
          style={{
            borderColor: "var(--border-default)",
            background: "var(--surface-2)",
            color: "var(--text-secondary)",
          }}
        >
          You haven&rsquo;t answered any questions yet. Answer at least one,
          then come back to share.{" "}
          <a href="/create" style={{ color: "var(--antique-gold)" }}>
            Go to the questions
          </a>
        </p>
      ) : (
        <section
          className="mb-8 rounded-2xl border p-5"
          style={{ borderColor: "var(--border-default)", background: "var(--surface-2)" }}
        >
          <label className="mb-3 flex cursor-pointer items-center gap-3 text-[15px]" style={{ color: "var(--warm-champagne)" }}>
            <input type="checkbox" checked={allSelected} onChange={toggleAll} className="h-4 w-4 accent-[#B08D3E]" />
            Share all ({questions.length})
          </label>
          <div className="flex flex-col gap-2.5 border-t pt-3" style={{ borderColor: "var(--border-default)" }}>
            {questions.map((q) => (
              <label
                key={q.id}
                className="flex cursor-pointer items-start gap-3 text-[14px] leading-snug"
                style={{ color: "var(--text-primary)" }}
              >
                <input
                  type="checkbox"
                  checked={selected.includes(q.id)}
                  onChange={() => toggle(q.id)}
                  className="mt-[3px] h-4 w-4 accent-[#B08D3E]"
                />
                {q.prompt}
              </label>
            ))}
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-4">
            <Button
              onClick={() => run(() => createMyShareLink(allSelected ? "all" : selected))}
              disabled={pending || selected.length === 0}
            >
              {pending
                ? "Working…"
                : `Create link for ${selected.length} ${selected.length === 1 ? "answer" : "answers"}`}
            </Button>
            {selected.length === 0 && (
              <span className="text-[13px]" style={{ color: "var(--text-tertiary)" }}>
                Pick at least one.
              </span>
            )}
          </div>
        </section>
      )}

      {message && (
        <p role="alert" className="mb-4 text-sm" style={{ color: "var(--text-secondary)" }}>
          {message}
        </p>
      )}

      {links.length === 0 ? (
        <p className="py-10 text-center text-sm" style={{ color: "var(--text-tertiary)" }}>
          No links yet.
        </p>
      ) : (
        <div className="flex flex-col gap-2.5">
          {links.map((link) => {
            const status = statusOf(link);
            const active = status === "active";
            // Nothing to extend once the link already runs to the end of the beta.
            const atBetaEnd =
              link.expiresAt != null && Date.parse(link.expiresAt) >= betaEndMs;
            return (
              <div
                key={link.id}
                className="flex flex-wrap items-center gap-4 rounded-2xl border px-[18px] py-4"
                style={{
                  background: "var(--surface-2)",
                  borderColor: "var(--border-default)",
                  opacity: active ? 1 : 0.6,
                }}
              >
                <div className="min-w-[200px] flex-1">
                  <div className="text-[15px]" style={{ color: "var(--text-primary)" }}>
                    {displayName(link)}
                  </div>
                  <div className="mt-0.5 text-xs" style={{ color: "var(--text-tertiary)" }}>
                    {link.answerCount} {link.answerCount === 1 ? "answer" : "answers"} ·{" "}
                    {link.viewCount} {link.viewCount === 1 ? "view" : "views"} ·{" "}
                    {expiryLabel(link)}
                  </div>
                </div>
                {active && (
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => copy(link)}
                      className="rounded-pill px-3 py-1.5 text-xs transition-colors"
                      style={{ background: "var(--antique-gold)", color: "var(--text-on-gold)" }}
                    >
                      {copiedId === link.id ? "Copied" : "Copy link"}
                    </button>
                    {canShareNative && (
                      <button
                        type="button"
                        onClick={() => send(link)}
                        className="rounded-pill border px-3 py-1.5 text-xs transition-colors"
                        style={{ borderColor: "var(--border-default)", color: "var(--text-secondary)" }}
                      >
                        Send…
                      </button>
                    )}
                    <button
                      type="button"
                      aria-expanded={qr?.id === link.id}
                      onClick={() => toggleQr(link)}
                      className="rounded-pill border px-3 py-1.5 text-xs transition-colors"
                      style={{ borderColor: "var(--border-default)", color: "var(--text-secondary)" }}
                    >
                      {qr?.id === link.id ? "Hide QR" : "QR code"}
                    </button>
                    {!atBetaEnd && (
                      <button
                        type="button"
                        disabled={pending}
                        onClick={() => run(() => extendShareLink(link.token, 30))}
                        className="rounded-pill border px-3 py-1.5 text-xs transition-colors disabled:opacity-50"
                        style={{ borderColor: "var(--border-default)", color: "var(--text-secondary)" }}
                      >
                        Extend 30 days
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => revoke(link)}
                      className="rounded-pill border px-3 py-1.5 text-xs transition-colors disabled:opacity-50"
                      style={{ borderColor: "var(--border-default)", color: "#c98a8a" }}
                    >
                      Revoke
                    </button>
                  </div>
                )}
                {active && qr?.id === link.id && (
                  <div className="flex w-full flex-col items-center gap-2 border-t pt-4" style={{ borderColor: "var(--border-default)" }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={qr.src}
                      alt="QR code that opens this link"
                      width={260}
                      height={260}
                      className="rounded-lg"
                    />
                    <p className="text-xs" style={{ color: "var(--text-tertiary)" }}>
                      Point a phone camera at this to open the link.
                    </p>
                    <a
                      href={qr.src}
                      download="tenderside-qr.png"
                      className="text-xs"
                      style={{ color: "var(--antique-gold)" }}
                    >
                      Download image
                    </a>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
