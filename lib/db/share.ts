import { createClient } from "@/lib/supabase/server";
import { isSafeTokenShape } from "@/lib/db/share-status";

export type SharedManual = {
  id: string;
  title: string;
  content: Record<string, string>;
  created_at: string;
  updated_at: string;
};

// Re-export pure helpers for server callers; client code should import
// from `@/lib/db/share-status` so next/headers never enters the bundle.
export {
  isSafeTokenShape,
  isShareExpired,
  isShareRevoked,
  isShareTokenActive,
} from "@/lib/db/share-status";

/**
 * Load a manual for a recipient via share token.
 *
 * Returns the manual only when the token is:
 * - well-formed
 * - not revoked (revoked_at IS NULL)
 * - not expired (expires_at IS NULL OR future)
 *
 * Hardened SECURITY DEFINER RPC — works for anon visitors.
 * Invalid / revoked / expired all return null (no enumeration).
 */
export async function getManualByShareToken(
  token: string
): Promise<SharedManual | null> {
  if (!isSafeTokenShape(token)) return null;

  const supabase = await createClient();

  const { data, error } = await supabase.rpc("get_manual_by_share_token", {
    p_token: token,
  });

  if (error) {
    // Event only — never log the token.
    console.error("[share] get_manual_by_share_token failed");
    return null;
  }

  const row = Array.isArray(data) ? data[0] : data;
  if (!row || typeof row !== "object") return null;

  const record = row as {
    id?: unknown;
    title?: unknown;
    content?: unknown;
    created_at?: unknown;
    updated_at?: unknown;
  };

  if (typeof record.id !== "string" || typeof record.title !== "string") {
    return null;
  }

  return {
    id: record.id,
    title: record.title,
    content: (record.content ?? {}) as Record<string, string>,
    created_at:
      typeof record.created_at === "string" ? record.created_at : "",
    updated_at:
      typeof record.updated_at === "string" ? record.updated_at : "",
  };
}

/**
 * Increment view_count and set last_viewed_at for an active share token.
 * No-ops (returns false) when the token is invalid, revoked, or expired.
 */
export async function trackShareView(token: string): Promise<boolean> {
  if (!isSafeTokenShape(token)) return false;

  const supabase = await createClient();

  const { data, error } = await supabase.rpc("record_share_view", {
    p_token: token,
  });

  if (error) {
    console.error("[share] trackShareView failed");
    return false;
  }

  return Boolean(data);
}

/** @deprecated Prefer trackShareView — same behavior. */
export async function recordShareView(token: string): Promise<boolean> {
  return trackShareView(token);
}
