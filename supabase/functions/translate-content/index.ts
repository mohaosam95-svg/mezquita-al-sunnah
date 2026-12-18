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
  const apiKey = Deno.env.get("AZURE_TRANSLATOR_KEY");
  const region = Deno.env.get("AZURE_TRANSLATOR_REGION");
  const endpoint = (Deno.env.get("AZURE_TRANSLATOR_ENDPOINT") || "https://api.cognitive.microsofttranslator.com").replace(/\/+$/, "");

  if (!supabaseUrl || !anonKey) {
    return reply(500, { error: "Falta la configuración de autenticación." });
  }

  const authorization = req.headers.get("Authorization") || "";
  if (!authorization) return reply(401, { error: "Inicia sesión para traducir contenido." });

  const client = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: authData, error: authError } = await client.auth.getUser();
  if (authError || !authData?.user) return reply(401, { error: "La sesión no es válida." });

  if (!apiKey || !region) {
    return reply(503, {
      error: "El servicio gratuito de traducción todavía necesita configurar AZURE_TRANSLATOR_KEY y AZURE_TRANSLATOR_REGION.",
      code: "TRANSLATION_PROVIDER_NOT_CONFIGURED",
    });
  }

  let body: { texts?: unknown; target?: unknown };
  try { body = await req.json(); }
  catch { return reply(400, { error: "La solicitud no contiene JSON válido." }); }

  const target = String(body.target || "").toLowerCase();
  if (!["es", "en", "ar"].includes(target)) {
    return reply(400, { error: "Idioma de destino no válido." });
  }
  if (!Array.isArray(body.texts) || body.texts.length < 1 || body.texts.length > 30) {
    return reply(400, { error: "Envía entre 1 y 30 textos por solicitud." });
  }

  const texts = body.texts.map(value => String(value ?? ""));
  if (texts.some(value => value.length > 5000) || texts.reduce((sum, value) => sum + value.length, 0) > 30000) {
    return reply(413, { error: "El contenido supera el tamaño permitido por solicitud." });
  }

  try {
    const url = new URL(endpoint + "/translate");
    url.searchParams.set("api-version", "3.0");
    url.searchParams.set("to", target);

    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json; charset=UTF-8",
        "Ocp-Apim-Subscription-Key": apiKey,
        "Ocp-Apim-Subscription-Region": region,
      },
      body: JSON.stringify(texts.map(Text => ({ Text }))),
    });

    if (!response.ok) {
      const detail = await response.text();
      console.error("Azure Translator failed", response.status, detail.slice(0, 400));
      return reply(502, { error: "El proveedor de traducción no respondió correctamente." });
    }

    const result = await response.json();
    if (!Array.isArray(result) || result.length !== texts.length) {
      return reply(502, { error: "El proveedor devolvió una respuesta incompleta." });
    }

    const translations = result.map((item: { translations?: Array<{ text?: string }> }, index: number) => {
      const translated = item?.translations?.[0]?.text;
      return typeof translated === "string" ? translated : texts[index];
    });

    return reply(200, { translations, target });
  } catch (error) {
    console.error("Translation request failed", error);
    return reply(502, { error: "No se pudo completar la traducción." });
  }
});
