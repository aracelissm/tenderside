import { NextResponse } from "next/server";
import { withVerifiedUser } from "@/lib/auth/api-guard";

/**
 * GET /api/me
 * Returns the verified identity + JWT claims for the current session/Bearer token.
 * Useful for debugging claim propagation and client auth checks.
 */
export const GET = withVerifiedUser(async (_request, { userId, claims }) => {
  return NextResponse.json({
    userId,
    email: claims.email ?? null,
    user_role: claims.user_role ?? null,
    role: claims.role ?? null,
    session_id: claims.session_id ?? null,
    exp: claims.exp ?? null,
    expires_at: claims.exp
      ? new Date(claims.exp * 1000).toISOString()
      : null,
  });
});
