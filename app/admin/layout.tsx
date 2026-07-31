import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/auth/profile";
import { AppHeader } from "@/components/mvp/AppHeader";
import { SignOutButton } from "@/components/mvp/SignOutButton";
import Link from "next/link";

/**
 * All /admin/* routes require role = 'admin'.
 * Auth is already enforced by middleware; this checks the role.
 */
export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const profile = await getCurrentProfile();

  if (!profile) {
    redirect("/login?next=/admin");
  }

  if (profile.role !== "admin") {
    redirect("/create");
  }

  return (
    <div className="min-h-screen" style={{ background: "var(--bg-page)" }}>
      <AppHeader
        right={
          <>
            <nav className="hidden items-center gap-4 text-sm sm:flex">
              <Link
                href="/admin"
                style={{ color: "var(--text-secondary)" }}
                className="hover:opacity-80"
              >
                Overview
              </Link>
              <Link
                href="/admin/waitlist"
                style={{ color: "var(--text-secondary)" }}
                className="hover:opacity-80"
              >
                Waitlist
              </Link>
            </nav>
            <span
              className="rounded-pill px-2.5 py-1 text-[11px] uppercase tracking-wider"
              style={{
                fontFamily: "var(--font-mono)",
                background: "rgba(212,175,55,0.15)",
                color: "var(--antique-gold)",
              }}
            >
              Admin
            </span>
            <SignOutButton />
          </>
        }
      />
      <main className="mx-auto max-w-5xl px-5 py-10 sm:px-8">{children}</main>
    </div>
  );
}
