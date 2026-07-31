import { createClient } from "@/lib/supabase/server";

export type WaitlistRow = {
  id: string;
  email: string;
  name: string | null;
  created_at: string;
};

/**
 * Admin waitlist list via INVOKER RPC (JWT user_role must be admin + RLS).
 */
export async function adminListWaitlist(limit = 200): Promise<WaitlistRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_list_waitlist", {
    p_limit: limit,
  });

  if (error) {
    console.error("[admin] admin_list_waitlist:", error.message);
    return [];
  }

  return (data ?? []) as WaitlistRow[];
}

export async function adminDeleteWaitlistEntry(id: string): Promise<boolean> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_delete_waitlist_entry", {
    p_id: id,
  });

  if (error) {
    console.error("[admin] admin_delete_waitlist_entry:", error.message);
    return false;
  }

  return Boolean(data);
}
