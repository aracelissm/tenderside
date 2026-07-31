import { createClient } from "@/lib/supabase/server";

export type CreatedShareToken = {
  id: string;
  token: string;
  expires_at: string | null;
  created_at: string;
};

/**
 * Create a share token for a manual the current user owns.
 * Uses hardened RPC (ownership enforced server-side).
 */
export async function createShareToken(
  manualId: string,
  expiresAt?: Date | null
): Promise<CreatedShareToken | null> {
  const supabase = await createClient();

  const { data, error } = await supabase.rpc("create_share_token", {
    p_manual_id: manualId,
    p_expires_at: expiresAt ? expiresAt.toISOString() : null,
  });

  if (error) {
    console.error("[share] create_share_token:", error.message);
    return null;
  }

  const row = Array.isArray(data) ? data[0] : data;
  if (!row) return null;

  return {
    id: row.id,
    token: row.token,
    expires_at: row.expires_at,
    created_at: row.created_at,
  };
}

export async function revokeShareToken(token: string): Promise<boolean> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("revoke_share_token", {
    p_token: token,
  });
  if (error) {
    console.error("[share] revoke_share_token:", error.message);
    return false;
  }
  return Boolean(data);
}

export async function extendShareToken(
  token: string,
  days = 30
): Promise<boolean> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("extend_share_token", {
    p_token: token,
    p_days: days,
  });
  if (error) {
    console.error("[share] extend_share_token:", error.message);
    return false;
  }
  return Boolean(data);
}
