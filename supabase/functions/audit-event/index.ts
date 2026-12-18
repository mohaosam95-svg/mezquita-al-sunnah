import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};
const reply = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), { status, headers: cors });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply(405, { error: "Método no permitido." });

  const url = Deno.env.get("SUPABASE_URL");
  const anon = Deno.env.get("SUPABASE_ANON_KEY");
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !anon || !service) return reply(500, { error: "Configuración incompleta." });

  const authorization = req.headers.get("Authorization") || "";
  if (!authorization.startsWith("Bearer ")) return reply(401, { error: "Inicia sesión." });

  const callerClient = createClient(url, anon, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await callerClient.auth.getUser();
  if (error || !data?.user) return reply(401, { error: "La sesión no es válida." });

  let body: { event?: unknown };
  try { body = await req.json(); }
  catch { return reply(400, { error: "Solicitud no válida." }); }
  if (body.event !== "unhandled_rejection") {
    return reply(400, { error: "Tipo de evento no permitido." });
  }

  const adminClient = createClient(url, service, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const since = new Date(Date.now() - 30000).toISOString();
  const { count, error: rateError } = await adminClient.from("admin_logs")
    .select("id", { count: "exact", head: true })
    .eq("actor_id", data.user.id)
    .eq("action", "client_runtime_failure")
    .gt("created_at", since);
  if (rateError) return reply(500, { error: "No se pudo comprobar el límite de registro." });
  if ((count || 0) > 0) return reply(200, { ok: true, throttled: true });

  const { error: insertError } = await adminClient.from("admin_logs").insert({
    actor_id: data.user.id,
    action: "client_runtime_failure",
    target_type: "client",
    details: {
      status: "failed",
      source: "browser_runtime",
      event: "unhandled_rejection",
    },
  });
  if (insertError) return reply(500, { error: "No se pudo registrar el fallo." });
  return reply(200, { ok: true });
});
