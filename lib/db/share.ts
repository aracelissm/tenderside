import { createClient } from "@/lib/supabase/server";

export type SharedManual = {
  id: string;
  title: string;
  content: Record<string, string>;
  created_at: string;
  updated_at: string;
};

/** Client-side pre-check before hitting RPC (same rules as _assert_safe_token). */
export function isSafeTokenShape(token: string): boolean {
  if (!token || token.length < 8 || token.length > 128) return false;
  if (token.trim() !== token) return false;
  return /^[A-Za-z0-9_-]+$/.test(token);
}

/**
 * Load a manual for a recipient via share token.
 * Hardened security-definer RPC — works for anon visitors.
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
    console.error("[share] get_manual_by_share_token:", error.message);
    return null;
  }

  const row = Array.isArray(data) ? data[0] : data;
  if (!row) return null;

  return {
    id: row.id,
    title: row.title,
    content: (row.content ?? {}) as Record<string, string>,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

/**
 * Increment view count for a valid share token.
 */
export async function recordShareView(token: string): Promise<boolean> {
  if (!isSafeTokenShape(token)) return false;

  const supabase = await createClient();

  const { data, error } = await supabase.rpc("record_share_view", {
    p_token: token,
  });

  if (error) {
    console.error("[share] record_share_view:", error.message);
    return false;
  }

  return Boolean(data);
}
