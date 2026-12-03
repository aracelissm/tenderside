import { NextResponse } from "next/server";
import { trackShareView } from "@/lib/db/share";
import { isSafeTokenShape } from "@/lib/db/share-status";
import { clientIpKey, rateLimit } from "@/lib/security/rate-limit";

type Params = { params: Promise<{ token: string }> };

/**
 * POST /api/share/[token]/view
 * Records a view for a valid share link (view_count + last_viewed_at).
 * Rate-limited per IP + token to reduce abuse.
 */
export async function POST(request: Request, { params }: Params) {
  const { token } = await params;

  if (!isSafeTokenShape(token)) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const ip = clientIpKey(request);
  // 30 views / minute per IP+token; 120 / minute per IP overall
  const perToken = rateLimit(`share-view:${ip}:${token}`, 30, 60_000);
  const perIp = rateLimit(`share-view-ip:${ip}`, 120, 60_000);

  if (!perToken.allowed || !perIp.allowed) {
    const retry = Math.max(perToken.retryAfterSec, perIp.retryAfterSec);
    return NextResponse.json(
      { ok: false, error: "rate_limited" },
      {
        status: 429,
        headers: { "Retry-After": String(retry) },
      }
    );
  }

  const ok = await trackShareView(token);

  if (!ok) {
    return NextResponse.json(
      { ok: false, error: "invalid_or_expired" },
      { status: 404 }
    );
  }

  return NextResponse.json({ ok: true });
}
