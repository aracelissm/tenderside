import { createClient } from "@/lib/supabase/server";
import { clampToBetaEnd } from "@/lib/beta-config";
import {
  isSafeTokenShape,
  type ShareTokenRow,
} from "@/lib/db/share-status";

export type { ShareTokenRow };

export type CreatedShareToken = {
  id: string;
  token: string;
  expires_at: string | null;
  revoked_at: string | null;
  created_at: string;
};

/** Default link lifetime when the caller does not specify. */
export const DEFAULT_SHARE_EXPIRES_IN_DAYS = 30;

/** Hard cap for expiresInDays / extend. */
export const MAX_SHARE_EXPIRES_IN_DAYS = 365;

export type CreateShareTokenOptions = {
  /**
   * Days until expiry. Default 30.
   * Pass `null` for a non-expiring link.
   */
  expiresInDays?: number | null;
  /** Absolute expiry; wins over expiresInDays when both are set. */
  expiresAt?: Date | null;
};

/**
 * Resolve expiry timestamp for a new share token.
 * - expiresAt set → use it (or null if expiresAt is null)
 * - expiresInDays null → never expires
 * - expiresInDays number → now + days (clamped 1–365)
 * - omitted → default 30 days
 */
export function resolveShareExpiresAt(
  options: CreateShareTokenOptions = {}
): Date | null {
  if ("expiresAt" in options) {
    return options.expiresAt ?? null;
  }

  if (options.expiresInDays === null) {
    return null;
  }

  const raw =
    options.expiresInDays === undefined
      ? DEFAULT_SHARE_EXPIRES_IN_DAYS
      : options.expiresInDays;

  if (!Number.isFinite(raw)) {
    throw new Error("invalid_expires_in_days");
  }

  const days = Math.min(
    MAX_SHARE_EXPIRES_IN_DAYS,
    Math.max(1, Math.floor(raw))
  );

  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}

/** True when revoked_at is set. */
export function isShareRevoked(
  revokedAt: string | Date | null | undefined
): boolean {
  return revokedAt != null && revokedAt !== "";
}

/**
 * Create a share token for a manual the current user owns.
 * Uses hardened RPC (ownership enforced server-side).
 */
export async function createShareToken(
  manualId: string,
  options: CreateShareTokenOptions = {}
): Promise<CreatedShareToken | null> {
  const supabase = await createClient();

  let expiresAt: Date | null;
  try {
    // Beta: nothing outlives the end of the beta (the database enforces it too).
    expiresAt = clampToBetaEnd(resolveShareExpiresAt(options));
  } catch {
    return null;
  }

  const { data, error } = await supabase.rpc("create_share_token", {
    p_manual_id: manualId,
    p_expires_at: expiresAt ? expiresAt.toISOString() : null,
  });

  if (error) {
    console.error("[share] create_share_token failed");
    return null;
  }

  const row = Array.isArray(data) ? data[0] : data;
  if (!row || typeof row !== "object") return null;

  const record = row as {
    id?: unknown;
    token?: unknown;
    expires_at?: unknown;
    created_at?: unknown;
  };

  if (typeof record.id !== "string" || typeof record.token !== "string") {
    return null;
  }

  return {
    id: record.id,
    token: record.token,
    expires_at:
      typeof record.expires_at === "string" ? record.expires_at : null,
    revoked_at: null,
    created_at:
      typeof record.created_at === "string" ? record.created_at : "",
  };
}

/**
 * Revoke by share_tokens.id (tokenId). Owner-only via RPC.
 */
export async function revokeShareTokenById(tokenId: string): Promise<boolean> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("revoke_share_token_by_id", {
    p_id: tokenId,
  });
  if (error) {
    console.error("[share] revoke_share_token_by_id failed");
    return false;
  }
  return Boolean(data);
}

/**
 * Revoke by secret token string. Owner-only via RPC.
 */
export async function revokeShareToken(token: string): Promise<boolean> {
  if (!isSafeTokenShape(token)) return false;

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("revoke_share_token", {
    p_token: token,
  });
  if (error) {
    console.error("[share] revoke_share_token failed");
    return false;
  }
  return Boolean(data);
}

/**
 * List share tokens for the signed-in user (own rows only via RLS + RPC).
 */
export async function listMyShareTokens(
  manualId?: string | null
): Promise<ShareTokenRow[]> {
  const supabase = await createClient();

  const { data, error } = await supabase.rpc("list_my_share_tokens", {
    p_manual_id: manualId ?? null,
  });

  if (error) {
    console.error("[share] list_my_share_tokens failed");
    return [];
  }

  if (!Array.isArray(data)) return [];

  return data.map((row) => {
    const r = row as Record<string, unknown>;
    return {
      id: String(r.id ?? ""),
      token: String(r.token ?? ""),
      manual_id: String(r.manual_id ?? ""),
      created_by: String(r.created_by ?? ""),
      expires_at: typeof r.expires_at === "string" ? r.expires_at : null,
      revoked_at: typeof r.revoked_at === "string" ? r.revoked_at : null,
      view_count: typeof r.view_count === "number" ? r.view_count : 0,
      last_viewed_at:
        typeof r.last_viewed_at === "string" ? r.last_viewed_at : null,
      created_at: typeof r.created_at === "string" ? r.created_at : "",
    } satisfies ShareTokenRow;
  });
}

export type ShareLinkAnalyticsSummary = {
  totalLinks: number;
  activeLinks: number;
  totalViews: number;
  revokedLinks: number;
  expiredLinks: number;
};

/**
 * Compute summary cards from the owner's token list.
 */
export function summarizeShareLinks(
  rows: ShareTokenRow[]
): ShareLinkAnalyticsSummary {
  let activeLinks = 0;
  let totalViews = 0;
  let revokedLinks = 0;
  let expiredLinks = 0;

  const now = Date.now();

  for (const row of rows) {
    totalViews += row.view_count ?? 0;

    if (row.revoked_at) {
      revokedLinks += 1;
      continue;
    }

    const expired =
      row.expires_at != null && Date.parse(row.expires_at) <= now;
    if (expired) {
      expiredLinks += 1;
      continue;
    }

    activeLinks += 1;
  }

  return {
    totalLinks: rows.length,
    activeLinks,
    totalViews,
    revokedLinks,
    expiredLinks,
  };
}

/**
 * Extend expiry of an active (non-revoked) link. Does not un-revoke.
 */
export async function extendShareToken(
  token: string,
  days = DEFAULT_SHARE_EXPIRES_IN_DAYS
): Promise<boolean> {
  if (!isSafeTokenShape(token)) return false;

  const safeDays = Math.min(
    MAX_SHARE_EXPIRES_IN_DAYS,
    Math.max(1, Math.floor(days) || DEFAULT_SHARE_EXPIRES_IN_DAYS)
  );

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("extend_share_token", {
    p_token: token,
    p_days: safeDays,
  });
  if (error) {
    console.error("[share] extend_share_token failed");
    return false;
  }
  return Boolean(data);
}
