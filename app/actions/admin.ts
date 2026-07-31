"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/profile";
import { adminDeleteWaitlistEntry } from "@/lib/db/admin-waitlist";

/**
 * Delete a waitlist entry via RLS-aware INVOKER RPC + audit log.
 */
export async function deleteWaitlistEntry(id: string): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    await requireAdmin();
    const ok = await adminDeleteWaitlistEntry(id);

    if (!ok) {
      return { success: false, error: "Delete failed or entry not found" };
    }

    revalidatePath("/admin/waitlist");
    return { success: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unauthorized";
    return { success: false, error: message };
  }
}
