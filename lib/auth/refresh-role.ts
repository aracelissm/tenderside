"use client";

import { createClient } from "@/lib/supabase/client";

/**
 * After promoting/demoting a user in profiles, call this so the JWT
 * picks up the new user_role claim without a full re-login.
 */
export async function refreshSessionForRoleClaim(): Promise<boolean> {
  const supabase = createClient();
  const { data, error } = await supabase.auth.refreshSession();
  if (error) {
    console.error("[auth] refreshSession:", error.message);
    return false;
  }
  return Boolean(data.session);
}
