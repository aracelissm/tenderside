import { NextResponse } from "next/server";
import {
  requireVerifiedAdmin,
  requireVerifiedUser,
  type VerifyResult,
  type VerifiedAccessToken,
} from "@/lib/auth/verify-jwt";

export type AuthedContext = {
  userId: string;
  claims: VerifiedAccessToken;
};

/**
 * Wrap a Route Handler so it only runs for verified users.
 *
 * @example
 * export const GET = withVerifiedUser(async (req, { userId }) => {
 *   return NextResponse.json({ userId });
 * });
 */
export function withVerifiedUser(
  handler: (
    request: Request,
    ctx: AuthedContext
  ) => Promise<Response> | Response
) {
  return async (request: Request) => {
    const result = await requireVerifiedUser(request);
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status }
      );
    }
    return handler(request, {
      userId: result.userId,
      claims: result.claims,
    });
  };
}

/**
 * Same as withVerifiedUser but requires user_role = admin.
 */
export function withVerifiedAdmin(
  handler: (
    request: Request,
    ctx: AuthedContext
  ) => Promise<Response> | Response
) {
  return async (request: Request) => {
    const result = await requireVerifiedAdmin(request);
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status }
      );
    }
    return handler(request, {
      userId: result.userId,
      claims: result.claims,
    });
  };
}

export function unauthorizedResponse(result: Extract<VerifyResult, { ok: false }>) {
  return NextResponse.json({ error: result.error }, { status: result.status });
}
