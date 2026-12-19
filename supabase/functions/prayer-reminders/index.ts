import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json"
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const CRON_SECRET = Deno.env.get("PUSH_CRON_SECRET")!;
const VAPID_PUBLIC_KEY = Deno.env.get("VAPID_PUBLIC_KEY")!;
const VAPID_PRIVATE_KEY = Deno.env.get("VAPID_PRIVATE_KEY")!;
const VAPID_SUBJECT = Deno.env.get("VAPID_SUBJECT") || "mailto:Mezquitalsunnah@gmail.com";

const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false }
});

webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);

const PRAYERS = ["Fajr", "Shuruq", "Dhuhr", "Asr", "Maghrib", "Isha"] as const;
type PrayerName = typeof PRAYERS[number];

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders });
}

function validTimeZone(value: string | null | undefined) {
  try {
    const zone = value || "Europe/Madrid";
    new Intl.DateTimeFormat("en-US", { timeZone: zone }).format(new Date());
    return zone;
  } catch {
    return "Europe/Madrid";
  }
}

function localDate(date: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone, year: "numeric", month: "2-digit", day: "2-digit"
  }).formatToParts(date);
  const get = (type: string) => parts.find(part => part.type === type)?.value || "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

function aladhanDate(date: string) {
  const [year, month, day] = date.split("-");
  return `${day}-${month}-${year}`;
}

function offsetMinutesAt(instant: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone, timeZoneName: "shortOffset"
  }).formatToParts(instant);
  const label = parts.find(part => part.type === "timeZoneName")?.value || "GMT";
  const match = label.match(/GMT([+-])(\d{1,2})(?::?(\d{2}))?/);
  if (!match) return 0;
  const sign = match[1] === "-" ? -1 : 1;
  return sign * (Number(match[2]) * 60 + Number(match[3] || 0));
}

function localPrayerTimeToUtc(date: string, value: unknown, timeZone: string) {
  const raw = String(value || "").split(/\s+/)[0].slice(0, 5);
  const match = raw.match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  const [year, month, day] = date.split("-").map(Number);
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour > 23 || minute > 59) return null;
  const guess = new Date(Date.UTC(year, month - 1, day, hour, minute));
  const offset = offsetMinutesAt(guess, timeZone);
  return new Date(guess.getTime() - offset * 60_000);
}

async function getPrayerTimes(setting: Record<string, any>, date: string, timeZone: string) {
  const cached = await admin.from("prayer_times_cache")
    .select("timings,timezone,fetched_at,latitude,longitude,method,school")
    .eq("user_id", setting.user_id)
    .eq("prayer_date", date)
    .maybeSingle();

  if (cached.error) throw cached.error;
  const sameSettings = cached.data &&
    Number(cached.data.latitude) === Number(setting.latitude) &&
    Number(cached.data.longitude) === Number(setting.longitude) &&
    Number(cached.data.method) === Number(setting.method ?? 3) &&
    Number(cached.data.school) === Number(setting.school ?? 0);
  const freshEnough = sameSettings &&
    Date.now() - new Date(cached.data.fetched_at).getTime() < 20 * 60 * 60 * 1000;
  if (freshEnough) {
    return {
      timings: cached.data.timings as Record<string, unknown>,
      timezone: validTimeZone(cached.data.timezone || timeZone)
    };
  }

  const query = new URLSearchParams({
    latitude: String(setting.latitude),
    longitude: String(setting.longitude),
    method: String(setting.method ?? 3),
    school: String(setting.school ?? 0)
  });
  const url = `https://api.aladhan.com/v1/timings/${aladhanDate(date)}?${query}`;
  const response = await fetch(url, { headers: { "Accept": "application/json" } });
  if (!response.ok) {
    if (sameSettings) return {
      timings: cached.data.timings as Record<string, unknown>,
      timezone: validTimeZone(cached.data.timezone || timeZone)
    };
    throw new Error(`Aladhan respondió HTTP ${response.status}`);
  }

  const payload = await response.json();
  if (payload?.code !== 200 || !payload?.data?.timings) {
    if (cached.data) return {
      timings: cached.data.timings as Record<string, unknown>,
      timezone: validTimeZone(cached.data.timezone || timeZone)
    };
    throw new Error("Aladhan no devolvió horarios válidos.");
  }

  const resolvedZone = validTimeZone(payload.data.meta?.timezone || timeZone);
  const timings = payload.data.timings as Record<string, unknown>;
  const { error: cacheError } = await admin.from("prayer_times_cache").upsert({
    user_id: setting.user_id,
    prayer_date: date,
    timings,
    timezone: resolvedZone,
    latitude: Number(setting.latitude),
    longitude: Number(setting.longitude),
    method: Number(setting.method ?? 3),
    school: Number(setting.school ?? 0),
    fetched_at: new Date().toISOString()
  }, { onConflict: "user_id,prayer_date" });
  if (cacheError) throw cacheError;

  return { timings, timezone: resolvedZone };
}

