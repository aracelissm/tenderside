/**
 * Pure share-token status helpers — safe for Client Components.
 * (No next/headers or Supabase server imports.)
 */

export type ShareTokenRow = {
  id: string;
  token: string;
  manual_id: string;
  created_by: string;
  expires_at: string | null;
  revoked_at: string | null;
  view_count: number;
  last_viewed_at: string | null;
  created_at: string;
};

/** Client-side pre-check (same rules as _assert_safe_token). */
export function isSafeTokenShape(token: string): boolean {
  if (!token || token.length < 8 || token.length > 128) return false;
  if (token.trim() !== token) return false;
  return /^[A-Za-z0-9_-]+$/.test(token);
}

/**
 * True when expires_at is in the past.
 * NULL / undefined expires_at = never expires.
 */
export function isShareExpired(
  expiresAt: string | Date | null | undefined
): boolean {
  if (expiresAt == null) return false;
  const ms =
    typeof expiresAt === "string"
      ? Date.parse(expiresAt)
      : expiresAt.getTime();
  if (Number.isNaN(ms)) return true;
  return ms <= Date.now();
}

/**
 * True when the link has been revoked (revoked_at set).
 */
export function isShareRevoked(
  revokedAt: string | Date | null | undefined
): boolean {
  if (revokedAt == null || revokedAt === "") return false;
  return true;
}

/**
 * Active = not revoked and not expired.
 */
export function isShareTokenActive(opts: {
  revokedAt?: string | Date | null;
  expiresAt?: string | Date | null;
}): boolean {
  return !isShareRevoked(opts.revokedAt) && !isShareExpired(opts.expiresAt);
}
