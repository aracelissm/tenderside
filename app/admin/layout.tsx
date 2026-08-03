import Link from "next/link";
import { requireAdminAccess } from "@/lib/auth/is-admin";
import { AppHeader } from "@/components/mvp/AppHeader";
import { SignOutButton } from "@/components/mvp/SignOutButton";

/**
 * All /admin/* routes require profiles.role = 'admin'.
 * - Unauthenticated → /login
 * - Authenticated non-admin → /forbidden
 * Middleware already requires a session for /admin.
 */
export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireAdminAccess({ loginNext: "/admin" });

  return (
    <div className="min-h-screen" style={{ background: "#0B0B0D" }}>
      <AppHeader
        right={
          <>
            <nav className="hidden items-center gap-4 text-sm sm:flex">
              <Link
                href="/admin"
                style={{ color: "#B8B2A6" }}
                className="hover:opacity-80"
              >
                Overview
              </Link>
              <Link
                href="/admin/waitlist"
                style={{ color: "#B8B2A6" }}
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
                color: "#D4AF37",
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
