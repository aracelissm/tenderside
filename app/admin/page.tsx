import Link from "next/link";
import { getCurrentProfile } from "@/lib/auth/profile";

export const metadata = {
  title: "Admin",
};

export default async function AdminHomePage() {
  const profile = await getCurrentProfile();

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
        Admin
      </h1>
      <p className="mb-10 text-sm" style={{ color: "var(--text-secondary)" }}>
        Signed in as {profile?.email ?? "—"} · role{" "}
        <strong style={{ color: "var(--text-primary)" }}>{profile?.role}</strong>
      </p>

      <div className="grid gap-4 sm:grid-cols-2">
        <Link
          href="/admin/waitlist"
          className="rounded-2xl border p-6 transition-colors"
          style={{
            background: "var(--surface-2)",
            borderColor: "var(--border-default)",
          }}
        >
          <h2
            className="mb-2"
            style={{
              fontFamily: "var(--font-display)",
              fontSize: 22,
              color: "var(--warm-champagne)",
            }}
          >
            Waitlist
          </h2>
          <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
            View and manage people who joined the waitlist.
          </p>
        </Link>

        <Link
          href="/admin/verify-claims"
          className="rounded-2xl border p-6 transition-colors"
          style={{
            background: "var(--surface-2)",
            borderColor: "var(--border-default)",
          }}
        >
          <h2
            className="mb-2"
            style={{
              fontFamily: "var(--font-display)",
              fontSize: 22,
              color: "var(--warm-champagne)",
            }}
          >
            Verify JWT claims
          </h2>
          <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
            Check that user_role in the token matches profiles.role.
          </p>
        </Link>
      </div>
    </div>
  );
}
