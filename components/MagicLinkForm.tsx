"use client";

import { useId, useState, useTransition } from "react";
import { ArrowRight, Check, Loader2 } from "lucide-react";
import { sendMagicLink } from "@/app/actions/auth";
import { Button } from "@/components/ui/Button";

type Status = "idle" | "sending" | "sent" | "error";

type MagicLinkFormProps = {
  /** Unique enough for a11y when two forms appear on one page */
  id?: string;
  /** Compact layout for the bottom CTA band */
  compact?: boolean;
  /** Where to land after the email link is clicked. Defaults to /create. */
  next?: string;
  /** Message to show on first render (e.g. an expired-link redirect). */
  initialError?: string;
  className?: string;
};

/**
 * Passwordless sign-in: email in, magic link out.
 *
 * One component for the homepage hero, the closing band and /login, so the
 * honeypot and error handling live in exactly one place. Styling mirrors
 * WaitlistForm (the form it replaced on the homepage) so it sits naturally
 * inside the existing hero.
 *
 * Honeypot: the hidden `website` input is invisible to people and screen
 * readers; bots fill it. A filled value gets a fake "sent" success from the
 * server action and no email goes out. It is named `website` rather than
 * `company`/`email`/`name` so browser autofill won't fill it for a real
 * person, which would make their sign-in silently do nothing.
 */
export function MagicLinkForm({
  id = "signin",
  compact = false,
  next,
  initialError,
  className = "",
}: MagicLinkFormProps) {
  const reactId = useId();
  const formId = `${id}-${reactId}`;
  const emailId = `${formId}-email`;
  const errorId = `${formId}-error`;

  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<Status>(initialError ? "error" : "idle");
  const [errorMessage, setErrorMessage] = useState(initialError ?? "");
  const [isPending, startTransition] = useTransition();

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMessage("");

    const trimmed = email.trim();
    if (!trimmed) {
      setStatus("error");
      setErrorMessage("Please enter your email.");
      return;
    }

    const honeypot = (
      e.currentTarget.elements.namedItem("website") as HTMLInputElement | null
    )?.value;

    setStatus("sending");

    startTransition(async () => {
      try {
        const result = await sendMagicLink(trimmed, next, honeypot);

        if (!result.success) {
          setStatus("error");
          setErrorMessage(
            result.error || "Something went wrong. Please try again."
          );
          return;
        }

        setStatus("sent");
      } catch {
        setStatus("error");
        setErrorMessage("Something went wrong. Please try again in a moment.");
      }
    });
  }

  const busy = status === "sending" || isPending;

  if (status === "sent") {
    return (
      <div
        role="status"
        aria-live="polite"
        className={`rounded-xl border px-5 py-5 text-left sm:px-6 sm:py-6 ${className}`}
        style={{
          background: "rgba(20, 20, 20, 0.65)",
          borderColor: "rgba(212, 175, 55, 0.28)",
          boxShadow: "0 0 40px rgba(212, 175, 55, 0.06)",
        }}
      >
        <div className="flex items-start gap-3">
          <span
            aria-hidden
            className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full"
            style={{
              background: "rgba(212, 175, 55, 0.14)",
              color: "#D4AF37",
            }}
          >
            <Check size={15} strokeWidth={2.25} />
          </span>
          <div className="min-w-0">
            <p
              className="text-[20px] leading-snug sm:text-[24px]"
              style={{ fontFamily: "var(--font-display)", color: "#F1E4C6" }}
            >
              Check your email.
            </p>
            <p
              className="mt-2 text-[13px] leading-relaxed sm:text-[15px]"
              style={{ color: "#B8B2A6" }}
            >
              We sent a sign-in link to{" "}
              <strong style={{ color: "#F1E4C6", fontWeight: 500 }}>
                {email.trim()}
              </strong>
              . It may take a minute to arrive.
            </p>
            <button
              type="button"
              onClick={() => {
                setStatus("idle");
                setErrorMessage("");
              }}
              className="mt-3 text-[13px] underline underline-offset-4 transition-opacity hover:opacity-80"
              style={{ color: "#B8B2A6" }}
            >
              Use a different email
            </button>
          </div>
        </div>
      </div>
    );
  }

  const fieldClass =
    "w-full rounded-md border bg-transparent px-4 text-[15px] transition-colors duration-200 " +
    "placeholder:opacity-50 " +
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(212,175,55,0.35)]";

  const fieldStyle: React.CSSProperties = {
    height: "var(--control-h-lg, 48px)",
    borderColor: "rgba(245, 239, 226, 0.12)",
    background: "#141414",
    color: "#F1E4C6",
  };

  const labelClass = "mb-1.5 block text-[13px] font-medium";
  const labelStyle: React.CSSProperties = { color: "#B8B2A6" };

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className={`relative ${className}`}
      aria-describedby={status === "error" ? errorId : undefined}
    >
      {/* Honeypot — hidden from assistive tech and sighted users */}
      <div
        aria-hidden
        className="absolute -left-[9999px] h-0 w-0 overflow-hidden"
      >
        <label htmlFor={`${formId}-website`}>Website</label>
        <input
          id={`${formId}-website`}
          name="website"
          type="text"
          autoComplete="off"
          tabIndex={-1}
          defaultValue=""
        />
      </div>

      <div
        className={
          compact
            ? "flex flex-col gap-4 sm:flex-row sm:items-end sm:gap-3"
            : "flex flex-col gap-5 sm:gap-4"
        }
      >
        <div className={compact ? "min-w-0 flex-1" : ""}>
          <label htmlFor={emailId} className={labelClass} style={labelStyle}>
            Email <span className="sr-only">(required)</span>
          </label>
          <input
            id={emailId}
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            required
            aria-required="true"
            aria-invalid={status === "error" && !email.trim() ? true : undefined}
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (status === "error") {
                setStatus("idle");
                setErrorMessage("");
              }
            }}
            disabled={busy}
            className={fieldClass}
            style={fieldStyle}
            placeholder="you@example.com"
          />
        </div>

        <div className={compact ? "sm:shrink-0" : "pt-1"}>
          <Button type="submit" disabled={busy} className="w-full sm:w-auto">
            {busy ? (
              <>
                <Loader2
                  size={18}
                  strokeWidth={1.75}
                  className="animate-spin"
                  aria-hidden
                />
                Sending…
              </>
            ) : (
              <>
                Send magic link
                <ArrowRight size={18} strokeWidth={1.75} aria-hidden />
              </>
            )}
          </Button>
        </div>
      </div>

      <p
        className="mt-4 text-[13px] leading-relaxed sm:mt-3"
        style={{ color: "#8C8577" }}
      >
        We&rsquo;ll email you a magic link. No password needed.
      </p>

      <div
        id={errorId}
        role="alert"
        aria-live="assertive"
        className="mt-2 min-h-[1.25rem] text-[13px]"
        style={{ color: "#C98A5C" }}
      >
        {status === "error" ? errorMessage : null}
      </div>
    </form>
  );
}
