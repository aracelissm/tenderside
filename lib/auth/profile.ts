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
 * Idempotent upsert — creates a profile row if one does not exist.
 */
export async function ensureProfile(
  userId: string,
  email?: string
): Promise<Profile | null> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("profiles")
    .upsert(
      {
        user_id: userId,
        email: email ?? null,
        role: "user",
      },
      { onConflict: "user_id", ignoreDuplicates: false }
    )
    .select("*")
    .single();

  if (error) {
    console.error("[profile] ensureProfile:", error.message);
    return null;
  }

  return data as Profile;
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
