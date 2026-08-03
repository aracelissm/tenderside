import { type NextRequest, NextResponse } from "next/server";
import { updateSession } from "@/lib/supabase/session";

/**
 * Network boundary (Next.js 16+ `proxy.ts`; formerly middleware.ts).
 *
 * Routes that require a signed-in user.
 * Public: /, /login, /share/*, marketing pages, auth callback.
 * Admin role is enforced in app/admin/layout.tsx (not only here).
 */
const PROTECTED_PREFIXES = ["/create", "/manual", "/admin", "/dashboard"];

export async function proxy(request: NextRequest) {
  // Skip if env is not configured yet (local UI work without Supabase)
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ) {
    return NextResponse.next();
  }

  const { supabaseResponse, user } = await updateSession(request);
  const path = request.nextUrl.pathname;

  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => path === prefix || path.startsWith(`${prefix}/`)
  );

  if (isProtected && !user) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", path);
    return NextResponse.redirect(url);
  }

  // Already signed in → skip login form
  if (path === "/login" && user) {
    const url = request.nextUrl.clone();
    const next = request.nextUrl.searchParams.get("next");
    url.pathname =
      next && next.startsWith("/") && !next.startsWith("//")
        ? next
        : "/create";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|brand/|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
