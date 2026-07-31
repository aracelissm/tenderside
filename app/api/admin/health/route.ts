import { NextResponse } from "next/server";
import { withVerifiedAdmin } from "@/lib/auth/api-guard";

/**
 * GET /api/admin/health
 * Confirms the caller has a verified admin JWT (or admin profile fallback).
 */
export const GET = withVerifiedAdmin(async (_request, { userId, claims }) => {
  return NextResponse.json({
    ok: true,
    userId,
    user_role: claims.user_role ?? "admin",
  });
});
