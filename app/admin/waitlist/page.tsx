import { requireAdmin } from "@/lib/auth/profile";
import { createClient } from "@/lib/supabase/server";
import { WaitlistAdminTable } from "@/components/admin/WaitlistAdminTable";

export const metadata = {
  title: "Waitlist · Admin",
};

export default async function AdminWaitlistPage() {
  await requireAdmin();

  const supabase = await createClient();
  const { data: entries, error } = await supabase
    .from("waitlist")
    .select("id, email, name, created_at")
    .order("created_at", { ascending: false })
    .limit(200);

  if (error) {
    console.error("[admin/waitlist]", error.message);
  }

  return (
    <div>
      <h1
        className="mb-2"
        style={{
          fontFamily: "var(--font-display)",
          fontSize: 32,
          color: "var(--antique-gold)",
        }}
      >
        Waitlist
      </h1>
      <p className="mb-8 text-sm" style={{ color: "var(--text-secondary)" }}>
        {entries?.length ?? 0} people · most recent first
      </p>

      <WaitlistAdminTable initialEntries={entries ?? []} />
    </div>
  );
}
