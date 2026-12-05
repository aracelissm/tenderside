"use server";

import { createClient } from "@/lib/supabase/server";
import { CONSENT_VERSION } from "@/lib/consent";

export type ConsentResult = { success: true } | { success: false; error: string };

/**
 * Records the signed-in user's consent for the CURRENT copy version.
 *
 * The version is read on the server, never taken from the client, so a user
 * can't claim they agreed to copy they never saw. The timestamp is the
 * database clock (migration 019). Both checkboxes must have been ticked in
 * the UI; the RPC itself always records all three agreements, so this action
 * is only reachable from the page that gates on them.
 */
export async function acceptConsent(): Promise<ConsentResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Please sign in again to continue." };
  }

  const { error } = await supabase.rpc("record_my_consent", {
    p_version: CONSENT_VERSION,
  });

  if (error) {
    // Log the code only, never anything about the person.
    console.error("[consent] record_my_consent failed:", error.code);
    return { success: false, error: "We couldn't save that. Please try again." };
  }

  return { success: true };
}
