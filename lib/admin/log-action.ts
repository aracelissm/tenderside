import { createClient } from "@/lib/supabase/server";
import { assertAdmin } from "@/lib/auth/is-admin";

/**
 * Canonical action keys for admin_logs.action.
 * Keep stable — UI and reports key off these strings.
 */
export const AdminActions = {
  DELETE_WAITLIST_ENTRY: "delete_waitlist_entry",
  VIEW_WAITLIST: "view_waitlist",
  REVOKE_SHARE_TOKEN: "revoke_share_token",
} as const;

export type AdminAction =
  | (typeof AdminActions)[keyof typeof AdminActions]
  | (string & {});

export type LogAdminActionInput = {
  /** Stable action key, e.g. "delete_waitlist_entry". */
  action: AdminAction;
  /** Email, id, or other target identifier (never put secrets here). */
  target?: string | null;
  /** Optional structured context. Avoid raw PII dumps. */
  metadata?: Record<string, unknown> | null;
};

export type LogAdminActionResult =
  | { ok: true; id: string }
  | { ok: false; error: string };

/**
 * Record an admin action into `admin_logs`.
 *
 * Security:
 * - Requires admin (`assertAdmin`)
 * - Inserts with `admin_id = auth.uid()` (RLS WITH CHECK)
 * - Never throws — logging must not break the primary action
 * - Never console-logs target/email content
 *
 * @example
 *   await logAdminAction({
 *     action: "delete_waitlist_entry",
 *     target: email,
 *     metadata: { waitlist_id: id },
 *   });
 */
export async function logAdminAction(
  input: LogAdminActionInput
): Promise<LogAdminActionResult> {
  try {
    await assertAdmin();

    const action =
      typeof input.action === "string" ? input.action.trim().slice(0, 120) : "";

    if (!action) {
      return { ok: false, error: "missing_action" };
    }

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { ok: false, error: "unauthenticated" };
    }

    const target =
      typeof input.target === "string" && input.target.trim()
        ? input.target.trim().slice(0, 320)
        : null;

    const { data, error } = await supabase
      .from("admin_logs")
      .insert({
        admin_id: user.id,
        action,
        target,
        metadata: input.metadata ?? null,
      })
      .select("id")
      .single();

    if (error) {
      console.error(
        "[admin_logs] insert_failed code=%s",
        error.code ?? "unknown"
      );
      return { ok: false, error: "insert_failed" };
    }

    if (!data?.id || typeof data.id !== "string") {
      return { ok: false, error: "insert_failed" };
    }

    return { ok: true, id: data.id };
  } catch {
    console.error("[admin_logs] logAdminAction_unauthorized_or_error");
    return { ok: false, error: "unauthorized" };
  }
}
