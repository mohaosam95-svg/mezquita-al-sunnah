import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

const reply = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), { status, headers: cors });

type Device = {
  id: string;
  user_id: string;
  endpoint: string;
  subscription: Record<string, unknown>;
  device_language?: string;
};

type NotificationPreference = {
  language_mode?: "app" | "device" | "custom";
  language?: "es" | "en" | "ar";
  use_accents?: boolean;
  prayer_reminders?: boolean;
  announcements?: boolean;
  events?: boolean;
  forum_messages?: boolean;
  admin_reminders?: boolean;
};

const translationCache = new Map<string, string>();

function normalizedLanguage(value: unknown): "es" | "en" | "ar" {
  const language = String(value || "es").toLowerCase();
  return language.startsWith("ar") ? "ar" : language.startsWith("en") ? "en" : "es";
}

function notificationCategory(url: string): keyof NotificationPreference {
  if (url.includes("view=events") || url.includes("event=")) return "events";
  if (url.includes("view=announcements") || url.includes("announcement=")) return "announcements";
  if (url.includes("view=community") || url.includes("message=")) return "forum_messages";
  return "admin_reminders";
}

function resolveLanguage(pref: NotificationPreference | undefined, appLanguage: unknown, deviceLanguage: unknown) {
  const mode = pref?.language_mode || "app";
  if (mode === "custom") return normalizedLanguage(pref?.language);
  if (mode === "device") return normalizedLanguage(deviceLanguage);
  return normalizedLanguage(appLanguage);
}

async function translateNotificationText(value: string, target: "es" | "en" | "ar") {
  const source = value.trim();
  if (!source || target === "es") return value;
  const apiKey = Deno.env.get("GOOGLE_TRANSLATE_API_KEY");
  // Without a configured provider, preserve the original message rather than
  // silently producing a misleading or fabricated translation.
  if (!apiKey) return value;
  const cacheKey = target + ":" + source;
  const cached = translationCache.get(cacheKey);
  if (cached) return cached;
  try {
    const response = await fetch("https://translation.googleapis.com/language/translate/v2?key=" + encodeURIComponent(apiKey), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ q: source, target, format: "text" }),
    });
    if (!response.ok) throw new Error("Translation provider HTTP " + response.status);
    const data = await response.json();
    const translated = data?.data?.translations?.[0]?.translatedText;
    if (typeof translated !== "string" || !translated.trim()) return value;
    translationCache.set(cacheKey, translated);
    return translated;
  } catch (error) {
    console.error("Notification translation failed", error);
    return value;
  }
}

function applyAccentPreference(value: string, language: "es" | "en" | "ar", useAccents: boolean) {
  if (language !== "es" || useAccents) return value;
  return value.replace(/[áéíóúÁÉÍÓÚüÜ]/g, character => ({á:"a",é:"e",í:"i",ó:"o",ú:"u",Á:"A",É:"E",Í:"I",Ó:"O",Ú:"U",ü:"u",Ü:"U"}[character] || character));
}

async function localizedPayload(title: string, body: string, url: string, tag: string, language: "es" | "en" | "ar", useAccents = true) {
  const [localizedTitle, localizedBody] = await Promise.all([
    translateNotificationText(title, language),
    translateNotificationText(body, language),
  ]);
  return JSON.stringify({ title: applyAccentPreference(localizedTitle, language, useAccents), body: applyAccentPreference(localizedBody, language, useAccents), url, tag });
}

async function getUserNotificationSettings(adminClient: ReturnType<typeof createClient>, userIds: string[]) {
  const [prefsResult, profilesResult] = await Promise.all([
    adminClient.from("notification_preferences").select("*").in("user_id", userIds),
    adminClient.from("profiles").select("id,preferred_language").in("id", userIds),
  ]);
  if (prefsResult.error) throw prefsResult.error;
  if (profilesResult.error) throw profilesResult.error;
  const preferences = new Map<string, NotificationPreference>();
  for (const row of prefsResult.data || []) preferences.set(row.user_id, row);
  const appLanguages = new Map<string, string>();
  for (const row of profilesResult.data || []) appLanguages.set(row.id, row.preferred_language || "es");
  return { preferences, appLanguages };
}

function categoryEnabled(pref: NotificationPreference | undefined, category: keyof NotificationPreference) {
  return pref?.[category] !== false;
}

function validIds(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((id): id is string =>
    typeof id === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
  ))];
}

