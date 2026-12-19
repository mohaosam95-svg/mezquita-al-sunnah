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

  let body: { action?: string; user_id?: string; redirect_to?: string; email?: string; password?: string; first_name?: string; last_name?: string; display_name_ar?: string; bio?: string };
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
        .from("profiles").select("id,role,first_name,last_name,display_name,display_name_ar,bio").in("id", ids);
      if (profilesError) {
        await writeAudit("admin_list_accounts", null, "failed", "profile_roles_failed");
        return reply(500, { error: "No se pudieron cargar los roles de las cuentas." });
      }
      const profileById = new Map((profiles || []).map(profile => [profile.id, profile]));
      users.push(...batch.map(user => {
        const profile = profileById.get(user.id) || {};
        const displayName = profile.display_name || user.user_metadata?.full_name || user.user_metadata?.name || "";
        const nameParts = String(displayName).trim().split(/\s+/).filter(Boolean);
        return {
          id: user.id,
          email: user.email || "",
          created_at: user.created_at,
          last_sign_in_at: user.last_sign_in_at || null,
          email_confirmed_at: user.email_confirmed_at || null,
          role: user.app_metadata?.role === "superadmin" ? "superadmin" : (profile.role || user.app_metadata?.role || "member"),
          first_name: profile.first_name || nameParts[0] || "",
          last_name: profile.last_name || nameParts.slice(1).join(" "),
          display_name: displayName,
          display_name_ar: profile.display_name_ar || user.user_metadata?.display_name_ar || "",
          bio: profile.bio || "",
        };
      }));
      if (batch.length < 1000) break;
    }
    await writeAudit("admin_list_accounts", null, "success");
    return reply(200, { users });
  }

  if (body.action === "create_user") {
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const firstName = String(body.first_name || "").trim().slice(0, 80);
    const lastName = String(body.last_name || "").trim().slice(0, 100);
    const displayNameAr = String(body.display_name_ar || "").trim().slice(0, 120);
    const bio = String(body.bio || "").trim().slice(0, 1000);
    const fullName = [firstName, lastName].filter(Boolean).join(" ");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !firstName || password.length < 10) {
      await writeAudit("admin_create_account", null, "failed", "invalid_input");
      return reply(400, { error: "Indica un correo válido, nombre y contraseña de al menos 10 caracteres." });
    }
    const { data: created, error: createError } = await adminClient.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName, display_name_ar: displayNameAr },
    });
    if (createError || !created.user) {
      await writeAudit("admin_create_account", null, "failed", "auth_create_failed");
      return reply(400, { error: "No se pudo crear la cuenta: " + (createError?.message || "respuesta incompleta.") });
    }
    const { error: profileUpdateError } = await adminClient.from("profiles").upsert({
      id: created.user.id,
      first_name: firstName,
      last_name: lastName || null,
      display_name: fullName,
      display_name_ar: displayNameAr || null,
      bio: bio || null,
      role: "member",
      updated_at: new Date().toISOString(),
    }, { onConflict: "id" });
    if (profileUpdateError) {
      await adminClient.auth.admin.deleteUser(created.user.id);
      await writeAudit("admin_create_account", created.user.id, "failed", "profile_creation_failed");
      return reply(500, { error: "Se creó la cuenta pero no se pudo guardar el perfil; se ha revertido la creación. " + profileUpdateError.message });
    }
    await writeAudit("admin_create_account", created.user.id, "success");
    return reply(200, { ok: true, user_id: created.user.id, message: "Cuenta creada. La contraseña inicial ya está configurada y el usuario puede iniciar sesión." });
  }

  if (body.action === "update_member") {
    const userId = String(body.user_id || "");
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId)) {
      await writeAudit("admin_update_member", null, "failed", "invalid_target_id");
      return reply(400, { error: "Miembro no válido." });
    }
    const { data: target, error: targetError } = await adminClient.auth.admin.getUserById(userId);
    if (targetError || !target.user) {
      await writeAudit("admin_update_member", userId, "failed", "target_not_found");
      return reply(404, { error: "No se encontró la cuenta del miembro." });
    }
    const { data: targetProfile, error: targetProfileError } = await adminClient
      .from("profiles").select("role,first_name,last_name,display_name,display_name_ar,bio").eq("id", userId).maybeSingle();
    if (targetProfileError) {
      await writeAudit("admin_update_member", userId, "failed", "profile_lookup_failed");
      return reply(500, { error: "No se pudo cargar el perfil del miembro." });
    }
    const targetIsRoot = target.user.app_metadata?.role === "superadmin" || targetProfile?.role === "superadmin";
    const targetIsAdmin = targetIsRoot || targetProfile?.role === "admin";
    if (targetIsRoot || (targetIsAdmin && !isRoot)) {
      await writeAudit("admin_update_member", userId, "failed", targetIsRoot ? "protected_superadmin" : "protected_admin");
      return reply(403, { error: "Esta cuenta está protegida. Solo el administrador principal puede editar cuentas de otros administradores y la cuenta principal no se puede modificar desde aquí." });
    }

    const legacyDisplayName = targetProfile?.display_name || target.user.user_metadata?.full_name || target.user.user_metadata?.name || "";
    const legacyNameParts = String(legacyDisplayName).trim().split(/\s+/).filter(Boolean);
    const firstName = String(body.first_name ?? targetProfile?.first_name ?? legacyNameParts[0] ?? "").trim().slice(0, 80);
    const lastName = String(body.last_name ?? targetProfile?.last_name ?? legacyNameParts.slice(1).join(" ")).trim().slice(0, 100);
    const displayNameAr = String(body.display_name_ar ?? targetProfile?.display_name_ar ?? target.user.user_metadata?.display_name_ar ?? "").trim().slice(0, 120);
    const bio = String(body.bio ?? targetProfile?.bio ?? "").trim().slice(0, 1000);
    const fullName = [firstName, lastName].filter(Boolean).join(" ");
    const email = body.email === undefined ? "" : String(body.email).trim().toLowerCase();
    const password = String(body.password || "");
    if (!firstName || (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) || (password && password.length < 10)) {
      await writeAudit("admin_update_member", userId, "failed", "invalid_input");
      return reply(400, { error: "El nombre es obligatorio, el correo debe ser válido y la contraseña nueva debe tener al menos 10 caracteres." });
    }

    const profilePatch = {
      first_name: firstName,
      last_name: lastName || null,
      display_name: fullName,
      display_name_ar: displayNameAr || null,
      bio: bio || null,
      role: targetProfile?.role || target.user.app_metadata?.role || "member",
      updated_at: new Date().toISOString(),
    };
    const { error: profileUpdateError } = await adminClient.from("profiles")
      .upsert({ id: userId, ...profilePatch }, { onConflict: "id" });
    if (profileUpdateError) {
      await writeAudit("admin_update_member", userId, "failed", "profile_update_failed");
      return reply(500, { error: "No se pudieron guardar los datos del perfil: " + profileUpdateError.message });
    }

    const authPatch: { email?: string; email_confirm?: boolean; password?: string } = {};
    if (email && email !== (target.user.email || "").toLowerCase()) {
      authPatch.email = email;
      authPatch.email_confirm = true;
    }
    if (password) authPatch.password = password;
    if (Object.keys(authPatch).length) {
      const { error: authUpdateError } = await adminClient.auth.admin.updateUserById(userId, authPatch);
      if (authUpdateError) {
        if (targetProfile) {
          await adminClient.from("profiles").update({
            first_name: targetProfile.first_name,
            last_name: targetProfile.last_name,
            display_name: targetProfile.display_name,
            display_name_ar: targetProfile.display_name_ar,
            bio: targetProfile.bio,
            role: targetProfile.role,
          }).eq("id", userId);
        } else {
          await adminClient.from("profiles").delete().eq("id", userId);
        }
        await writeAudit("admin_update_member", userId, "failed", "auth_update_failed");
        return reply(400, { error: "Los datos de acceso no se pudieron actualizar. Se han restaurado los datos anteriores del perfil: " + authUpdateError.message });
      }
    }
    await writeAudit("admin_update_member", userId, "success");
    return reply(200, { ok: true, message: "Datos del miembro actualizados correctamente." });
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