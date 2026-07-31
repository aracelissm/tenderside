/**
 * Supabase Edge Function: resolve a share token to a manual (public)
 *
 * Deploy:
 *   supabase functions deploy get-shared-manual
 *
 * Call:
 *   GET /functions/v1/get-shared-manual?token=...
 *   or POST { "token": "..." }
 *
 * Uses anon client + SECURITY DEFINER RPC (get_manual_by_share_token).
 * Manuals table stays closed to direct public SELECT.
 */

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

function isSafeToken(token: unknown): token is string {
  return (
    typeof token === "string" &&
    token.length >= 8 &&
    token.length <= 128 &&
    /^[A-Za-z0-9_-]+$/.test(token)
  );
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: cors });
  }

  try {
    let token: unknown;

    if (req.method === "GET") {
      token = new URL(req.url).searchParams.get("token");
    } else if (req.method === "POST") {
      const body = await req.json();
      token = body.token;
    } else {
      return new Response(JSON.stringify({ error: "method" }), {
        status: 405,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    if (!isSafeToken(token)) {
      return new Response(JSON.stringify({ error: "invalid_token" }), {
        status: 400,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!
    );

    const { data, error } = await supabase.rpc("get_manual_by_share_token", {
      p_token: token,
    });

    if (error) {
      return new Response(JSON.stringify({ error: "lookup_failed" }), {
        status: 500,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    const row = Array.isArray(data) ? data[0] : data;
    if (!row) {
      return new Response(JSON.stringify({ error: "not_found" }), {
        status: 404,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    // Only return the public payload (RPC already strips owner fields)
    return new Response(
      JSON.stringify({
        id: row.id,
        title: row.title,
        content: row.content,
        created_at: row.created_at,
        updated_at: row.updated_at,
      }),
      {
        status: 200,
        headers: { ...cors, "Content-Type": "application/json" },
      }
    );
  } catch {
    return new Response(JSON.stringify({ error: "server" }), {
      status: 500,
      headers: { ...cors, "Content-Type": "application/json" },
    });
  }
});
