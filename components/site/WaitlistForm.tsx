"use client";

import { useId, useState } from "react";
import { ArrowRight, Check } from "lucide-react";
import { Button } from "@/components/ui/Button";

type Status = "idle" | "submitting" | "success" | "error";

type WaitlistFormProps = {
  /** Unique enough for a11y when two forms appear on one page */
  id?: string;
  /** Compact layout for the bottom CTA band */
  compact?: boolean;
  className?: string;
};

/**
 * Waitlist signup: email required, first name optional.
 * Posts to /api/waitlist. Success replaces the form with a calm thank-you.
 */
export function WaitlistForm({
  id = "waitlist",
  compact = false,
  className = "",
}: WaitlistFormProps) {
  const reactId = useId();
  const formId = `${id}-${reactId}`;
  const emailId = `${formId}-email`;
  const nameId = `${formId}-name`;
  const errorId = `${formId}-error`;
  const successId = `${formId}-success`;

  const [email, setEmail] = useState("");
  const [firstName, setFirstName] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [errorMessage, setErrorMessage] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMessage("");

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setStatus("error");
      setErrorMessage("Please enter your email.");
      return;
    }

    setStatus("submitting");

    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: trimmedEmail,
          firstName: firstName.trim() || undefined,
          // Honeypot — left empty by real users; bots often fill every field.
          company: (e.currentTarget.elements.namedItem("company") as HTMLInputElement)
            ?.value,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
      };

      if (!res.ok || !data.ok) {
        setStatus("error");
        setErrorMessage(
          data.error === "invalid_email"
            ? "That email doesn’t look quite right."
            : "Something went wrong. Please try again in a moment.",
        );
        return;
      }

      setStatus("success");
    } catch {
      setStatus("error");
      setErrorMessage("Something went wrong. Please try again in a moment.");
    }
  }

  if (status === "success") {
    return (
      <div
        id={successId}
        role="status"
        aria-live="polite"
        className={`rounded-lg border px-4 py-4 text-left sm:rounded-xl sm:px-6 sm:py-6 ${className}`}
        style={{
          background: "transparent",
          borderColor: "var(--border-subtle)",
        }}
      >
        <div className="flex items-start gap-2.5 sm:gap-3">
          <span
            aria-hidden
            className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-pill sm:h-7 sm:w-7"
            style={{
              background: "var(--status-attention-bg)",
              color: "var(--brand-gold)",
            }}
          >
            <Check size={15} strokeWidth={2} />
          </span>
          <div className="min-w-0">
            <p
              className="text-[20px] leading-snug sm:text-[24px]"
              style={{
                fontFamily: "var(--font-display)",
                color: "var(--text-primary)",
              }}
            >
              You’re on the list.
            </p>
            <p className="nx-body mt-1.5 text-[13px] leading-relaxed sm:mt-2 sm:text-[15px]">
              Thank you for joining as a Founding Member. We’ll write when early
              access opens — and early members help shape the questions.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const fieldClass =
    "w-full rounded-md border bg-transparent px-4 text-[15px] transition-colors duration-fast " +
    "placeholder:text-[color:var(--text-tertiary)] " +
    "focus-visible:outline-none focus-visible:shadow-focus";

  const fieldStyle: React.CSSProperties = {
    height: "var(--control-h-lg)",
    borderColor: "var(--border-default)",
    background: "var(--surface-2)",
    color: "var(--text-primary)",
  };

  const labelClass = "mb-1.5 block text-[13px] font-medium";
  const labelStyle: React.CSSProperties = { color: "var(--text-secondary)" };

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
        tabIndex={-1}
      >
        <label htmlFor={`${formId}-company`}>Company</label>
        <input
          id={`${formId}-company`}
          name="company"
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
        <div className={compact ? "min-w-0 flex-[1.25]" : ""}>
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
            disabled={status === "submitting"}
            className={fieldClass}
            style={fieldStyle}
            placeholder="you@example.com"
          />
        </div>

        <div className={compact ? "min-w-0 flex-1" : ""}>
          <label htmlFor={nameId} className={labelClass} style={labelStyle}>
            First name <span className="font-normal opacity-70">(optional)</span>
          </label>
          <input
            id={nameId}
            name="firstName"
            type="text"
            autoComplete="given-name"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            disabled={status === "submitting"}
            className={fieldClass}
            style={fieldStyle}
            placeholder="Alex"
          />
        </div>

        <div className={compact ? "sm:shrink-0" : "pt-1"}>
          <Button
            type="submit"
            disabled={status === "submitting"}
            className="w-full sm:w-auto"
          >
            {status === "submitting" ? "Joining…" : "Join the early list"}
            {status !== "submitting" && (
              <ArrowRight size={18} strokeWidth={1.75} aria-hidden />
            )}
          </Button>
        </div>
      </div>

      <p
        className="mt-4 text-[13px] leading-relaxed sm:mt-3"
        style={{ color: "var(--text-tertiary)" }}
      >
        Early members help shape the questions. No spam. Ever.
      </p>

      <div
        id={errorId}
        role="alert"
        aria-live="assertive"
        className="mt-2 min-h-[1.25rem] text-[13px]"
        style={{ color: "var(--accent-terracotta)" }}
      >
        {status === "error" ? errorMessage : null}
      </div>
    </form>
  );
}
