import { NextResponse } from "next/server";
import { joinWaitlist } from "@/app/actions/waitlist";
import { clientIpKey, rateLimit } from "@/lib/security/rate-limit";

/**
 * Waitlist signup endpoint (JSON).
 * Prefer the Server Action from the form; this route remains for
 * non-React clients and keeps the same success/error shape.
 *
 * Security: never log email or first name (CLAUDE.md §4.3).
 */

export const runtime = "nodejs";

type WaitlistBody = {
  email?: unknown;
  firstName?: unknown;
  /** Honeypot — must be empty. */
  company?: unknown;
};

export async function POST(request: Request) {
  const ip = clientIpKey(request);
  // 5 signups / 15 min per IP — spam / enumeration protection
  const limited = rateLimit(`waitlist:${ip}`, 5, 15 * 60_000);
  if (!limited.allowed) {
    return NextResponse.json(
      { ok: false, error: "rate_limited" },
      {
        status: 429,
        headers: { "Retry-After": String(limited.retryAfterSec) },
      }
    );
  }

  let body: WaitlistBody;

  try {
    body = (await request.json()) as WaitlistBody;
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }

  const result = await joinWaitlist({
    email: typeof body.email === "string" ? body.email : "",
    firstName: typeof body.firstName === "string" ? body.firstName : undefined,
    company: typeof body.company === "string" ? body.company : undefined,
  });

  if (!result.success) {
    const status =
      result.code === "invalid_email"
        ? 400
        : result.code === "not_configured"
          ? 503
          : 502;

    return NextResponse.json(
      { ok: false, error: result.code ?? "unknown" },
      { status }
    );
  }

  return NextResponse.json({
    ok: true,
    alreadyJoined: result.alreadyJoined ?? false,
  });
}
