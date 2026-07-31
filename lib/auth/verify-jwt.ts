import { createRemoteJWKSet, jwtVerify, type JWTPayload } from "jose";
import { createClient } from "@/lib/supabase/server";
import type { UserRole } from "@/lib/auth/types";

export type VerifiedAccessToken = {
  sub: string;
  email?: string;
  role?: string; // Postgres role: authenticated | anon
  user_role?: UserRole;
  session_id?: string;
  exp?: number;
  iat?: number;
  aal?: string;
  raw: JWTPayload;
};

export type VerifyResult =
  | { ok: true; claims: VerifiedAccessToken; userId: string }
  | { ok: false; error: string; status: 401 | 403 };

function mapClaims(payload: JWTPayload): VerifiedAccessToken {
  const user_role =
    payload.user_role === "admin" || payload.user_role === "user"
      ? payload.user_role
      : undefined;

  return {
    sub: String(payload.sub ?? ""),
    email: typeof payload.email === "string" ? payload.email : undefined,
    role: typeof payload.role === "string" ? payload.role : undefined,
    user_role,
    session_id:
      typeof payload.session_id === "string" ? payload.session_id : undefined,
    exp: typeof payload.exp === "number" ? payload.exp : undefined,
    iat: typeof payload.iat === "number" ? payload.iat : undefined,
    aal: typeof payload.aal === "string" ? payload.aal : undefined,
    raw: payload,
  };
}

/**
 * Extract Bearer token from an Authorization header or cookie-backed session.
 */
export function extractBearerToken(request: Request): string | null {
  const header = request.headers.get("authorization");
  if (header?.toLowerCase().startsWith("bearer ")) {
    const token = header.slice(7).trim();
    return token.length > 0 ? token : null;
  }
  return null;
}

/**
 * Local cryptographic verification (HS256 with project JWT secret).
 * Use when you must validate a raw token without a round-trip.
 * Prefer verifyWithSupabase() for normal app requests.
 */
export async function verifyJwtLocally(
  accessToken: string
): Promise<VerifyResult> {
  const secret = process.env.SUPABASE_JWT_SECRET;
  if (!secret) {
    return {
      ok: false,
      error: "SUPABASE_JWT_SECRET is not configured",
      status: 401,
    };
  }

  try {
    const key = new TextEncoder().encode(secret);
    const { payload } = await jwtVerify(accessToken, key, {
      // Supabase audience is typically "authenticated"
      audience: "authenticated",
    });

    if (!payload.sub) {
      return { ok: false, error: "Token missing subject", status: 401 };
    }

    if (payload.role && payload.role !== "authenticated") {
      return { ok: false, error: "Invalid token role", status: 401 };
    }

    const claims = mapClaims(payload);
    return { ok: true, claims, userId: claims.sub };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Token verification failed";
    return { ok: false, error: message, status: 401 };
  }
}

/**
 * Verify via Supabase JWKS (asymmetric signing projects).
 * Set NEXT_PUBLIC_SUPABASE_URL; uses /.well-known/jwks.json
 */
export async function verifyJwtWithJwks(
  accessToken: string
): Promise<VerifyResult> {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!base) {
    return {
      ok: false,
      error: "NEXT_PUBLIC_SUPABASE_URL is not configured",
      status: 401,
    };
  }

  try {
    const JWKS = createRemoteJWKSet(
      new URL(`${base}/auth/v1/.well-known/jwks.json`)
    );
    const { payload } = await jwtVerify(accessToken, JWKS, {
      audience: "authenticated",
    });

    if (!payload.sub) {
      return { ok: false, error: "Token missing subject", status: 401 };
    }

    const claims = mapClaims(payload);
    return { ok: true, claims, userId: claims.sub };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "JWKS verification failed";
    return { ok: false, error: message, status: 401 };
  }
}

/**
 * Authoritative verification: ask Supabase Auth to validate the session.
 * Uses the cookie session from the server client (getUser hits Auth API).
 * This is the preferred path for Server Components, Actions, and Route Handlers.
 */
export async function verifySessionWithSupabase(): Promise<VerifyResult> {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return {
      ok: false,
      error: error?.message ?? "Not authenticated",
      status: 401,
    };
  }

  // Also read claims from the current access token (already validated by getUser)
  const {
    data: { session },
  } = await supabase.auth.getSession();

  let claims: VerifiedAccessToken = {
    sub: user.id,
    email: user.email,
    role: "authenticated",
    raw: { sub: user.id },
  };

  if (session?.access_token) {
    // Decode only after getUser succeeded — signature already trusted by Auth
    try {
      const parts = session.access_token.split(".");
      if (parts[1]) {
        const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
        const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
        const json =
          typeof atob === "function"
            ? atob(padded)
            : Buffer.from(padded, "base64").toString("utf8");
        const payload = JSON.parse(json) as JWTPayload;
        claims = mapClaims({ ...payload, sub: user.id });
      }
    } catch {
      // keep minimal claims from user object
    }
  }

  return { ok: true, claims, userId: user.id };
}

/**
 * Verify a raw Bearer token (API clients / mobile).
 * Order: local JWT secret → JWKS → reject.
 */
export async function verifyAccessToken(
  accessToken: string
): Promise<VerifyResult> {
  if (!accessToken || accessToken.length < 20) {
    return { ok: false, error: "Missing access token", status: 401 };
  }

  // Prefer HS256 secret when configured (classic Supabase projects)
  if (process.env.SUPABASE_JWT_SECRET) {
    const local = await verifyJwtLocally(accessToken);
    if (local.ok) return local;
  }

  // Fall back to JWKS for asymmetric projects
  const jwks = await verifyJwtWithJwks(accessToken);
  if (jwks.ok) return jwks;

  return {
    ok: false,
    error: "Unable to verify access token",
    status: 401,
  };
}

/**
 * Require a verified user for Route Handlers.
 * Supports cookie session OR Authorization: Bearer <token>.
 */
export async function requireVerifiedUser(
  request?: Request
): Promise<VerifyResult> {
  if (request) {
    const bearer = extractBearerToken(request);
    if (bearer) {
      return verifyAccessToken(bearer);
    }
  }

  return verifySessionWithSupabase();
}

/**
 * Require admin after verification.
 */
export async function requireVerifiedAdmin(
  request?: Request
): Promise<VerifyResult> {
  const result = await requireVerifiedUser(request);
  if (!result.ok) return result;

  if (result.claims.user_role !== "admin") {
    // Fallback: profile table (stale JWT without claim)
    const { isAdmin } = await import("@/lib/auth/profile");
    const admin = await isAdmin();
    if (!admin) {
      return { ok: false, error: "Admin role required", status: 403 };
    }
  }

  return result;
}
