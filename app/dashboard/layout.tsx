import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { AppHeader } from "@/components/mvp/AppHeader";
import { SignOutButton } from "@/components/mvp/SignOutButton";

/**
 * Authenticated product dashboard shell.
 * Middleware requires sign-in; layout double-checks the session.
 */
export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/dashboard/share-links");
  }

  return (
    <div className="min-h-screen" style={{ background: "#0B0B0D" }}>
      <AppHeader
        right={
          <>
            <nav className="hidden items-center gap-4 text-sm sm:flex">
              <Link
                href="/manual"
                className="transition-opacity hover:opacity-80"
                style={{ color: "#B8B2A6" }}
              >
                My Manual
              </Link>
              <Link
                href="/dashboard/share-links"
                className="transition-opacity hover:opacity-80"
                style={{ color: "#D4AF37" }}
              >
                Share links
              </Link>
            </nav>
            <SignOutButton />
          </>
        }
      />
      <main className="mx-auto max-w-5xl px-5 py-10 sm:px-8">{children}</main>
    </div>
  );
}
