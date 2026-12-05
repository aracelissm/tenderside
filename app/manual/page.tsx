import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AppHeader } from "@/components/mvp/AppHeader";
import { SignOutButton } from "@/components/mvp/SignOutButton";
import { Button } from "@/components/ui/Button";
import { DeleteAnswers } from "@/components/beta/DeleteAnswers";
import { loadBetaAnswers } from "@/app/actions/beta";
import { buildManualContent } from "@/lib/db/beta-manual";
import { BETA_QUESTIONS } from "@/lib/questionnaire/beta";

export const metadata = {
  title: "My manual",
  robots: { index: false, follow: false },
};

/**
 * The person's manual. During beta it is their own answers, laid out exactly as
 * they gave them: nothing is rewritten or added, and skipped questions are left
 * out. (The AI-written manual comes later.)
 */
export default async function ManualPage() {
  // Signing out re-renders this page once with no session; send them to log in
  // instead of asking the database for data they can't have.
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/manual");

  const answers = await loadBetaAnswers();
  const content = buildManualContent(answers);
  const sections = BETA_QUESTIONS.filter((q) => content[q.id]);

  return (
    <div className="min-h-screen" style={{ background: "var(--bg-page)" }}>
      <AppHeader
        right={
          <>
            <SignOutButton />
            {sections.length > 0 && (
              <Button href="/manual/share" size="sm">
                Share my manual
              </Button>
            )}
          </>
        }
      />

      <main className="mx-auto max-w-[720px] px-5 pb-24 pt-10 sm:px-8">
        <p
          className="mb-2 text-[11px] uppercase tracking-[0.18em]"
          style={{ fontFamily: "var(--font-mono)", color: "var(--antique-gold)" }}
        >
          Your manual
        </p>
        <h1
          className="mb-10"
          style={{
            fontFamily: "var(--font-display)",
            fontSize: "clamp(30px, 4vw, 36px)",
            fontWeight: 400,
            color: "var(--warm-champagne)",
          }}
        >
          Understanding me
        </h1>

        {sections.length === 0 ? (
          <p className="text-[16px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
            There&rsquo;s nothing here yet. Answer a few questions and they&rsquo;ll
            appear here, in your own words.
          </p>
        ) : (
          <div className="flex flex-col gap-8">
            {sections.map((q) => (
              <section key={q.id}>
                <h2
                  className="mb-3"
                  style={{
                    fontFamily: "var(--font-display)",
                    fontSize: 22,
                    fontWeight: 500,
                    color: "var(--antique-gold)",
                  }}
                >
                  {q.prompt}
                </h2>
                <p
                  className="whitespace-pre-wrap text-[16px] leading-relaxed"
                  style={{ color: "var(--text-primary)", fontFamily: "var(--font-display)" }}
                >
                  {content[q.id]}
                </p>
              </section>
            ))}
          </div>
        )}

        <div className="mt-14 flex flex-wrap items-center gap-4">
          {sections.length > 0 && <Button href="/manual/share">Share my manual</Button>}
          <Button href="/create" variant="secondary">
            Change my answers
          </Button>
        </div>

        {sections.length > 0 && (
          <div className="mt-16 border-t pt-8" style={{ borderColor: "var(--border-default)" }}>
            <DeleteAnswers />
          </div>
        )}
      </main>
    </div>
  );
}
