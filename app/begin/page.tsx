"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Lock, Pause, PenLine } from "lucide-react";
import { acceptConsent } from "@/app/actions/consent";

/**
 * The onboarding gate (CLAUDE.md §5).
 *
 * Beta is a plain questionnaire, not an AI chat, so there is no AI disclosure
 * here. When AI is used to write the manual, that disclosure comes back and the
 * consent copy (and CONSENT_VERSION) must be updated.
 *
 *   · Saving consent  — explicit checkbox, recorded server-side (migration 019)
 *   · 18+ age gate    — explicit checkbox
 */

const STEPS = ["welcome", "create", "promise"] as const;
type Step = (typeof STEPS)[number];

// useSearchParams needs a Suspense boundary during prerender.
export default function BeginPage() {
  return (
    <Suspense fallback={null}>
      <BeginFlow />
    </Suspense>
  );
}

function BeginFlow() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("welcome");
  const [recordingOk, setRecordingOk] = useState(false);
  const [ageOk, setAgeOk] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const searchParams = useSearchParams();

  const go = (next: Step) => setStep(next);

  async function begin() {
    if (!recordingOk || !ageOk || saving) return;
    setSaving(true);
    setError(null);
    const result = await acceptConsent();
    if (!result.success) {
      setError(result.error);
      setSaving(false);
      return;
    }
    // Same-site paths only: never an open redirect.
    const next = searchParams.get("next");
    const safeNext =
      next && next.startsWith("/") && !next.startsWith("//") ? next : "/create";
    router.push(safeNext);
    router.refresh();
  }

  return (
    <main className="relative min-h-screen overflow-hidden">
      {/* Ambient warmth — the arrival should lower the heart rate, not sell */}
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-0 h-[600px] w-[600px] -translate-x-1/2 animate-pulse-glow"
        style={{ background: "var(--gradient-gold-radial)", filter: "blur(30px)", opacity: 0.5 }}
      />

      <div className="container-nx relative flex min-h-screen flex-col items-center justify-center py-20">
        {/* key on step forces the fade-up animation to replay on each transition */}
        <div key={step} className="w-full max-w-[46ch] animate-fade-up text-center">
          {step === "welcome" && (
            <>
              <p className="nx-eyebrow mb-8">Where you can be fully you</p>
              <h1
                style={{ fontSize: "clamp(32px, 4vw, 48px)", lineHeight: 1.15, textWrap: "balance" }}
              >
                This is a space for you.
              </h1>
              <p className="nx-body mt-6 text-[18px] leading-relaxed">
                No judgments. No scores. Just honesty, at your own pace. You can
                pause any time, skip anything, and change your mind as often as
                you need.
              </p>
              <PrimaryButton className="mt-10" onClick={() => go("create")}>
                Begin
              </PrimaryButton>
            </>
          )}

          {step === "create" && (
            <>
              <p className="nx-eyebrow mb-6">What to expect</p>
              <h1 style={{ fontSize: "clamp(28px, 3.4vw, 40px)", lineHeight: 1.2, textWrap: "balance" }}>
                Nine questions about you.
              </h1>
              <div className="mt-8 flex flex-col gap-7 text-left">
                <HowStep
                  Icon={PenLine}
                  title="You answer."
                  body="One question at a time. Pick a quick answer to start, then say it in your own words. Short is fine. Skip anything you want."
                />
                <HowStep
                  Icon={Pause}
                  title="You can pause."
                  body="Your answers save as you go. Come back any time and pick up where you left off."
                />
                <HowStep
                  Icon={Lock}
                  title="It's yours."
                  body="Nobody sees your answers unless you decide to share them."
                />
              </div>
              <PrimaryButton className="mt-10" onClick={() => go("promise")}>
                One more thing&hellip;
              </PrimaryButton>
              <BackLink onClick={() => go("welcome")} />
            </>
          )}

          {step === "promise" && (
            <>
              <div
                className="mx-auto mb-6 flex h-12 w-12 items-center justify-center rounded-pill border"
                style={{ borderColor: "var(--border-strong)" }}
              >
                <Lock size={20} strokeWidth={1.5} color="var(--brand-gold)" />
              </div>
              <h1 style={{ fontSize: "clamp(28px, 3.4vw, 40px)", lineHeight: 1.2, textWrap: "balance" }}>
                A promise before we begin.
              </h1>
              <p className="nx-body mt-5 leading-relaxed">
                Everything you share here stays here. Protected, private, yours.
                It&rsquo;s never shown to anyone without your explicit permission.
                There are no right or wrong answers.
              </p>

              <p
                className="mt-5 rounded-md border px-4 py-3 text-left leading-relaxed"
                style={{
                  borderColor: "var(--border-subtle)",
                  background: "var(--surface-2)",
                  fontSize: "14px",
                  color: "var(--text-secondary)",
                }}
              >
                Your answers are saved to your account so you can pause and come
                back, and so your manual can be made from them. You decide if and
                when anyone else sees it.
              </p>

              {/* Explicit, affirmative consent: saving + 18+ */}
              <div className="mt-6 flex flex-col gap-4 text-left">
                <Check checked={recordingOk} onChange={setRecordingOk}>
                  I understand my answers are saved so my manual can be written
                  from them, and I consent to that.
                </Check>
                <Check checked={ageOk} onChange={setAgeOk}>
                  I&rsquo;m 18 or older.
                </Check>
              </div>

              <PrimaryButton
                className="mt-8"
                disabled={!recordingOk || !ageOk || saving}
                onClick={begin}
              >
                {saving ? "Saving…" : <>I&rsquo;m ready</>}
                <ArrowRight size={18} strokeWidth={1.75} />
              </PrimaryButton>
              {error && (
                <p
                  role="alert"
                  className="mt-4 text-sm"
                  style={{ color: "var(--text-secondary)" }}
                >
                  {error}
                </p>
              )}
              <BackLink onClick={() => go("create")} />
            </>
          )}
        </div>
      </div>
    </main>
  );
}

