import { createClient } from "@/lib/supabase/server";
import type { Profile, UserRole } from "@/lib/auth/types";
import { getJwtUserRole } from "@/lib/auth/jwt";

/**
 * Fetch the profile for the currently authenticated user.
 * Returns null if not signed in or profile missing.
 */
export async function getCurrentProfile(): Promise<Profile | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) {
    console.error("[profile] getCurrentProfile:", error.message);
    return null;
  }

  // Backfill if trigger missed this user (e.g. pre-existing accounts)
  if (!data) {
    return ensureProfile(user.id, user.email ?? undefined);
  }

  return data as Profile;
}

/**
 * Returns the user's profile, creating it only if it does not exist.
 *
 * This function NEVER writes `role`. An earlier version upserted
 * `role: "user"` on every login, which would demote an admin the moment
 * the RLS policy stopped blocking it. Now:
 *   - existing row  -> returned as-is (email synced only if it changed)
 *   - no row        -> inserted without a role, so the column DEFAULT
 *                      ('user') applies and `profiles_insert_own` passes
 */
export async function ensureProfile(
  userId: string,
  email?: string
): Promise<Profile | null> {
  const supabase = await createClient();

  const { data: existing, error: readError } = await supabase
    .from("profiles")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();

  if (readError) {
    console.error("[profile] ensureProfile read:", readError.message);
    return null;
  }

  if (existing) {
    if (email && existing.email !== email) {
      const { data: updated, error: updateError } = await supabase
        .from("profiles")
        .update({ email })
        .eq("user_id", userId)
        .select("*")
        .single();

      if (updateError) {
        // Email sync is best-effort (the auth.users trigger also does it);
        // never fail a sign-in over it.
        console.error("[profile] ensureProfile email sync:", updateError.message);
        return existing as Profile;
      }
      return updated as Profile;
    }
    return existing as Profile;
  }

  const { data: created, error: insertError } = await supabase
    .from("profiles")
    .insert({ user_id: userId, email: email ?? null })
    .select("*")
    .single();

  if (insertError) {
    // 23505 = unique_violation: the handle_new_user trigger (or a parallel
    // request) created the row between our read and insert. Not an error —
    // read it back.
    if (insertError.code === "23505") {
      const { data: raced, error: rereadError } = await supabase
        .from("profiles")
        .select("*")
        .eq("user_id", userId)
        .maybeSingle();

      if (rereadError || !raced) {
        console.error(
          "[profile] ensureProfile re-read after 23505:",
          rereadError?.message ?? "row not found"
        );
        return null;
      }
      return raced as Profile;
    }

    console.error("[profile] ensureProfile insert:", insertError.message);
    return null;
  }

  return created as Profile;
}

/**
 * True if the current user has role = 'admin'.
 * Prefer JWT claim (fast); fall back to profiles for older sessions.
 */
export async function isAdmin(): Promise<boolean> {
  const fromJwt = await getJwtUserRole();
  if (fromJwt === "admin") return true;
  if (fromJwt === "user") return false;

  const profile = await getCurrentProfile();
  return profile?.role === "admin";
}

/**
 * Throws if the current user is not an admin.
 * JWT first; profiles as authoritative fallback for mutations.
 */
export async function requireAdmin(): Promise<Profile> {
  const fromJwt = await getJwtUserRole();
  const profile = await getCurrentProfile();

  const isAdminUser =
    fromJwt === "admin" || profile?.role === "admin";

  if (!profile || !isAdminUser) {
    throw new Error("Unauthorized: admin role required");
  }

  return profile;
}

export function hasRole(profile: Profile | null, role: UserRole): boolean {
  return profile?.role === role;
}
