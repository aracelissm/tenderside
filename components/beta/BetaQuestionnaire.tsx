"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AppHeader } from "@/components/mvp/AppHeader";
import { SignOutButton } from "@/components/mvp/SignOutButton";
import { Button } from "@/components/ui/Button";
import { saveBetaAnswer } from "@/app/actions/beta";
import {
  BETA_MAX_FREE_TEXT,
  BETA_QUESTIONS,
  type BetaAnswer,
} from "@/lib/questionnaire/beta";

const EMPTY: BetaAnswer = { picks: [], freeText: "", skipped: false };

/**
 * The beta questionnaire: one question at a time, quick picks as a starter,
 * always a free-text box, every question skippable. Each answer is saved to the
 * person's account as they go (so they can pause and come back).
 */
export function BetaQuestionnaire({
  initialAnswers,
}: {
  initialAnswers: Record<string, BetaAnswer>;
}) {
  const router = useRouter();
  const total = BETA_QUESTIONS.length;

  // Resume at the first question with no saved row.
  const firstOpen = BETA_QUESTIONS.findIndex((q) => !initialAnswers[q.id]);
  const [index, setIndex] = useState(firstOpen === -1 ? 0 : firstOpen);
  const [answers, setAnswers] = useState<Record<string, BetaAnswer>>(initialAnswers);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const question = BETA_QUESTIONS[index]!;
  const current = answers[question.id] ?? EMPTY;
  const hasAnswer = current.picks.length > 0 || current.freeText.trim() !== "";
  const isLast = index === total - 1;
  const progress = Math.round((index / total) * 100);

  function update(patch: Partial<BetaAnswer>) {
    setAnswers((a) => ({ ...a, [question.id]: { ...current, ...patch, skipped: false } }));
  }

  function togglePick(pick: string) {
    const picks = current.picks.includes(pick)
      ? current.picks.filter((p) => p !== pick)
      : [...current.picks, pick];
    update({ picks });
  }

  async function submit(skip: boolean) {
    if (saving) return;
    if (!skip && !hasAnswer) return;
    setSaving(true);
    setError(null);

    const toSave: BetaAnswer = skip
      ? { picks: [], freeText: "", skipped: true }
      : current;
    const result = await saveBetaAnswer(question.id, toSave);
    if (!result.success) {
      setError(result.error);
      setSaving(false);
      return;
    }
    setAnswers((a) => ({ ...a, [question.id]: toSave }));
    setSaving(false);

    if (isLast) {
      router.push("/create/generating");
      router.refresh();
    } else {
      setIndex((i) => i + 1);
    }
  }

  return (
    <div className="min-h-screen" style={{ background: "var(--bg-page)" }}>
      <AppHeader
        right={
          <>
            <span
              className="text-sm tabular-nums"
              style={{
                fontFamily: "var(--font-mono)",
                color: "var(--text-tertiary)",
                letterSpacing: "0.04em",
              }}
            >
              {index + 1} of {total}
            </span>
            <SignOutButton />
          </>
        }
      />

      <main className="mx-auto max-w-[720px] px-5 pb-24 pt-10 sm:px-8">
        <div
          className="mb-10 h-[3px] overflow-hidden rounded-full"
          style={{ background: "var(--surface-3)" }}
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={index}
          aria-label="Progress"
        >
          <div
            className="h-full transition-all duration-500"
            style={{
              width: `${progress}%`,
              background: "linear-gradient(90deg, #F1E4C6, #D4AF37)",
            }}
          />
        </div>

        <h1
          key={question.id}
          className="mb-4 animate-fade-up"
          style={{
            fontFamily: "var(--font-display)",
            fontSize: "clamp(26px, 3.5vw, 34px)",
            fontWeight: 400,
            lineHeight: 1.25,
            color: "var(--warm-champagne)",
          }}
        >
          {question.prompt}
        </h1>

        <p className="mb-8 text-[15px] italic" style={{ color: "var(--text-tertiary)" }}>
          For example: &ldquo;{question.example}&rdquo;
        </p>

        {question.quickPicks.length > 0 && (
          <>
            <p
              className="mb-3 text-[11px] uppercase tracking-[0.08em]"
              style={{ fontFamily: "var(--font-mono)", color: "var(--text-tertiary)" }}
            >
              Pick any to start
            </p>
            <div className="mb-8 flex flex-wrap gap-3">
              {question.quickPicks.map((pick) => {
                const selected = current.picks.includes(pick);
                return (
                  <button
                    key={pick}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => togglePick(pick)}
                    className="rounded-2xl px-4 py-3 text-left text-[15px] transition-all"
                    style={{
                      border: selected
                        ? "1px solid var(--border-strong)"
                        : "1px solid var(--border-default)",
                      background: selected
                        ? "linear-gradient(135deg, rgba(212,175,55,0.18), rgba(212,175,55,0.06))"
                        : "var(--surface-2)",
                      color: selected ? "var(--warm-champagne)" : "var(--text-primary)",
                      boxShadow: selected ? "0 0 24px rgba(212,175,55,0.12)" : "none",
                    }}
                  >
                    {pick}
                  </button>
                );
              })}
            </div>
          </>
        )}

        <label
          htmlFor="free-text"
          className="mb-3 block text-[15px]"
          style={{ color: "var(--text-secondary)" }}
        >
          {question.freeTextPrompt}
        </label>
        <textarea
          id="free-text"
          value={current.freeText}
          onChange={(e) => update({ freeText: e.target.value })}
          maxLength={BETA_MAX_FREE_TEXT}
          rows={5}
          placeholder="Write in your own words…"
          className="mb-8 w-full resize-y rounded-2xl px-5 py-4 text-[15px] outline-none transition-colors"
          style={{
            background: "var(--surface-2)",
            border: "1px solid var(--border-default)",
            color: "var(--text-primary)",
            fontFamily: "var(--font-body)",
            lineHeight: 1.55,
          }}
          onFocus={(e) => {
            e.currentTarget.style.borderColor = "var(--border-strong)";
          }}
          onBlur={(e) => {
            e.currentTarget.style.borderColor = "var(--border-default)";
          }}
        />

        {error && (
          <p role="alert" className="mb-4 text-sm" style={{ color: "var(--text-secondary)" }}>
            {error}
          </p>
        )}

        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setIndex((i) => Math.max(0, i - 1))}
            disabled={index === 0 || saving}
            className="text-sm transition-colors disabled:opacity-30"
            style={{ color: "var(--text-tertiary)" }}
          >
            ← Back
          </button>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => submit(true)}
              disabled={saving}
              className="text-sm transition-colors disabled:opacity-30"
              style={{ color: "var(--text-tertiary)" }}
            >
              Skip
            </button>
            <Button onClick={() => submit(false)} disabled={!hasAnswer || saving}>
              {saving ? "Saving…" : isLast ? "Create my manual →" : "Continue →"}
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
}
