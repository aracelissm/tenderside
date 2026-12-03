"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AppHeader } from "@/components/mvp/AppHeader";
import { SignOutButton } from "@/components/mvp/SignOutButton";
import { Button } from "@/components/ui/Button";
import { MVP_QUESTIONS } from "@/lib/mvp/questions";

type AnswerValue = string | string[];

export function CreateFlow() {
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, AnswerValue>>({});

  const question = MVP_QUESTIONS[Math.min(index, MVP_QUESTIONS.length - 1)]!;
  const questionId = question.id;
  const progress = Math.round(((index + 1) / MVP_QUESTIONS.length) * 100);
  const current = answers[questionId];

  const canContinue = useMemo(() => {
    if (!current) return false;
    if (Array.isArray(current)) return current.length > 0;
    return current.trim().length > 0;
  }, [current]);

  function toggleOption(opt: string) {
    const prev = (answers[questionId] as string[] | undefined) ?? [];
    const next = prev.includes(opt)
      ? prev.filter((o) => o !== opt)
      : [...prev, opt];
    setAnswers((a) => ({ ...a, [questionId]: next }));
  }

  function setText(value: string) {
    setAnswers((a) => ({ ...a, [questionId]: value }));
  }

  function handleContinue() {
    if (!canContinue) return;
    if (index < MVP_QUESTIONS.length - 1) {
      setIndex((i) => i + 1);
      return;
    }
    // Persist answers for the generating step (demo: sessionStorage)
    try {
      sessionStorage.setItem("tenderside_mvp_answers", JSON.stringify(answers));
    } catch {
      /* ignore */
    }
    router.push("/create/generating");
  }

  function handleBack() {
    if (index > 0) setIndex((i) => i - 1);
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
              {index + 1} of {MVP_QUESTIONS.length}
            </span>
            <SignOutButton />
          </>
        }
      />

      <main className="mx-auto max-w-[720px] px-5 pb-24 pt-10 sm:px-8">
        <div
          className="mb-2 h-[3px] overflow-hidden rounded-full"
          style={{ background: "var(--surface-3)" }}
        >
          <div
            className="h-full transition-all duration-500"
            style={{
              width: `${progress}%`,
              background: "linear-gradient(90deg, #F1E4C6, #D4AF37)",
            }}
          />
        </div>
        <div
          className="mb-10 text-right text-[11px] uppercase tracking-[0.08em]"
          style={{
            fontFamily: "var(--font-mono)",
            color: "var(--text-tertiary)",
          }}
        >
          {progress}%
        </div>

        <h1
          className="mb-8"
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

        {question.helper ? (
          <p
            className="mb-6 text-[15px]"
            style={{ color: "var(--text-secondary)" }}
          >
            {question.helper}
          </p>
        ) : null}

        {question.input === "multiselect" && question.options ? (
          <div className="mb-10 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {question.options.map((opt) => {
              const selected =
                Array.isArray(current) && current.includes(opt);
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => toggleOption(opt)}
                  className="rounded-2xl px-[18px] py-5 text-left text-[15px] transition-all"
                  style={{
                    border: selected
                      ? "1px solid var(--border-strong)"
                      : "1px solid var(--border-default)",
                    background: selected
                      ? "linear-gradient(135deg, rgba(212,175,55,0.18), rgba(212,175,55,0.06))"
                      : "var(--surface-2)",
                    color: selected
                      ? "var(--warm-champagne)"
                      : "var(--text-primary)",
                    boxShadow: selected
                      ? "0 0 24px rgba(212,175,55,0.12)"
                      : "none",
                  }}
                >
                  {opt}
                </button>
              );
            })}
          </div>
        ) : (
          <textarea
            value={typeof current === "string" ? current : ""}
            onChange={(e) => setText(e.target.value)}
            rows={question.input === "letter" ? 6 : 4}
            placeholder="Write in your own words…"
            className="mb-10 w-full resize-y rounded-2xl px-5 py-4 text-[15px] outline-none transition-colors"
            style={{
              background: "var(--surface-2)",
              border: "1px solid var(--border-default)",
              color: "var(--text-primary)",
              fontFamily:
                question.input === "letter"
                  ? "var(--font-display)"
                  : "var(--font-body)",
              lineHeight: 1.55,
            }}
            onFocus={(e) => {
              e.currentTarget.style.borderColor = "var(--border-strong)";
            }}
            onBlur={(e) => {
              e.currentTarget.style.borderColor = "var(--border-default)";
            }}
          />
        )}

        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={handleBack}
            disabled={index === 0}
            className="text-sm transition-colors disabled:opacity-30"
            style={{ color: "var(--text-tertiary)" }}
          >
            ← Back
          </button>
          <Button onClick={handleContinue} disabled={!canContinue}>
            {index === MVP_QUESTIONS.length - 1
              ? "Create My Manual →"
              : "Continue →"}
          </Button>
        </div>
      </main>
    </div>
  );
}