function PrimaryButton({
  children,
  onClick,
  disabled,
  className = "",
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-2 rounded-pill px-8 font-medium transition-all duration-base ease-standard enabled:hover:brightness-110 enabled:hover:shadow-glow disabled:cursor-not-allowed disabled:opacity-40 ${className}`}
      style={{
        height: "var(--control-h-lg)",
        background: "var(--gradient-gold)",
        color: "var(--text-on-gold)",
        boxShadow: "var(--glow-gold-sm)",
        fontFamily: "var(--font-body)",
      }}
    >
      {children}
    </button>
  );
}

function BackLink({ onClick }: { onClick: () => void }) {
  return (
    <div className="mt-5">
      <button
        onClick={onClick}
        className="nx-caption transition-colors duration-fast hover:text-gold-300"
      >
        &larr; Back
      </button>
    </div>
  );
}

function HowStep({
  Icon,
  title,
  body,
}: {
  Icon: typeof Lock;
  title: string;
  body: string;
}) {
  return (
    <div className="flex gap-4">
      <div
        className="mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-pill border"
        style={{ borderColor: "var(--border-strong)" }}
      >
        <Icon size={18} strokeWidth={1.5} color="var(--brand-gold)" />
      </div>
      <div>
        <h3 style={{ fontSize: "20px" }}>{title}</h3>
        <p className="nx-body mt-1 text-[15px] leading-relaxed">{body}</p>
      </div>
    </div>
  );
}

function Check({
  checked,
  onChange,
  children,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  children: React.ReactNode;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <span
        className="mt-[2px] flex h-5 w-5 shrink-0 items-center justify-center rounded-[5px] border transition-colors duration-fast"
        style={{
          borderColor: checked ? "var(--brand-gold)" : "var(--border-strong)",
          background: checked ? "var(--gradient-gold)" : "transparent",
        }}
      >
        {checked && (
          <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden>
            <path
              d="M2 6.5L4.5 9L10 3"
              fill="none"
              stroke="var(--text-on-gold)"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="sr-only"
      />
      <span className="nx-body text-[14px] leading-relaxed">{children}</span>
    </label>
  );
}
