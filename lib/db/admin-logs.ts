/**
 * Admin logs data access.
 * Canonical writer: `logAdminAction` in lib/admin/log-action.ts
 */

export {
  AdminActions,
  logAdminAction,
  type AdminAction,
  type LogAdminActionInput,
  type LogAdminActionResult,
} from "@/lib/admin/log-action";

import { createClient } from "@/lib/supabase/server";
import { assertAdmin } from "@/lib/auth/is-admin";
import { AdminActions } from "@/lib/admin/log-action";

export type AdminLogRow = {
  id: string;
  admin_id: string;
  action: string;
  target: string | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
};

/**
 * Last N admin log rows (newest first). Admin-only via RLS + assertAdmin.
 */
export async function listRecentAdminLogs(
  limit = 10
): Promise<{ rows: AdminLogRow[]; error: string | null }> {
  try {
    await assertAdmin();

    const safeLimit = Math.max(1, Math.min(Math.floor(limit) || 10, 50));
    const supabase = await createClient();

    const { data, error } = await supabase
      .from("admin_logs")
      .select("id, admin_id, action, target, metadata, created_at")
      .order("created_at", { ascending: false })
      .limit(safeLimit);

    if (error) {
      console.error("[admin_logs] list_failed code=%s", error.code ?? "unknown");
      return { rows: [], error: error.message };
    }

    return {
      rows: (data ?? []) as AdminLogRow[],
      error: null,
    };
  } catch {
    console.error("[admin_logs] list_unauthorized");
    return { rows: [], error: "unauthorized" };
  }
}

/** Human label for known action keys. */
export function formatAdminAction(action: string): string {
  switch (action) {
    case AdminActions.DELETE_WAITLIST_ENTRY:
      return "Removed waitlist entry";
    case AdminActions.VIEW_WAITLIST:
      return "Viewed waitlist";
    case AdminActions.REVOKE_SHARE_TOKEN:
      return "Revoked share link";
    default:
      return action.replace(/_/g, " ");
  }
}