async function createDelivery(
  setting: Record<string, any>,
  prayerDate: string,
  prayer: PrayerName,
  alertType: "pre_10" | "on_time" | "after_20",
  scheduledAt: Date
) {
  const { data, error } = await admin.from("prayer_reminder_deliveries").upsert({
    user_id: setting.user_id,
    prayer_date: prayerDate,
    prayer_name: prayer,
    alert_type: alertType,
    scheduled_at: scheduledAt.toISOString(),
    status: "pending"
  }, {
    onConflict: "user_id,prayer_date,prayer_name,alert_type",
    ignoreDuplicates: true
  }).select("id").maybeSingle();

  if (error) throw error;
  return data?.id ? String(data.id) : null;
}

function applyAccentPreference(value: string, language: "es" | "en" | "ar", useAccents: boolean) {\n  if (language !== "es" || useAccents) return value;\n  return value.replace(/[áéíóúÁÉÍÓÚüÜ]/g, character => ({á:"a",é:"e",í:"i",ó:"o",ú:"u",Á:"A",É:"E",Í:"I",Ó:"O",Ú:"U",ü:"u",Ü:"U"}[character] || character));\n}\n\nfunction prayerLanguage(mode: string, preferred: string, app: string, device: string): "es" | "en" | "ar" {
  const value = mode === "custom" ? preferred : mode === "device" ? device : app;
  const normalized = String(value || "es").toLowerCase();
  return normalized.startsWith("ar") ? "ar" : normalized.startsWith("en") ? "en" : "es";
}

const PRAYER_NAMES: Record<"es" | "en" | "ar", Record<PrayerName, string>> = {
  es: { Fajr: "Fajr", Shuruq: "Shuruq", Dhuhr: "Dhuhr", Asr: "Asr", Maghrib: "Maghrib", Isha: "Isha" },
  en: { Fajr: "Fajr", Shuruq: "Sunrise", Dhuhr: "Dhuhr", Asr: "Asr", Maghrib: "Maghrib", Isha: "Isha" },
  ar: { Fajr: "الفجر", Shuruq: "الشروق", Dhuhr: "الظهر", Asr: "العصر", Maghrib: "المغرب", Isha: "العشاء" }
};

function prayerCopy(prayer: PrayerName, alertType: "pre_10" | "on_time" | "after_20", language: "es" | "en" | "ar") {
  const name = PRAYER_NAMES[language][prayer];
  if (alertType === "after_20") return {
    title: language === "en" ? `Have you prayed ${name}?` : language === "ar" ? `هل صليت صلاة ${name}؟` : `¿Has rezado ${name}?`,
    body: language === "en" ? "Tap to confirm that you have prayed." : language === "ar" ? "اضغط لتأكيد أنك أديت الصلاة." : "Pulsa para confirmar que has realizado la oración."
  };
  if (language === "en") return {
    title: alertType === "pre_10" ? `10 minutes until ${name}` : `It is time for ${name}`,
    body: alertType === "pre_10" ? "Get ready for prayer." : "It is time to pray."
  };
  if (language === "ar") return {
    title: alertType === "pre_10" ? `بقيت 10 دقائق على صلاة ${name}` : `حان وقت صلاة ${name}`,
    body: alertType === "pre_10" ? "استعد للصلاة." : "حان وقت الصلاة."
  };
  return {
    title: alertType === "pre_10" ? `Faltan 10 minutos para ${name}` : `Ha llegado la hora de ${name}`,
    body: alertType === "pre_10" ? "Prepárate para la oración." : "Es el momento de la oración."
  };
}

