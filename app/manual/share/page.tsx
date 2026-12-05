import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AppHeader } from "@/components/mvp/AppHeader";
import { SignOutButton } from "@/components/mvp/SignOutButton";
import { ShareLinks, type ShareLinkView } from "@/components/beta/ShareLinks";
import { loadBetaAnswers } from "@/app/actions/beta";
import { buildManualContent } from "@/lib/db/beta-manual";
import { listMyManuals } from "@/lib/db/manuals";
import { listMyShareTokens } from "@/lib/db/share-tokens";
import { BETA_QUESTIONS } from "@/lib/questionnaire/beta";
import { BETA_ENDS_AT, BETA_ENDS_LABEL } from "@/lib/beta-config";

export const metadata = {
  title: "Share my manual",
  robots: { index: false, follow: false },
};

export default async function ShareMyManualPage() {
  // Signing out re-renders this page once with no session; send them to log in
  // instead of asking the database for data they can't have.
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/manual/share");

  const [answers, rows, manuals] = await Promise.all([
    loadBetaAnswers(),
    listMyShareTokens(),
    listMyManuals(),
  ]);

  const content = buildManualContent(answers);
  const questions = BETA_QUESTIONS.filter((q) => content[q.id]).map((q) => ({
    id: q.id,
    prompt: q.prompt,
  }));

  // How many answers each link carries = how many are in its own copy.
  const answerCountByManual = new Map(
    manuals.map((m) => [m.id, Object.keys(m.content ?? {}).length])
  );

  // Never send created_by / manual_id to the browser; the screen doesn't need them.
  const links: ShareLinkView[] = rows.map((r) => ({
    id: r.id,
    token: r.token,
    viewCount: r.view_count ?? 0,
    expiresAt: r.expires_at,
    revokedAt: r.revoked_at,
    createdAt: r.created_at,
    answerCount: answerCountByManual.get(r.manual_id) ?? 0,
  }));

  return (
    <div className="min-h-screen" style={{ background: "var(--bg-page)" }}>
      <AppHeader right={<SignOutButton />} />
      <main className="mx-auto max-w-[760px] px-5 pb-24 pt-10 sm:px-8">
        <ShareLinks
          links={links}
          questions={questions}
          betaEndsLabel={BETA_ENDS_LABEL}
          betaEndsAtIso={BETA_ENDS_AT.toISOString()}
        />
      </main>
    </div>
  );
}