async function sendToDevice(
  adminClient: ReturnType<typeof createClient>,
  device: Device,
  payload: string,
) {
  try {
    await webpush.sendNotification(device.subscription, payload, {
      TTL: 60 * 60 * 24,
      urgency: "normal",
    });
    await adminClient.from("push_devices")
      .update({ last_seen_at: new Date().toISOString(), enabled: true })
      .eq("id", device.id);
    return "sent" as const;
  } catch (error) {
    const statusCode = Number((error as { statusCode?: number })?.statusCode || 0);
    if (statusCode === 404 || statusCode === 410) {
      await adminClient.from("push_devices")
        .update({ enabled: false })
        .eq("id", device.id);
      return "expired" as const;
    }
    console.error("Push send failed", device.id, statusCode);
    return "failed" as const;
  }
}

async function processDueNotifications(adminClient: ReturnType<typeof createClient>) {
  const { data: notifications, error } = await adminClient.rpc(
    "claim_due_admin_notifications",
    { p_limit: 25 },
  );
  if (error) {
    console.error("Could not claim scheduled notifications", error.message);
    return reply(500, { error: "No se pudieron reclamar los avisos pendientes." });
  }

  let processed = 0;
  let sentDeliveries = 0;
  let failedDeliveries = 0;
  let noDeviceDeliveries = 0;

  for (const notification of notifications || []) {
    const scheduledFor = notification.next_run_at || notification.scheduled_at;
    try {
      let userIds = notification.audience === "selected"
        ? validIds(notification.target_user_ids)
        : [];

      if (notification.audience !== "selected") {
        const pageSize = 1000;
        for (let offset = 0; ; offset += pageSize) {
          const { data, error: usersError } = await adminClient
            .from("profiles").select("id").order("id").range(offset, offset + pageSize - 1);
          if (usersError) throw usersError;
          const page = (data || []).map((row: { id: string }) => row.id);
          userIds.push(...page);
          if (page.length < pageSize) break;
        }
      }

      if (userIds.length === 0) {
        await adminClient.rpc("finish_admin_notification", {
          p_notification_id: notification.id,
          p_success: true,
          p_error: null,
        });
        processed++;
        continue;
      }

      for (let offset = 0; offset < userIds.length; offset += 500) {
        const batch = userIds.slice(offset, offset + 500).map((userId: string) => ({
          notification_id: notification.id,
          user_id: userId,
          title: notification.title,
          body: notification.body,
          scheduled_for: scheduledFor,
          status: "pending",
        }));
        const { error: insertError } = await adminClient
          .from("admin_notification_deliveries")
          .upsert(batch, {
            onConflict: "notification_id,user_id,scheduled_for",
            ignoreDuplicates: true,
          });
        if (insertError) throw insertError;
      }

      const { data: deliveries, error: deliveriesError } = await adminClient
        .from("admin_notification_deliveries")
        .select("id,user_id,status")
        .eq("notification_id", notification.id)
        .eq("scheduled_for", scheduledFor)
        .in("status", ["pending", "failed"]);
      if (deliveriesError) throw deliveriesError;

      const { data: devices, error: devicesError } = await adminClient
        .from("push_devices")
        .select("id,user_id,endpoint,subscription,device_language")
        .eq("enabled", true)
        .not("endpoint", "is", null)
        .not("subscription", "is", null)
        .in("user_id", userIds);
      if (devicesError) throw devicesError;

      const devicesByUser = new Map<string, Device[]>();
      for (const device of (devices || []) as Device[]) {
        const list = devicesByUser.get(device.user_id) || [];
        list.push(device);
        devicesByUser.set(device.user_id, list);
      }
      const { preferences, appLanguages } = await getUserNotificationSettings(adminClient, userIds);
      const targetUrl = notification.target_url || "./";
      const category = notificationCategory(targetUrl);

      for (const delivery of deliveries || []) {
        const pref = preferences.get(delivery.user_id);
        if (!categoryEnabled(pref, category)) {
          await adminClient.from("admin_notification_deliveries")
            .update({ status: "skipped", error: "El miembro ha desactivado esta categoría de notificaciones." })
            .eq("id", delivery.id);
          continue;
        }
        const userDevices = devicesByUser.get(delivery.user_id) || [];
        if (userDevices.length === 0) {
          await adminClient.from("admin_notification_deliveries")
            .update({ status: "no_device", error: "El usuario no tiene un dispositivo suscrito." })
            .eq("id", delivery.id);
          noDeviceDeliveries++;
          continue;
        }

        const outcomes = await Promise.all(userDevices.map(async device => {
          const language = resolveLanguage(pref, appLanguages.get(delivery.user_id), device.device_language);
          const payload = await localizedPayload(
            notification.title,
            notification.body,
            targetUrl,
            "alsunnah-" + notification.id + "-" + scheduledFor,
            language,
            pref?.use_accents !== false,
          );
          return sendToDevice(adminClient, device, payload);
        }));
        if (outcomes.includes("sent")) {
          await adminClient.from("admin_notification_deliveries")
            .update({ status: "sent", error: null, sent_at: new Date().toISOString() })
            .eq("id", delivery.id);
          sentDeliveries++;
        } else if (outcomes.includes("failed")) {
          await adminClient.from("admin_notification_deliveries")
            .update({ status: "failed", error: "Falló el envío a todos los dispositivos disponibles." })
            .eq("id", delivery.id);
          failedDeliveries++;
        } else {
          await adminClient.from("admin_notification_deliveries")
            .update({ status: "no_device", error: "Las suscripciones caducaron." })
            .eq("id", delivery.id);
          noDeviceDeliveries++;
        }
      }

      const { count: pendingFailures, error: countError } = await adminClient
        .from("admin_notification_deliveries")
        .select("id", { count: "exact", head: true })
        .eq("notification_id", notification.id)
        .eq("scheduled_for", scheduledFor)
        .eq("status", "failed");
      if (countError) throw countError;

      const { error: finishError } = await adminClient.rpc("finish_admin_notification", {
        p_notification_id: notification.id,
        p_success: !pendingFailures,
        p_error: pendingFailures ? "Hay entregas pendientes de reintento." : null,
      });
      if (finishError) throw finishError;
      processed++;
    } catch (error) {
      console.error("Scheduled notification failed", notification.id, error);
      await adminClient.rpc("finish_admin_notification", {
        p_notification_id: notification.id,
        p_success: false,
        p_error: error instanceof Error ? error.message : "Error desconocido",
      });
      failedDeliveries++;
    }
  }

  return reply(200, {
    ok: true,
    claimed: (notifications || []).length,
    processed,
    sentDeliveries,
    noDeviceDeliveries,
    failedDeliveries,
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply(405, { error: "Método no permitido." });

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const publicKey = Deno.env.get("VAPID_PUBLIC_KEY");
  const privateKey = Deno.env.get("VAPID_PRIVATE_KEY");
  const subject = Deno.env.get("VAPID_SUBJECT");
  const cronSecret = Deno.env.get("PUSH_CRON_SECRET");

  if (!supabaseUrl || !anonKey || !serviceKey || !publicKey || !privateKey || !subject) {
    return reply(500, { error: "Falta configuración del servidor o de VAPID." });
  }

  webpush.setVapidDetails(subject, publicKey, privateKey);

  const authorization = req.headers.get("Authorization") || "";
  const isCron = Boolean(cronSecret) && authorization === `Bearer ${cronSecret}`;

  let body: {
    mode?: string;
    title?: string;
    message?: string;
    url?: string;
    user_ids?: string[];
  };
  try {
    body = await req.json();
  } catch {
    return reply(400, { error: "El cuerpo de la solicitud no es válido." });
  }

  const adminClient = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  if (isCron) {
    if (body.mode !== "process_due") {
      return reply(400, { error: "Modo de tarea programada no válido." });
    }
    return await processDueNotifications(adminClient);
  }

  if (!authorization) return reply(401, { error: "Inicia sesión para continuar." });

  const callerClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: authData, error: authError } = await callerClient.auth.getUser();
  const caller = authData?.user;
  if (authError || !caller) return reply(401, { error: "Sesión no válida." });

  const { data: profile, error: profileError } = await adminClient
    .from("profiles").select("role").eq("id", caller.id).maybeSingle();
  if (profileError) return reply(500, { error: "No se pudo verificar el rol." });

  const profileAdmin = ["admin", "superadmin"].includes(profile?.role);
  const rootClaim = caller.app_metadata?.role === "superadmin";
  if (!profileAdmin && !rootClaim) {
    return reply(403, { error: "Solo los administradores pueden enviar notificaciones." });
  }

  const title = String(body.title || "").trim();
  const message = String(body.message || "").trim();
  const targetUrl = String(body.url || "/").trim();
  if (title.length < 2 || title.length > 100 || message.length < 1 || message.length > 1200) {
    return reply(400, { error: "El título (1-100) o el mensaje (1-1200) no son válidos." });
  }
  if (!targetUrl.startsWith("/") && !targetUrl.startsWith("https://")) {
    return reply(400, { error: "La URL debe ser relativa o HTTPS." });
  }

  const hasTargetList = Array.isArray(body.user_ids) && body.user_ids.length > 0;
  const ids = validIds(body.user_ids);
  if (hasTargetList && ids.length === 0) {
    return reply(400, { error: "No hay destinatarios válidos." });
  }

  let userIds = ids;
  if (userIds.length === 0) {
    const { data: profiles, error: profilesError } = await adminClient
      .from("profiles").select("id").order("id");
    if (profilesError) return reply(500, { error: "No se pudieron consultar los destinatarios." });
    userIds = (profiles || []).map((profile: { id: string }) => profile.id);
  }
  if (userIds.length === 0) {
    return reply(200, { ok: true, recipients: 0, sent: 0, failed: 0, noDevice: 0, skipped: 0, message: "No hay miembros destinatarios." });
  }

  const scheduledFor = new Date().toISOString();
  const { data: historyNotification, error: historyError } = await adminClient
    .from("admin_notifications")
    .insert({
      title,
      body: message,
      scheduled_at: scheduledFor,
      repeat_rule: "once",
      active: false,
      created_by: caller.id,
      audience: ids.length > 0 ? "selected" : "all",
      target_user_ids: ids,
      target_url: targetUrl,
      last_sent_at: scheduledFor,
    })
    .select("id")
    .single();
  if (historyError || !historyNotification) {
    console.error("Could not create immediate notification history", historyError);
    return reply(500, { error: "No se pudo guardar el historial de la notificación." });
  }

  const deliveryRows = userIds.map(userId => ({
    notification_id: historyNotification.id,
    user_id: userId,
    title,
    body: message,
    scheduled_for: scheduledFor,
    status: "pending",
  }));
  const { error: insertDeliveriesError } = await adminClient
    .from("admin_notification_deliveries")
    .insert(deliveryRows);
  if (insertDeliveriesError) {
    console.error("Could not create immediate notification deliveries", insertDeliveriesError);
    await adminClient.from("admin_notifications").update({ last_error: "No se pudo crear el detalle de destinatarios." }).eq("id", historyNotification.id);
    return reply(500, { error: "No se pudo guardar el historial de destinatarios." });
  }

  const { preferences, appLanguages } = await getUserNotificationSettings(adminClient, userIds);
  const { data: devices, error: devicesError } = await adminClient
    .from("push_devices")
    .select("id,user_id,endpoint,subscription,device_language")
    .eq("enabled", true)
    .not("endpoint", "is", null)
    .not("subscription", "is", null)
    .in("user_id", userIds);
  if (devicesError) return reply(500, { error: "No se pudieron consultar los dispositivos." });

  const devicesByUser = new Map<string, Device[]>();
  for (const device of (devices || []) as Device[]) {
    const list = devicesByUser.get(device.user_id) || [];
    list.push(device);
    devicesByUser.set(device.user_id, list);
  }

  const category = notificationCategory(targetUrl);
  let sent = 0;
  let failed = 0;
  let noDevice = 0;
  let skipped = 0;
  for (const userId of userIds) {
    const pref = preferences.get(userId);
    let status: "pending" | "sent" | "failed" | "no_device" | "skipped" = "pending";
    let errorText: string | null = null;
    if (!categoryEnabled(pref, category)) {
      status = "skipped";
      errorText = "El miembro ha desactivado esta categoría de notificaciones.";
      skipped++;
    } else {
      const userDevices = devicesByUser.get(userId) || [];
      if (userDevices.length === 0) {
        status = "no_device";
        errorText = "El usuario no tiene un dispositivo suscrito.";
        noDevice++;
      } else {
        const outcomes = await Promise.all(userDevices.map(async device => {
          const language = resolveLanguage(pref, appLanguages.get(userId), device.device_language);
          const payload = await localizedPayload(title, message, targetUrl, "alsunnah-" + historyNotification.id, language, pref?.use_accents !== false);
          return sendToDevice(adminClient, device, payload);
        }));
        if (outcomes.includes("sent")) {
          status = "sent";
          sent++;
        } else if (outcomes.includes("failed")) {
          status = "failed";
          errorText = "Falló el envío a todos los dispositivos disponibles.";
          failed++;
        } else {
          status = "no_device";
          errorText = "Las suscripciones del usuario han caducado.";
          noDevice++;
        }
      }
    }
    const { error: updateError } = await adminClient
      .from("admin_notification_deliveries")
      .update({ status, error: errorText, sent_at: status === "sent" ? new Date().toISOString() : null })
      .eq("notification_id", historyNotification.id)
      .eq("user_id", userId)
      .eq("scheduled_for", scheduledFor);
    if (updateError) {
      console.error("Could not update notification delivery history", userId, updateError);
      failed++;
    }
  }

  const summaryError = failed ? "Uno o más destinatarios no recibieron una aceptación del servicio Push." : null;
  await adminClient.from("admin_notifications")
    .update({ last_sent_at: new Date().toISOString(), last_error: summaryError, updated_at: new Date().toISOString() })
    .eq("id", historyNotification.id);

  return reply(200, {
    ok: true,
    notification_id: historyNotification.id,
    recipients: userIds.length,
    devices: (devices || []).length,
    sent,
    failed,
    noDevice,
    skipped,
    message: sent
      ? "Envío procesado y guardado en el historial por destinatario."
      : "Envío procesado; consulta el historial para ver los destinatarios y sus estados.",
  });
});
