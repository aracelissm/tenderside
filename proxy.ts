import { type NextRequest, NextResponse } from "next/server";
import { updateSession } from "@/lib/supabase/session";

/**
 * Network boundary (Next.js 16+ `proxy.ts`; formerly middleware.ts).
 *
 * Routes that require a signed-in user.
 * Public: /, /login, /share/*, marketing pages, auth callback.
 * Admin role is enforced in app/admin/layout.tsx (not only here).
 */
const PROTECTED_PREFIXES = [
  "/create",
  "/manual",
  "/admin",
  "/dashboard",
  "/begin",
  "/conversation",
];

/**
 * Pages that stay in the repo but must not be reachable from a browser or a
 * direct link. To revisit after the beta: /manual/edit (inline manual editing),
 * /about and /pricing (marketing pages, undecided) and /conversation (the old
 * chat placeholder; the beta is a questionnaire). Requests are rewritten to a
 * path that doesn't exist, so visitors get the normal 404 page, signed in or
 * not.
 */
const BLOCKED_PREFIXES = ["/manual/edit", "/about", "/pricing", "/conversation"];

export async function proxy(request: NextRequest) {
  const requested = request.nextUrl.pathname;
  if (
    BLOCKED_PREFIXES.some(
      (prefix) => requested === prefix || requested.startsWith(`${prefix}/`)
    )
  ) {
    return NextResponse.rewrite(new URL("/not-available", request.url));
  }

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