async function deliverReminder(
  setting: Record<string, any>,
  deliveryId: string,
  prayer: PrayerName,
  alertType: "pre_10" | "on_time" | "after_20",
  prayerDate: string
) {
  const { data: devices, error } = await admin.from("push_devices")
    .select("endpoint,subscription,device_language")
    .eq("user_id", setting.user_id)
    .eq("enabled", true);

  if (error) throw error;
  if (!devices?.length) {
    await admin.from("prayer_reminder_deliveries")
      .update({ status: "no_device", error: "No hay dispositivos con notificaciones activas." })
      .eq("id", deliveryId);
    return { sent: 0, noDevice: 1, failed: 0 };
  }

  const { data: preference, error: preferenceError } = await admin
    .from("notification_preferences").select("language_mode,language,use_accents,prayer_reminders")
    .eq("user_id", setting.user_id).maybeSingle();
  if (preferenceError) throw preferenceError;
  if (preference?.prayer_reminders === false) {
    await admin.from("prayer_reminder_deliveries").update({ status: "skipped", error: "El miembro ha desactivado los recordatorios de oración." }).eq("id", deliveryId);
    return { sent: 0, noDevice: 0, failed: 0 };
  }
  const { data: profile, error: profileError } = await admin.from("profiles")
    .select("preferred_language").eq("id", setting.user_id).maybeSingle();
  if (profileError) throw profileError;

  let sent = 0;
  const errors: string[] = [];
  for (const device of devices) {
    try {
      const language = prayerLanguage(
        preference?.language_mode || "app",
        preference?.language || "es",
        profile?.preferred_language || "es",
        device.device_language || "es"
      );
      const copy = prayerCopy(prayer, alertType, language);
      const localizedCopy = {\n        title: applyAccentPreference(copy.title, language, preference?.use_accents !== false),\n        body: applyAccentPreference(copy.body, language, preference?.use_accents !== false)\n      };\n      const payload = JSON.stringify({\n        ...localizedCopy,
        url: alertType === "after_20" ? `./?confirmPrayer=${encodeURIComponent(prayer)}&date=${encodeURIComponent(prayerDate)}` : "./",
        tag: `alsunnah-prayer-${prayerDate}-${prayer}-${alertType}`,
        silent: setting.voice === "silent",
        prayer,
        alertType
      });
      await webpush.sendNotification(device.subscription, payload, {
        TTL: 600,
        urgency: "high"
      });
      sent++;
      await admin.from("push_devices")
        .update({ last_seen_at: new Date().toISOString(), enabled: true })
        .eq("endpoint", device.endpoint);
    } catch (error) {
      const statusCode = Number((error as any)?.statusCode || 0);
      const message = String((error as any)?.body || (error as any)?.message || error);
      errors.push(message.slice(0, 500));
      if (statusCode === 404 || statusCode === 410) {
        await admin.from("push_devices")
          .update({ enabled: false })
          .eq("endpoint", device.endpoint);
      }
    }
  }

  if (sent > 0) {
    await admin.from("prayer_reminder_deliveries")
      .update({ status: "sent", sent_at: new Date().toISOString(), error: null })
      .eq("id", deliveryId);
    return { sent, noDevice: 0, failed: devices.length - sent };
  }

  await admin.from("prayer_reminder_deliveries")
    .update({ status: "failed", error: errors.join(" | ").slice(0, 1500) || "No se pudo enviar el aviso." })
    .eq("id", deliveryId);
  return { sent: 0, noDevice: 0, failed: devices.length };
}

