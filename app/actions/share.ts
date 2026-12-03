"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  createShareToken,
  DEFAULT_SHARE_EXPIRES_IN_DAYS,
  MAX_SHARE_EXPIRES_IN_DAYS,
  revokeShareToken,
  revokeShareTokenById,
  extendShareToken,
} from "@/lib/db/share-tokens";
import { isSafeTokenShape } from "@/lib/db/share-status";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export type CreateShareLinkInput = {
  manualId: string;
  /**
   * Days until the link expires. Default: 30.
   * Pass `null` for a non-expiring link.
   */
  expiresInDays?: number | null;
};

export type CreateShareLinkResult =
  | {
      success: true;
      id: string;
      token: string;
      url: string;
      expiresAt: string | null;
      expiresInDays: number | null;
    }
  | { success: false; error: string };

export type RevokeShareLinkResult =
  | { success: true }
  | { success: false; error: string };

function appOrigin(headerStore: Headers): string {
  const fromEnv =
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (fromEnv) return fromEnv.replace(/\/$/, "");

  const origin = headerStore.get("origin");
  if (origin) return origin.replace(/\/$/, "");

  return "https://tenderside.com";
}

/**
 * Create a private share link for a manual the caller owns.
 *
 * @param expiresInDays - default 30; `null` = never expires; max 365
 */
export async function createShareLink(
  input: CreateShareLinkInput
): Promise<CreateShareLinkResult> {
  try {
    const manualId =
      typeof input.manualId === "string" ? input.manualId.trim() : "";

    if (!manualId || !UUID_RE.test(manualId)) {
      return { success: false, error: "Invalid manual id." };
    }

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { success: false, error: "Please sign in to create a share link." };
    }

    let expiresInDays: number | null | undefined = input.expiresInDays;
    if (expiresInDays === undefined) {
      expiresInDays = DEFAULT_SHARE_EXPIRES_IN_DAYS;
    } else if (expiresInDays !== null) {
      if (!Number.isFinite(expiresInDays)) {
        return { success: false, error: "Invalid expiration." };
      }
      const days = Math.floor(expiresInDays);
      if (days < 1 || days > MAX_SHARE_EXPIRES_IN_DAYS) {
        return {
          success: false,
          error: `Expiration must be between 1 and ${MAX_SHARE_EXPIRES_IN_DAYS} days, or null for no expiry.`,
        };
      }
      expiresInDays = days;
    }

    const created = await createShareToken(manualId, { expiresInDays });

    if (!created) {
      return {
        success: false,
        error: "Could not create the link. You may not own this manual.",
      };
    }

    const headerStore = await headers();
    const origin = appOrigin(headerStore);
    const url = `${origin}/share/${created.token}/view`;

    revalidatePath("/manual/share");
    revalidatePath("/dashboard/share-links");

    return {
      success: true,
      id: created.id,
      token: created.token,
      url,
      expiresAt: created.expires_at,
      expiresInDays,
    };
  } catch {
    console.error("[share] createShareLink failed");
    return {
      success: false,
      error: "Something went wrong. Please try again.",
    };
  }
}

/**
 * Revoke a share link by share_tokens.id (tokenId).
 * Only the owner (created_by) can revoke — enforced in RPC + auth check.
 *
 * Sets revoked_at = now(). Recipients immediately get no manual.
 */
export async function revokeShareLink(
  tokenId: string
): Promise<RevokeShareLinkResult> {
  try {
    const id = typeof tokenId === "string" ? tokenId.trim() : "";

    if (!id || !UUID_RE.test(id)) {
      return { success: false, error: "Invalid link id." };
    }

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { success: false, error: "Please sign in." };
    }

    const ok = await revokeShareTokenById(id);

    if (!ok) {
      // Same message whether missing or not owner — no enumeration.
      return {
        success: false,
        error: "Could not revoke this link. It may already be revoked.",
      };
    }

    revalidatePath("/manual/share");
    revalidatePath("/manual");
    revalidatePath("/dashboard/share-links");
    return { success: true };
  } catch {
    console.error("[share] revokeShareLink failed");
    return { success: false, error: "Something went wrong." };
  }
}

/**
 * Revoke by the secret token string (alternative to tokenId).
 * Prefer revokeShareLink(tokenId) from the owner dashboard.
 */
export async function revokeShareLinkByToken(
  token: string
): Promise<RevokeShareLinkResult> {
  try {
    if (!isSafeTokenShape(token)) {
      return { success: false, error: "Invalid token." };
    }

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { success: false, error: "Please sign in." };
    }

    const ok = await revokeShareToken(token);
    if (!ok) {
      return {
        success: false,
        error: "Could not revoke this link. It may already be revoked.",
      };
    }

    revalidatePath("/manual/share");
    revalidatePath("/dashboard/share-links");
    return { success: true };
  } catch {
    console.error("[share] revokeShareLinkByToken failed");
    return { success: false, error: "Something went wrong." };
  }
}

export async function extendShareLink(
  token: string,
  days: number = DEFAULT_SHARE_EXPIRES_IN_DAYS
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { success: false, error: "Please sign in." };
    }

    if (!isSafeTokenShape(token)) {
      return { success: false, error: "Invalid token." };
    }

    const ok = await extendShareToken(token, days);
    if (!ok) {
      return {
        success: false,
        error: "Could not extend this link. It may be revoked.",
      };
    }

    revalidatePath("/manual/share");
    return { success: true };
  } catch {
    return { success: false, error: "Something went wrong." };
  }
}
