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
  const { data: authData, error: authError } = await callerClient.auth.getUser();
  const caller = authData?.user;
  if (authError || !caller) return reply(401, { error: "La sesión no es válida." });

  const adminClient = createClient(url, service, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: profile, error: profileError } = await adminClient
    .from("profiles").select("role").eq("id", caller.id).maybeSingle();
  if (profileError) return reply(500, { error: "No se pudo verificar el rol." });

  const appRole = caller.app_metadata?.role;
  const profileRole = profile?.role;
  const isAdmin = ["admin", "superadmin"].includes(profileRole) || appRole === "superadmin";
  const isRoot = appRole === "superadmin" || profileRole === "superadmin";
  if (!isAdmin) return reply(403, { error: "Solo los administradores pueden gestionar cuentas." });

  async function writeAudit(action: string, targetId: string | null, status: "success" | "failed", reason?: string) {
    const { error } = await adminClient.from("admin_logs").insert({
      actor_id: caller.id,
      action,
      target_type: targetId ? "member" : "account_management",
      target_id: targetId,
      details: {
        status,
        source: "admin_account_management",
        ...(reason ? { reason } : {}),
      },
    });
    if (error) console.error("No se pudo guardar el registro de auditoría:", error.message);
  }

  let body: { action?: string; user_id?: string; redirect_to?: string };
  try { body = await req.json(); }
  catch { return reply(400, { error: "Solicitud no válida." }); }

  if (body.action === "list" || body.action === "list_users") {
    const users: Array<Record<string, unknown>> = [];
    for (let page = 1; page <= 100; page++) {
      const { data, error } = await adminClient.auth.admin.listUsers({ page, perPage: 1000 });
      if (error) { await writeAudit("admin_list_accounts", null, "failed", "list_users_failed"); return reply(500, { error: "No se pudo cargar la lista de cuentas." }); }
      const batch = data.users || [];
      const ids = batch.map(user => user.id);
      const { data: profiles, error: profilesError } = await adminClient
        .from("profiles").select("id,role").in("id", ids);
      if (profilesError) {
        await writeAudit("admin_list_accounts", null, "failed", "profile_roles_failed");
        return reply(500, { error: "No se pudieron cargar los roles de las cuentas." });
      }
      const roleById = new Map((profiles || []).map(profile => [profile.id, profile.role]));
      users.push(...batch.map(user => ({
        id: user.id,
        email: user.email || "",
        created_at: user.created_at,
        last_sign_in_at: user.last_sign_in_at || null,
        email_confirmed_at: user.email_confirmed_at || null,
        role: roleById.get(user.id) || user.app_metadata?.role || "member",
      })));
      if (batch.length < 1000) break;
    }
    await writeAudit("admin_list_accounts", null, "success");
    return reply(200, { users });
  }

  if (body.action === "send_password_reset") {
    const userId = String(body.user_id || "");
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId)) {
      await writeAudit("admin_password_reset", null, "failed", "invalid_target_id");
      return reply(400, { error: "Cuenta no válida." });
    }
    const { data: target, error: targetError } = await adminClient.auth.admin.getUserById(userId);
    if (targetError || !target.user?.email) { await writeAudit("admin_password_reset", userId, "failed", "target_not_found"); return reply(404, { error: "No se encontró el correo de esa cuenta." }); }

    const { data: targetProfile, error: targetProfileError } = await adminClient
      .from("profiles").select("role").eq("id", userId).maybeSingle();
    if (targetProfileError) { await writeAudit("admin_password_reset", userId, "failed", "target_role_lookup_failed"); return reply(500, { error: "No se pudo verificar el rol de la cuenta." }); }
    const targetRoles = [target.user.app_metadata?.role, targetProfile?.role];
    const targetIsRoot = targetRoles.includes("superadmin");
    const targetIsAdmin = targetIsRoot || targetRoles.includes("admin");
    if (targetIsRoot && userId !== caller.id) {
      await writeAudit("admin_password_reset", userId, "failed", "protected_superadmin");
      return reply(403, { error: "No se puede restablecer desde aquí la contraseña del administrador principal." });
    }
    if (targetIsAdmin && !isRoot && userId !== caller.id) {
      await writeAudit("admin_password_reset", userId, "failed", "protected_admin_account");
      return reply(403, { error: "Solo el administrador principal puede gestionar cuentas de otros administradores." });
    }

    const fallbackRedirect = "https://mohaosam95-svg.github.io/mezquita-al-sunnah/";
    const allowedHosts = new Set([
      "mohaosam95-svg.github.io",
      "masjidalsunnah.es",
      "www.masjidalsunnah.es"
    ]);
    let redirectTo = fallbackRedirect;
    if (typeof body.redirect_to === "string") {
      try {
        const candidate = new URL(body.redirect_to);
        const validPath = candidate.hostname !== "mohaosam95-svg.github.io" ||
          candidate.pathname.startsWith("/mezquita-al-sunnah/");
        if (candidate.protocol === "https:" && allowedHosts.has(candidate.hostname) && validPath) {
          redirectTo = candidate.toString();
        }
      } catch {
        // Keep the verified production fallback.
      }
    }
    const { error } = await callerClient.auth.resetPasswordForEmail(target.user.email, {
      ...(redirectTo ? { redirectTo } : {}),
    });
    if (error) { await writeAudit("admin_password_reset", userId, "failed", "email_provider_rejected"); return reply(400, { error: "No se pudo enviar el correo de restablecimiento: " + error.message }); }
    await writeAudit("admin_password_reset", userId, "success");
    return reply(200, { ok: true, message: "Se ha enviado un enlace de restablecimiento al correo del miembro." });
  }

  return reply(400, { error: "Acción no reconocida." });
});