async function processPrayerReminders() {
  const { data: audienceConfig, error: audienceError } = await admin
    .from("prayer_reminder_audience")
    .select("audience,target_user_ids")
    .eq("id", 1)
    .maybeSingle();
  if (audienceError) throw audienceError;
  const selectedRecipients = new Set<string>(audienceConfig?.target_user_ids || []);
  const selectedOnly = audienceConfig?.audience === "selected";

  let processedSettings = 0;
  let remindersDue = 0;
  let sent = 0;
  let noDevice = 0;
  let failed = 0;
  const now = new Date();

  for (let offset = 0; ; offset += 500) {
    const { data: settings, error } = await admin.from("prayer_notification_settings")
      .select("user_id,city,latitude,longitude,method,school,pre_alert,on_time_alert,prayer_options,voice,timezone,enabled")
      .order("user_id")
      .range(offset, offset + 499);

    if (error) throw error;
    if (!settings?.length) break;

    for (const setting of settings) {
      processedSettings++;
      if (selectedOnly && !selectedRecipients.has(setting.user_id)) continue;
      const perPrayer = setting.prayer_options && typeof setting.prayer_options === "object" ? setting.prayer_options : {};
      const anyPrayerEnabled = PRAYERS.some(prayer => { const option = perPrayer[prayer] || {}; return option.pre_alert === true || option.on_time === true || (prayer !== "Shuruq" && option.after_20 !== false); });
      if (!anyPrayerEnabled && !setting.pre_alert && !setting.on_time_alert) continue;

      try {
        const zone = validTimeZone(setting.timezone);
        const date = localDate(now, zone);
        const { timings, timezone } = await getPrayerTimes(setting, date, zone);

        for (const prayer of PRAYERS) {
          const timingKey = prayer === "Shuruq" ? "Sunrise" : prayer;
          const prayerAt = localPrayerTimeToUtc(date, timings[timingKey], timezone);
          if (!prayerAt) continue;

          const preference = perPrayer[prayer] || {};
          const alerts: Array<{ type: "pre_10" | "on_time" | "after_20"; enabled: boolean; at: Date }> = [
            { type: "pre_10", enabled: typeof preference.pre_alert === "boolean" ? preference.pre_alert : !!setting.pre_alert, at: new Date(prayerAt.getTime() - 10 * 60_000) },
            { type: "on_time", enabled: typeof preference.on_time === "boolean" ? preference.on_time : !!setting.on_time_alert, at: prayerAt },
            { type: "after_20", enabled: prayer !== "Shuruq" && preference.after_20 !== false, at: new Date(prayerAt.getTime() + 20 * 60_000) }
          ];

          for (const alert of alerts) {
            if (!alert.enabled) continue;
            const age = now.getTime() - alert.at.getTime();
            // La función se ejecuta cada minuto; la ventana tolera retrasos breves del cron.
            if (age < 0 || age > 2 * 60_000) continue;

            const deliveryId = await createDelivery(
              setting, date, prayer, alert.type, alert.at
            );
            if (!deliveryId) continue;

            remindersDue++;
            const result = await deliverReminder(
              setting, deliveryId, prayer, alert.type, date
            );
            sent += result.sent;
            noDevice += result.noDevice;
            failed += result.failed;
          }
        }
      } catch (error) {
        failed++;
        console.error("Error procesando avisos de oración para usuario", setting.user_id, error);
      }
    }

    if (settings.length < 500) break;
  }

  return { processedSettings, remindersDue, sent, noDevice, failed };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") return json({ error: "Método no permitido." }, 405);

  const authorization = req.headers.get("authorization") || "";
  if (!CRON_SECRET || authorization !== `Bearer ${CRON_SECRET}`) {
    return json({ error: "No autorizado." }, 401);
  }

  try {
    const body = await req.json().catch(() => ({}));
    if (body?.mode !== "process_prayer_reminders") {
      return json({ error: "Modo no válido." }, 400);
    }
    const result = await processPrayerReminders();
    return json({ ok: true, ...result });
  } catch (error) {
    console.error("Error general en prayer-reminders:", error);
    return json({ error: String((error as any)?.message || error) }, 500);
  }
});
