import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const reply = (status: number, payload: Record<string, unknown>) =>
  new Response(JSON.stringify(payload), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply(405, { error: "Método no permitido." });

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const apiKey = Deno.env.get("GOOGLE_TRANSLATE_API_KEY");
  if (!supabaseUrl || !anonKey) return reply(500, { error: "Falta la configuración de autenticación." });

  const authorization = req.headers.get("Authorization") || "";
  if (!authorization) return reply(401, { error: "Inicia sesión para traducir contenido." });
  const client = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: authData, error: authError } = await client.auth.getUser();
  if (authError || !authData?.user) return reply(401, { error: "La sesión no es válida." });

  if (!apiKey) {
    return reply(503, {
      error: "El servicio de traducción todavía necesita configurar GOOGLE_TRANSLATE_API_KEY.",
      code: "TRANSLATION_PROVIDER_NOT_CONFIGURED",
    });
  }

  let body: { texts?: unknown; target?: unknown };
  try { body = await req.json(); }
  catch { return reply(400, { error: "La solicitud no contiene JSON válido." }); }

  const target = String(body.target || "").toLowerCase();
  if (!["es", "en", "ar"].includes(target)) return reply(400, { error: "Idioma de destino no válido." });
  if (!Array.isArray(body.texts) || body.texts.length < 1 || body.texts.length > 30) {
    return reply(400, { error: "Envía entre 1 y 30 textos por solicitud." });
  }
  const texts = body.texts.map(value => String(value ?? ""));
  if (texts.some(value => value.length > 5000) || texts.reduce((sum, value) => sum + value.length, 0) > 30000) {
    return reply(413, { error: "El contenido supera el tamaño permitido por solicitud." });
  }

  try {
    const response = await fetch(
      "https://translation.googleapis.com/language/translate/v2?key=" + encodeURIComponent(apiKey),
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ q: texts, target, format: "text" }),
      },
    );
    if (!response.ok) {
      const detail = await response.text();
      console.error("Google Translation failed", response.status, detail.slice(0, 500));
      return reply(502, { error: "El proveedor de traducción no respondió correctamente." });
    }
    const result = await response.json();
    const translations = result?.data?.translations;
    if (!Array.isArray(translations) || translations.length !== texts.length) {
      return reply(502, { error: "El proveedor devolvió una respuesta incompleta." });
    }
    return reply(200, {
      translations: translations.map((item: { translatedText?: string }, index: number) =>
        typeof item?.translatedText === "string" ? item.translatedText : texts[index]
      ),
      target,
    });
  } catch (error) {
    console.error("Translation request failed", error);
    return reply(502, { error: "No se pudo completar la traducción." });
  }
});
