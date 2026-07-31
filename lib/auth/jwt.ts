import { createClient } from "@/lib/supabase/server";
import type { UserRole } from "@/lib/auth/types";
import {
  verifySessionWithSupabase,
  type VerifiedAccessToken,
} from "@/lib/auth/verify-jwt";

export type JwtClaims = {
  user_role?: string;
  sub?: string;
  email?: string;
  role?: string;
  exp?: number;
  iat?: number;
  [key: string]: unknown;
};

/**
 * @deprecated For authorization prefer verifySessionWithSupabase() /
 * requireVerifiedUser() — those cryptographically validate the token.
 * This helper only reads claims from an already-established session.
 */
export async function getJwtClaims(): Promise<JwtClaims | null> {
  const result = await verifySessionWithSupabase();
  if (!result.ok) return null;
  return result.claims as JwtClaims;
}

export async function getJwtUserRole(): Promise<UserRole | null> {
  const result = await verifySessionWithSupabase();
  if (!result.ok) return null;
  return result.claims.user_role ?? null;
}

/**
 * Fast admin check: verified JWT claim first, then profiles table.
 */
export async function isAdminFromJwtOrProfile(): Promise<boolean> {
  const result = await verifySessionWithSupabase();
  if (result.ok && result.claims.user_role === "admin") return true;
  if (result.ok && result.claims.user_role === "user") return false;

  const { isAdmin } = await import("@/lib/auth/profile");
  return isAdmin();
}

export type ClaimPropagationReport = {
  signedIn: boolean;
  jwtPresent: boolean;
  verified: boolean;
  user_role_claim: string | null;
  profile_role: string | null;
  rolesMatch: boolean;
  claimPropagated: boolean;
  tokenExpiresAt: string | null;
  notes: string[];
};

/**
 * Diagnostic: verified session claims vs profiles.role
 */
export async function verifyClaimPropagation(): Promise<ClaimPropagationReport> {
  const notes: string[] = [];
  const result = await verifySessionWithSupabase();

  if (!result.ok) {
    return {
      signedIn: false,
      jwtPresent: false,
      verified: false,
      user_role_claim: null,
      profile_role: null,
      rolesMatch: false,
      claimPropagated: false,
      tokenExpiresAt: null,
      notes: [result.error, "Sign in with a magic link, then retry."],
    };
  }

  const claims = result.claims;
  const user_role_claim = claims.user_role ?? null;

  if (!user_role_claim) {
    notes.push(
      "Verified JWT has no user_role claim. Enable the Custom Access Token hook, then refresh the session."
    );
  } else {
    notes.push("JWT signature verified via Supabase Auth.");
  }

  const supabase = await createClient();
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("user_id", result.userId)
    .maybeSingle();

  const profile_role = profile?.role ?? null;
  if (!profile_role) {
    notes.push("No profiles row for this user — ensure the signup trigger ran.");
  }

  const claimPropagated =
    user_role_claim === "admin" || user_role_claim === "user";
  const rolesMatch =
    claimPropagated &&
    profile_role != null &&
    user_role_claim === profile_role;

  if (claimPropagated && profile_role && !rolesMatch) {
    notes.push(
      `Mismatch: JWT has "${user_role_claim}" but profiles.role is "${profile_role}". Refresh the session after role changes.`
    );
  }

  if (claimPropagated && rolesMatch) {
    notes.push("OK — verified user_role claim matches profiles.role.");
  }

  return {
    signedIn: true,
    jwtPresent: true,
    verified: true,
    user_role_claim,
    profile_role,
    rolesMatch,
    claimPropagated,
    tokenExpiresAt:
      claims.exp != null
        ? new Date(Number(claims.exp) * 1000).toISOString()
        : null,
    notes,
  };
}

export type { VerifiedAccessToken };
