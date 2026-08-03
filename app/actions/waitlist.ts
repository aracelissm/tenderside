"use server";

import { createClient } from "@/lib/supabase/server";
import { sendWaitlistConfirmation } from "@/lib/email/waitlist";

export type JoinWaitlistResult =
  | { success: true; alreadyJoined?: boolean }
  | { success: false; error: string; code?: WaitlistErrorCode };

export type WaitlistErrorCode =
  | "invalid_email"
  | "not_configured"
  | "save_failed"
  | "unknown";

export type JoinWaitlistInput = {
  email: string;
  firstName?: string;
  /** Honeypot — must be empty. Bots that fill it get a fake success. */
  company?: string;
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isValidEmail(value: string): boolean {
  return value.length > 0 && value.length <= 254 && EMAIL_RE.test(value);
}

/**
 * Public waitlist signup:
 * 1. Validate email
 * 2. Insert into `waitlist` (RLS: anon/authenticated INSERT)
 * 3. Send branded confirmation via Resend
 *
 * Never logs email or name. Duplicate emails return success (no enumeration).
 */
export async function joinWaitlist(
  input: JoinWaitlistInput
): Promise<JoinWaitlistResult> {
  // Honeypot: pretend success so scrapers don't learn the trap.
  if (typeof input.company === "string" && input.company.trim() !== "") {
    return { success: true };
  }

  const email =
    typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  const firstName =
    typeof input.firstName === "string"
      ? input.firstName.trim().slice(0, 80)
      : "";

  if (!email || !isValidEmail(email)) {
    return {
      success: false,
      error: "That email doesn’t look quite right.",
      code: "invalid_email",
    };
  }

  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ) {
    return {
      success: false,
      error: "Waitlist is not configured yet. Please try again soon.",
      code: "not_configured",
    };
  }

  try {
    const supabase = await createClient();

    const { error } = await supabase.from("waitlist").insert({
      email,
      name: firstName || null,
    });

    if (error) {
      // Unique violation → already on the list; treat as success (no enumeration).
      const isDuplicate =
        error.code === "23505" ||
        /duplicate|unique/i.test(error.message ?? "");

      if (isDuplicate) {
        console.info("[waitlist] signup_accepted already_joined");
        return { success: true, alreadyJoined: true };
      }

      console.error("[waitlist] insert_failed code=%s", error.code ?? "unknown");
      return {
        success: false,
        error: "Something went wrong. Please try again in a moment.",
        code: "save_failed",
      };
    }

    // Email is best-effort: the person is already saved.
    const mail = await sendWaitlistConfirmation(
      email,
      firstName || undefined
    );
    if (!mail.ok) {
      console.error("[waitlist] confirmation_email_failed");
    }

    console.info("[waitlist] signup_accepted");
    return { success: true };
  } catch {
    console.error("[waitlist] signup_error");
    return {
      success: false,
      error: "Something went wrong. Please try again in a moment.",
      code: "unknown",
    };
  }
}
