"use client";

import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { AppHeader } from "@/components/mvp/AppHeader";
import { Button } from "@/components/ui/Button";
import { sendMagicLink } from "@/app/actions/auth";

function LoginForm() {
  const searchParams = useSearchParams();
  const next = searchParams.get("next") ?? "/create";
  const authError = searchParams.get("error") === "auth";

  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">(
    authError ? "error" : "idle"
  );
  const [errorMsg, setErrorMsg] = useState(
    authError ? "That link expired or was invalid. Request a new one." : ""
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;

    setStatus("sending");
    setErrorMsg("");

    const result = await sendMagicLink(email, next);

    if (result.success) {
      setStatus("sent");
    } else {
      setStatus("error");
      setErrorMsg(result.error);
    }
  }

  return (
    <div className="relative w-full max-w-[420px] text-center">
      <Image
        src="/brand/tenderside-mark.webp"
        alt=""
        width={320}
        height={299}
        className="mx-auto mb-5 h-[72px] w-auto"
        priority
      />

      <h1
        className="mb-3"
        style={{
          fontFamily: "var(--font-display)",
          fontSize: "clamp(28px, 4vw, 36px)",
          fontWeight: 400,
          color: "var(--warm-champagne)",
          lineHeight: 1.15,
        }}
      >
        Sign in to continue
      </h1>

      <p
        className="mb-8 text-[15px]"
        style={{ color: "var(--text-secondary)" }}
      >
        We&rsquo;ll email you a magic link. No password needed.
      </p>

      {status === "sent" ? (
        <div
          className="rounded-2xl border px-6 py-8"
          style={{
            background: "var(--surface-2)",
            borderColor: "var(--border-subtle)",
          }}
        >
          <p
            className="mb-2"
            style={{
              fontFamily: "var(--font-display)",
              fontSize: 22,
              color: "var(--warm-champagne)",
            }}
          >
            Check your email
          </p>
          <p style={{ color: "var(--text-secondary)", fontSize: 14 }}>
            We sent a sign-in link to{" "}
            <strong style={{ color: "var(--text-primary)" }}>{email}</strong>.
            It may take a minute to arrive.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@email.com"
            className="w-full rounded-pill px-[18px] text-[15px] outline-none transition-colors"
            style={{
              height: 48,
              background: "var(--surface-2)",
              border: "1px solid var(--border-default)",
              color: "var(--text-primary)",
            }}
            onFocus={(e) => {
              e.currentTarget.style.borderColor = "var(--border-strong)";
            }}
            onBlur={(e) => {
              e.currentTarget.style.borderColor = "var(--border-default)";
            }}
          />

          {status === "error" && errorMsg ? (
            <p className="text-left text-sm" style={{ color: "#c98a8a" }}>
              {errorMsg}
            </p>
          ) : null}

          <Button
            type="submit"
            disabled={status === "sending" || !email.trim()}
            className="w-full"
          >
            {status === "sending" ? "Sending…" : "Send Magic Link →"}
          </Button>
        </form>
      )}
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen" style={{ background: "var(--bg-page)" }}>
      <AppHeader
        right={
          <span className="text-sm" style={{ color: "var(--text-tertiary)" }}>
            Sign In
          </span>
        }
      />

      <main className="relative flex min-h-[calc(100vh-72px)] items-center justify-center px-5 py-16">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 60% 50% at 50% 30%, rgba(212,175,55,0.12) 0%, transparent 70%)",
          }}
        />

        <Suspense
          fallback={
            <p style={{ color: "var(--text-tertiary)" }}>Loading…</p>
          }
        >
          <LoginForm />
        </Suspense>
      </main>
    </div>
  );
}
