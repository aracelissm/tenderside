import { NextResponse } from "next/server";
import { isSafeTokenShape, recordShareView } from "@/lib/db/share";

type Params = { params: Promise<{ token: string }> };

/**
 * POST /api/share/[token]/view
 * Records a view for a valid share link.
 */
export async function POST(_request: Request, { params }: Params) {
  const { token } = await params;

  if (!isSafeTokenShape(token)) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const ok = await recordShareView(token);

  if (!ok) {
    return NextResponse.json(
      { ok: false, error: "invalid_or_expired" },
      { status: 404 }
    );
  }

  return NextResponse.json({ ok: true });
}
