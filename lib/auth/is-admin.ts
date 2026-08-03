import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  getCurrentProfile,
  isAdmin as isAdminFromProfileHelpers,
  requireAdmin,
} from "@/lib/auth/profile";
import type { Profile } from "@/lib/auth/types";

/**
 * Check whether the currently authenticated user has role = 'admin'.
 *
 * Uses Supabase Auth + the `profiles` table.
 * Returns `false` when not signed in, profile missing, or role is not admin.
 *
 * @example
 *   if (!(await isCurrentUserAdmin())) {
 *     redirect("/forbidden");
 *   }
 */
export async function isCurrentUserAdmin(): Promise<boolean> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return false;

    const { data, error } = await supabase
      .from("profiles")
      .select("role")
      .eq("user_id", user.id)
      .maybeSingle();

    if (error || !data) return false;

    return data.role === "admin";
  } catch {
    return false;
  }
}

/**
 * Alias for {@link isCurrentUserAdmin}.
 * Prefer `isCurrentUserAdmin` for new code.
 */
export async function isAdmin(): Promise<boolean> {
  return isCurrentUserAdmin();
}

/**
 * Profile helper path (JWT claim first, then profiles).
 * Kept for callers that already use lib/auth/profile.
 */
export async function isAdminFromProfile(): Promise<boolean> {
  return isAdminFromProfileHelpers();
}

/**
 * Gate for admin pages: must be signed in AND role = 'admin'.
 *
 * - Not signed in → `/login?next=…`
 * - Signed in but not admin → `/forbidden` (403)
 * - Admin → returns their profile
 */
export async function requireAdminAccess(
  options: { loginNext?: string } = {}
): Promise<Profile> {
  const next = options.loginNext ?? "/admin";
  const profile = await getCurrentProfile();

  if (!profile) {
    redirect(`/login?next=${encodeURIComponent(next)}`);
  }

  if (profile.role !== "admin") {
    redirect("/forbidden");
  }

  return profile;
}

/**
 * For Server Actions / mutations: throws if not admin (no redirect).
 */
export async function assertAdmin(): Promise<Profile> {
  return requireAdmin();
}

export { getCurrentProfile, requireAdmin };
