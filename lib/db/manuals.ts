import { createClient } from "@/lib/supabase/server";

export type ManualRow = {
  id: string;
  user_id: string;
  title: string;
  content: Record<string, string>;
  answers: Record<string, unknown>;
  is_published: boolean;
  created_at: string;
  updated_at: string;
};

/**
 * List manuals for the signed-in user.
 * Uses SECURITY INVOKER RPC → RLS manuals_select_own applies.
 */
export async function listMyManuals(): Promise<ManualRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("list_my_manuals");

  if (error) {
    console.error("[manuals] list_my_manuals:", error.message);
    return [];
  }

  return (data ?? []) as ManualRow[];
}

export async function getMyManual(id: string): Promise<ManualRow | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_my_manual", { p_id: id });

  if (error) {
    console.error("[manuals] get_my_manual:", error.message);
    return null;
  }

  return (data as ManualRow) ?? null;
}

export async function upsertMyManual(input: {
  id?: string | null;
  title?: string;
  content?: Record<string, string>;
  answers?: Record<string, unknown>;
  is_published?: boolean;
}): Promise<ManualRow | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("upsert_my_manual", {
    p_id: input.id ?? null,
    p_title: input.title ?? "My Human Manual",
    p_content: input.content ?? {},
    p_answers: input.answers ?? {},
    p_is_published: input.is_published ?? false,
  });

  if (error) {
    console.error("[manuals] upsert_my_manual:", error.message);
    return null;
  }

  return (data as ManualRow) ?? null;
}

export async function updateMyManualSection(
  manualId: string,
  sectionKey: string,
  sectionBody: string
): Promise<ManualRow | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("update_my_manual_section", {
    p_manual_id: manualId,
    p_section_key: sectionKey,
    p_section_body: sectionBody,
  });

  if (error) {
    console.error("[manuals] update_my_manual_section:", error.message);
    return null;
  }

  return (data as ManualRow) ?? null;
}
