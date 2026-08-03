"use client";

import { useId, useState, useTransition } from "react";
import { ArrowRight, Check, Loader2 } from "lucide-react";
import { joinWaitlist } from "@/app/actions/waitlist";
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
 * Server Action → Supabase waitlist + branded confirmation email.
 * Dark / gold / champagne — calm and premium.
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
  const [isPending, startTransition] = useTransition();

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMessage("");

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setStatus("error");
      setErrorMessage("Please enter your email.");
      return;
    }

    const company = (
      e.currentTarget.elements.namedItem("company") as HTMLInputElement | null
    )?.value;

    setStatus("submitting");

    startTransition(async () => {
      try {
        const result = await joinWaitlist({
          email: trimmedEmail,
          firstName: firstName.trim() || undefined,
          company,
        });

        if (!result.success) {
          setStatus("error");
          setErrorMessage(
            result.error ||
              "Something went wrong. Please try again in a moment."
          );
          return;
        }

        setStatus("success");
      } catch {
        setStatus("error");
        setErrorMessage("Something went wrong. Please try again in a moment.");
      }
    });
  }

  const busy = status === "submitting" || isPending;

  if (status === "success") {
    return (
      <div
        id={successId}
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
              style={{
                fontFamily: "var(--font-display)",
                color: "#F1E4C6",
              }}
            >
              You’re on the list.
            </p>
            <p
              className="mt-2 text-[13px] leading-relaxed sm:text-[15px]"
              style={{ color: "#B8B2A6" }}
            >
              Thank you for joining as a Founding Member. Check your inbox for
              a quiet confirmation — we’ll write when early access opens.
            </p>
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
            disabled={busy}
            className={fieldClass}
            style={fieldStyle}
            placeholder="you@example.com"
          />
        </div>

        <div className={compact ? "min-w-0 flex-1" : ""}>
          <label htmlFor={nameId} className={labelClass} style={labelStyle}>
            First name{" "}
            <span className="font-normal opacity-70">(optional)</span>
          </label>
          <input
            id={nameId}
            name="firstName"
            type="text"
            autoComplete="given-name"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            disabled={busy}
            className={fieldClass}
            style={fieldStyle}
            placeholder="Alex"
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
                Joining…
              </>
            ) : (
              <>
                Join the early list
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
        Early members help shape the questions. No spam. Ever.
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
