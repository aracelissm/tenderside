"use server";

import { createClient } from "@/lib/supabase/server";
import { headers } from "next/headers";

export type MagicLinkResult =
  | { success: true }
  | { success: false; error: string };

/**
 * Sends a passwordless magic link to the given email.
 * Supabase emails the link; the callback route completes the session.
 *
 * `honeypot` is a hidden form field real people never see or fill. If it has
 * a value, a bot did it: return the same "sent" success a real user gets (so
 * the bot learns nothing) but send no email. This is a stopgap, NOT rate
 * limiting — a bot that skips the field still gets through.
 */
export async function sendMagicLink(
  email: string,
  nextPath?: string,
  honeypot?: string
): Promise<MagicLinkResult> {
  if (typeof honeypot === "string" && honeypot.trim() !== "") {
    return { success: true };
  }

  const trimmed = email.trim().toLowerCase();

  if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    return { success: false, error: "Please enter a valid email address." };
  }

  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ) {
    return {
      success: false,
      error: "Auth is not configured. Add Supabase env vars first.",
    };
  }

  const headerStore = await headers();
  const origin =
    headerStore.get("origin") ??
    process.env.NEXT_PUBLIC_SITE_URL ??
    "http://localhost:3000";

  const next = nextPath && nextPath.startsWith("/") ? nextPath : "/create";
  const redirectTo = `${origin}/auth/callback?next=${encodeURIComponent(next)}`;

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email: trimmed,
    options: {
      emailRedirectTo: redirectTo,
      shouldCreateUser: true,
    },
  });

  if (error) {
    console.error("[auth] signInWithOtp error:", error.message);
    return {
      success: false,
      error: "Could not send the link. Please try again in a moment.",
    };
  }

  return { success: true };
}

/**
 * Signs the current user out and clears the session cookie.
 */
export async function signOut(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
}

/**
 * Returns the current user (or null). Safe to call from Server Components.
 */
export async function getCurrentUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
}
