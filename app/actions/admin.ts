"use server";

import { revalidatePath } from "next/cache";
import { assertAdmin } from "@/lib/auth/is-admin";
import { adminDeleteWaitlistEntry } from "@/lib/db/admin-waitlist";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Delete a waitlist entry.
 *
 * Security layers:
 * 1. assertAdmin() — must be profiles.role / JWT admin
 * 2. UUID validation
 * 3. RLS on waitlist DELETE (admin only)
 * 4. logAdminAction() audit row (inside adminDeleteWaitlistEntry)
 *
 * Never console-logs email or name.
 */
export async function deleteWaitlistEntry(id: string): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    await assertAdmin();

    if (typeof id !== "string" || !UUID_RE.test(id)) {
      return { success: false, error: "Invalid entry id" };
    }

    const result = await adminDeleteWaitlistEntry(id);

    if (!result.ok) {
      return { success: false, error: "Delete failed or entry not found" };
    }

    revalidatePath("/admin/waitlist");
    return { success: true };
  } catch {
    console.error("[admin] deleteWaitlistEntry unauthorized_or_failed");
    return { success: false, error: "Unauthorized" };
  }
}
