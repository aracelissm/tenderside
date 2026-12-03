/**
 * Supabase Edge Function: public share view counter
 *
 * Deploy:
 *   supabase functions deploy share-view
 *
 * Call:
 *   POST /functions/v1/share-view
 *   { "token": "..." }
 *
 * Uses the anon key + DEFINER RPC so RLS table policies stay closed
 * while token validation remains server-side.
 */

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: cors });
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ ok: false, error: "method" }), {
      status: 405,
      headers: { ...cors, "Content-Type": "application/json" },
    });
  }

  try {
    const { token } = await req.json();

    if (
      !token ||
      typeof token !== "string" ||
      token.length < 8 ||
      token.length > 128 ||
      !/^[A-Za-z0-9_-]+$/.test(token)
    ) {
      return new Response(JSON.stringify({ ok: false, error: "invalid_token" }), {
        status: 400,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!
    );

    const { data, error } = await supabase.rpc("record_share_view", {
      p_token: token,
    });

    if (error || !data) {
      return new Response(
        JSON.stringify({ ok: false, error: "invalid_or_expired" }),
        {
          status: 404,
          headers: { ...cors, "Content-Type": "application/json" },
        }
      );
    }

    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { ...cors, "Content-Type": "application/json" },
    });
  } catch {
    return new Response(JSON.stringify({ ok: false, error: "server" }), {
      status: 500,
      headers: { ...cors, "Content-Type": "application/json" },
    });
  }
});
