import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { CONSENT_VERSION } from "@/lib/consent";

/** True if the signed-in user has agreed to the current consent copy. */
export async function hasCurrentConsent(): Promise<boolean> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return false;

  // RLS limits this to the caller's own rows.
  const { data, error } = await supabase
    .from("consent_records")
    .select("id")
    .eq("version", CONSENT_VERSION)
    .limit(1)
    .maybeSingle();

  if (error) {
    console.error("[consent] hasCurrentConsent:", error.code);
    return false; // fail closed: send them through the gate
  }
  return Boolean(data);
}

/**
 * Gate for pages that start or hold the conversation. Signed-out users are
 * handled by proxy.ts; this catches signed-in users who haven't completed the
 * AI disclosure + recording consent + 18+ step yet (CLAUDE.md §5).
 */
export async function requireConsent(nextPath: string): Promise<void> {
  if (await hasCurrentConsent()) return;
  redirect(`/begin?next=${encodeURIComponent(nextPath)}`);
}
