import { createClient } from "@/lib/supabase/server";

export type WaitlistRow = {
  id: string;
  email: string;
  name: string | null;
  created_at: string;
};

export const WAITLIST_PAGE_SIZE = 12;

export type WaitlistQueryResult = {
  rows: WaitlistRow[];
  /** Rows matching the current filter (for pagination). */
  filteredTotal: number;
  /** All waitlist rows (for the header badge). */
  absoluteTotal: number;
  error: string | null;
};

/**
 * Strip PostgREST filter metacharacters from user search input.
 */
function sanitizeSearch(raw: string): string {
  return raw
    .trim()
    .slice(0, 120)
    .replace(/[%_,.()"'\\]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Admin waitlist list via INVOKER RPC (JWT user_role must be admin + RLS).
 * Prefer `queryWaitlistPage` for the admin UI (pagination + search).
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

/**
 * Paginated, searchable waitlist for the admin UI.
 * RLS: SELECT only when JWT user_role = 'admin'.
 */
export async function queryWaitlistPage(opts: {
  page: number;
  pageSize?: number;
  query?: string;
}): Promise<WaitlistQueryResult> {
  const pageSize = opts.pageSize ?? WAITLIST_PAGE_SIZE;
  const requestedPage = Math.max(1, Math.floor(opts.page) || 1);
  const search = opts.query ? sanitizeSearch(opts.query) : "";

  const supabase = await createClient();

  // Absolute total (unfiltered) for the header badge.
  const absoluteRes = await supabase
    .from("waitlist")
    .select("id", { count: "exact", head: true });

  if (absoluteRes.error) {
    console.error("[admin] waitlist_count:", absoluteRes.error.message);
    return {
      rows: [],
      filteredTotal: 0,
      absoluteTotal: 0,
      error: absoluteRes.error.message,
    };
  }

  const absoluteTotal = absoluteRes.count ?? 0;

  // Count matching rows first so we can clamp page into range.
  let countQuery = supabase
    .from("waitlist")
    .select("id", { count: "exact", head: true });

  if (search) {
    countQuery = countQuery.or(
      `email.ilike.%${search}%,name.ilike.%${search}%`
    );
  }

  const countRes = await countQuery;
  if (countRes.error) {
    console.error("[admin] waitlist_filtered_count:", countRes.error.message);
    return {
      rows: [],
      filteredTotal: 0,
      absoluteTotal,
      error: countRes.error.message,
    };
  }

  const filteredTotal = countRes.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(filteredTotal / pageSize));
  const page = Math.min(requestedPage, totalPages);

  if (filteredTotal === 0) {
    return {
      rows: [],
      filteredTotal: 0,
      absoluteTotal,
      error: null,
    };
  }

  let listQuery = supabase
    .from("waitlist")
    .select("id, email, name, created_at")
    .order("created_at", { ascending: false });

  if (search) {
    // ilike on email OR name — sanitized to avoid filter injection.
    listQuery = listQuery.or(
      `email.ilike.%${search}%,name.ilike.%${search}%`
    );
  }

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  const { data, error } = await listQuery.range(from, to);

  if (error) {
    console.error("[admin] waitlist_page:", error.message);
    return {
      rows: [],
      filteredTotal,
      absoluteTotal,
      error: error.message,
    };
  }

  return {
    rows: (data ?? []) as WaitlistRow[],
    filteredTotal,
    absoluteTotal,
    error: null,
  };
}

/**
 * Delete a waitlist row (RLS: admin only) and write an audit log via logAdminAction.
 * Prefer this over the RPC so app-level metadata stays consistent.
 */
export async function adminDeleteWaitlistEntry(id: string): Promise<{
  ok: boolean;
  email?: string;
  name?: string | null;
}> {
  const supabase = await createClient();

  const { data: existing, error: fetchError } = await supabase
    .from("waitlist")
    .select("id, email, name")
    .eq("id", id)
    .maybeSingle();

  if (fetchError) {
    console.error("[admin] waitlist_fetch_for_delete:", fetchError.message);
    return { ok: false };
  }

  if (!existing) {
    return { ok: false };
  }

  const { error: deleteError } = await supabase
    .from("waitlist")
    .delete()
    .eq("id", id);

  if (deleteError) {
    console.error("[admin] waitlist_delete:", deleteError.message);
    return { ok: false };
  }

  const { logAdminAction, AdminActions } = await import(
    "@/lib/admin/log-action"
  );
  await logAdminAction({
    action: AdminActions.DELETE_WAITLIST_ENTRY,
    target: existing.email,
    metadata: {
      waitlist_id: existing.id,
      name: existing.name,
      source: "admin_delete_waitlist_entry",
    },
  });

  return {
    ok: true,
    email: existing.email,
    name: existing.name,
  };
}
