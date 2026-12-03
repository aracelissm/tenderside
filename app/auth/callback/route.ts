import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { ensureProfile } from "@/lib/auth/profile";

/**
 * Supabase redirects here after the user clicks the magic link.
 * Exchanges the ?code= for a session cookie, ensures a profile row exists,
 * then sends them onward.
 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/create";

  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error && data.user) {
      // Guarantee a profiles row (covers users created before the trigger)
      await ensureProfile(data.user.id, data.user.email ?? undefined);

      const safeNext =
        next.startsWith("/") && !next.startsWith("//") ? next : "/create";
      return NextResponse.redirect(`${origin}${safeNext}`);
    }
  }

  return NextResponse.redirect(`${origin}/login?error=auth`);
}
