import { NextResponse } from "next/server";

/**
 * Waitlist signup endpoint.
 *
 * Wire a provider later without redesigning the form:
 *   - Loops:      POST https://app.loops.so/api/v1/contacts/create
 *   - Resend:     Audiences contacts API
 *   - Buttondown: POST https://api.buttondown.email/v1/subscribers
 *
 * Env (server-only — never NEXT_PUBLIC_*):
 *   WAITLIST_PROVIDER     "loops" | "resend" | "buttondown" | omit for demo mode
 *   WAITLIST_API_KEY      provider API key
 *   WAITLIST_LIST_ID      audience / list id when required by the provider
 *
 * Security: never log email or first name (CLAUDE.md §4.3). Log event type only.
 */

export const runtime = "nodejs";

type WaitlistBody = {
  email?: unknown;
  firstName?: unknown;
  /** Honeypot — must be empty. Bots that fill it get a fake success. */
  company?: unknown;
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isValidEmail(value: string): boolean {
  return value.length <= 254 && EMAIL_RE.test(value);
}

export async function POST(request: Request) {
  let body: WaitlistBody;

  try {
    body = (await request.json()) as WaitlistBody;
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }

  // Honeypot: pretend success so scrapers don't learn the trap.
  if (typeof body.company === "string" && body.company.trim() !== "") {
    return NextResponse.json({ ok: true });
  }

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const firstName =
    typeof body.firstName === "string" ? body.firstName.trim().slice(0, 80) : "";

  if (!email || !isValidEmail(email)) {
    return NextResponse.json({ ok: false, error: "invalid_email" }, { status: 400 });
  }

  const provider = process.env.WAITLIST_PROVIDER?.toLowerCase().trim();
  const apiKey = process.env.WAITLIST_API_KEY?.trim();

  // ── Demo / local mode ──────────────────────────────────────────────────
  // No provider configured: accept the signup so the form feels real during
  // testing. Log only a non-PII event type — never the email or name.
  if (!provider || !apiKey) {
    console.info("[waitlist] signup_accepted mode=demo");
    return NextResponse.json({ ok: true, mode: "demo" });
  }

  // ── Provider adapters (placeholders) ───────────────────────────────────
  // Uncomment / flesh out the branch you use. Keep failures user-safe:
  // return 502 with a generic error code; never surface provider messages.
  try {
    switch (provider) {
      case "loops": {
        // Example:
        // const res = await fetch("https://app.loops.so/api/v1/contacts/create", {
        //   method: "POST",
        //   headers: {
        //     Authorization: `Bearer ${apiKey}`,
        //     "Content-Type": "application/json",
        //   },
        //   body: JSON.stringify({
        //     email,
        //     firstName: firstName || undefined,
        //     source: "tenderside-waitlist",
        //   }),
        // });
        // if (!res.ok) throw new Error("loops_failed");
        console.info("[waitlist] signup_accepted mode=loops_placeholder");
        void firstName;
        void apiKey;
        break;
      }

      case "resend": {
        // Example (Resend Audiences):
        // const listId = process.env.WAITLIST_LIST_ID;
        // const res = await fetch(
        //   `https://api.resend.com/audiences/${listId}/contacts`,
        //   {
        //     method: "POST",
        //     headers: {
        //       Authorization: `Bearer ${apiKey}`,
        //       "Content-Type": "application/json",
        //     },
        //     body: JSON.stringify({
        //       email,
        //       first_name: firstName || undefined,
        //       unsubscribed: false,
        //     }),
        //   },
        // );
        // if (!res.ok) throw new Error("resend_failed");
        console.info("[waitlist] signup_accepted mode=resend_placeholder");
        void firstName;
        void apiKey;
        break;
      }

      case "buttondown": {
        // Example:
        // const res = await fetch("https://api.buttondown.email/v1/subscribers", {
        //   method: "POST",
        //   headers: {
        //     Authorization: `Token ${apiKey}`,
        //     "Content-Type": "application/json",
        //   },
        //   body: JSON.stringify({
        //     email_address: email,
        //     metadata: firstName ? { first_name: firstName } : undefined,
        //     tags: ["tenderside-waitlist"],
        //   }),
        // });
        // if (!res.ok) throw new Error("buttondown_failed");
        console.info("[waitlist] signup_accepted mode=buttondown_placeholder");
        void firstName;
        void apiKey;
        break;
      }

      default: {
        // Unknown provider name — still accept so the product doesn't block
        // founders mid-demo. Wire a known value when ready.
        console.info("[waitlist] signup_accepted mode=unknown_provider");
        break;
      }
    }

    return NextResponse.json({ ok: true });
  } catch {
    console.error("[waitlist] signup_failed");
    return NextResponse.json({ ok: false, error: "provider_error" }, { status: 502 });
  }
}
