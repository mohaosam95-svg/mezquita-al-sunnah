(() => {
  "use strict";
  if (window.__ALS_ADMIN_TOOLS__) return;
  window.__ALS_ADMIN_TOOLS__ = true;

  const $ = id => document.getElementById(id);
  const db = () => window.mezquitaSupabase;
  const endpoint = "https://faqfipofrexhbyhycjfq.supabase.co/functions/v1/admin-account-management";
  const deleteEndpoint = "https://faqfipofrexhbyhycjfq.supabase.co/functions/v1/admin-delete-member";

  const make = (tag, text, cls) => {
    const el = document.createElement(tag);
    if (text !== undefined) el.textContent = text;
    if (cls) el.className = cls;
    return el;
  };

  async function context() {
    const client = db();
    if (!client) throw Error("Supabase todavía no está disponible.");
    const { data, error } = await client.auth.getUser();
    if (error || !data.user) throw Error("Inicia sesión primero.");

    const role = data.user.app_metadata?.role;
    const { data: profile, error: profileError } = await client
      .from("profiles").select("role").eq("id", data.user.id).single();

    if (profileError) throw profileError;
    const profileRole = profile.role;
    const admin = role === "superadmin" ||
      ["admin", "superadmin"].includes(profileRole);
    const superadmin = role === "superadmin" || profileRole === "superadmin";

    if (!admin) throw Error("Esta sección está reservada a administradores.");
    return { client, user: data.user, superadmin };
  }

  async function accountRequest(token, action, extra = {}) {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + token,
        "apikey": "sb_publishable_ZWcnDolwodCyaJ6hm7EuqQ_Y3HMJcJf"
      },
      body: JSON.stringify({ action, ...extra })
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw Error(result.error || result.message || "Error de administración.");
    return result;
  }

  async function init() {
    if (window.__ALS_ADMIN_TOOLS_INIT_PROMISE__) return window.__ALS_ADMIN_TOOLS_INIT_PROMISE__;
    const task = initOnce();
    window.__ALS_ADMIN_TOOLS_INIT_PROMISE__ = task;
    try { return await task; }
    finally {
      if (window.__ALS_ADMIN_TOOLS_INIT_PROMISE__ === task)
        window.__ALS_ADMIN_TOOLS_INIT_PROMISE__ = null;
    }
  }

  async function initOnce() {
    const settings = $("settings");
    if (!settings || !db()) return;
    if ($("als-admin-tools")) return;

    let ctx;
    try {
      ctx = await context();
    } catch (e) {
      console.info("Panel de administración:", e.message);
      return;
    }

    const panel = make("section", undefined, "card");
    panel.id = "als-admin-tools";
    panel.innerHTML = `
      <h3>🛠️ Administración de cuentas y avisos</h3>
      <div class="als-admin-section">
        <h4>👥 Cuentas de miembros</h4>
        <p>Consulta, crea y edita cuentas de miembros. Las cuentas nuevas se crean como miembros normales.</p>
        <form id="als-create-member-form" class="als-create-member-form">
          <h5>＋ Crear cuenta de miembro</h5>
          <label>Nombre</label><input id="als-create-first-name" maxlength="80" required placeholder="Nombre">
          <label>Apellidos</label><input id="als-create-last-name" maxlength="100" placeholder="Apellidos">
          <label>Nombre en árabe (opcional)</label><input id="als-create-arabic-name" maxlength="120" placeholder="الاسم">
          <label>Descripción del miembro (opcional)</label><textarea id="als-create-bio" maxlength="1000" rows="2" placeholder="Descripción breve"></textarea>
          <label>Correo electrónico</label><input id="als-create-email" type="email" required autocomplete="off" placeholder="correo@ejemplo.com">
          <label>Contraseña inicial (mínimo 10 caracteres)</label><input id="als-create-password" type="password" minlength="10" required autocomplete="new-password" placeholder="Contraseña inicial">
          <button type="submit" id="als-create-member-submit">Crear cuenta</button>
          <p class="muted">La cuenta quedará confirmada y podrá iniciar sesión con el correo y la contraseña que configures.</p>
        </form>
        <button type="button" id="als-load-accounts">Actualizar lista y editar miembros</button>
        <div id="als-accounts-status" role="status"></div>
        <div id="als-accounts-list"></div>
      </div>
      <hr>
      <div class="als-admin-section">
        <h4>🔔 Crear notificación</h4>
        <label>Título</label>
        <input id="als-notice-title" maxlength="100" placeholder="Título del aviso">
        <label>Mensaje</label>
        <textarea id="als-notice-body" maxlength="1000" rows="4" placeholder="Escribe el aviso"></textarea>
        <label>Destinatarios</label>
        <select id="als-notice-audience">
          <option value="all">Todos los miembros</option>
          <option value="selected">Miembros seleccionados</option>
        </select>
        <div id="als-notice-members" hidden></div>
        <label>Frecuencia</label>
        <select id="als-notice-repeat">
          <option value="once">Una sola vez</option>
          <option value="daily">Diaria</option>
          <option value="weekly">Semanal</option>
          <option value="monthly">Mensual</option>
          <option value="yearly">Anual</option>
        </select>
        <label>Fecha y hora de envío</label>
        <input id="als-notice-date" type="datetime-local">
        <label>Finalizar repetición (opcional)</label>
        <input id="als-notice-end" type="date">
        <div id="als-weekdays" hidden>
          <label><input type="checkbox" value="1"> Lunes</label>
          <label><input type="checkbox" value="2"> Martes</label>
          <label><input type="checkbox" value="3"> Miércoles</label>
          <label><input type="checkbox" value="4"> Jueves</label>
          <label><input type="checkbox" value="5"> Viernes</label>
          <label><input type="checkbox" value="6"> Sábado</label>
          <label><input type="checkbox" value="7"> Domingo</label>
        </div>
        <div class="actions">
          <button type="button" id="als-save-notice">Guardar programación</button>
          <button type="button" id="als-send-notice-now">Enviar ahora</button>
        </div>
        <p class="muted">Para enviar ahora, el servidor procesará el aviso en su siguiente ciclo automático.</p>
        <p id="als-notice-status" role="status"></p>
      </div>
      <hr>
      <div class="als-admin-section" id="als-prayer-audience-section">
        <h4>🕌 Destinatarios de la pregunta automática</h4>
        <p>Elige quién recibirá la pregunta que se envía 20 minutos después de cada oración. Se respetan las preferencias individuales de cada miembro.</p>
        <label>¿Quién recibe la pregunta?</label>
        <select id="als-prayer-audience">
          <option value="all">Todos los miembros</option>
          <option value="selected">Solo miembros seleccionados</option>
        </select>
        <div id="als-prayer-audience-members" hidden></div>
        <button type="button" id="als-save-prayer-audience">Guardar destinatarios</button>
        <p id="als-prayer-audience-status" role="status" aria-live="polite"></p>
      </div>
      <hr>
      <div class="als-admin-section">
        <h4>📋 Historial de notificaciones</h4>
        <button type="button" id="als-refresh-notices">Actualizar historial</button>
        <div id="als-notices-list"></div>
      </div>`;

    const style = make("style");
    style.textContent = `
      #als-admin-tools input:not([type=checkbox]),#als-admin-tools textarea,
      #als-admin-tools select{box-sizing:border-box;width:100%;padding:11px;margin:6px 0 12px;border:1px solid #ccd8ce;border-radius:9px}
      #als-admin-tools button{padding:10px 14px;margin:5px;border:0;border-radius:9px;background:#14532d;color:white}
      #als-admin-tools .als-admin-section{margin:18px 0}
      #als-admin-tools .als-row{padding:10px;margin:8px 0;border:1px solid #dce5dd;border-radius:10px}
      #als-admin-tools label{display:block;margin-top:8px}
      #als-admin-tools .als-create-member-form{padding:12px;border:1px solid #dce5dd;border-radius:12px;background:#f8fbf8;margin:12px 0}
      #als-admin-tools .als-member-edit{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:5px}
      #als-admin-tools .als-member-edit input{min-width:0}
    `;
    document.head.append(style);
    settings.append(panel);

    const status = id => $(id);
    const getToken = async () => {
      const { data, error } = await ctx.client.auth.getSession();
      if (error || !data.session) throw Error("La sesión ha caducado. Vuelve a iniciar sesión.");
      return data.session.access_token;
    };

    const createMemberForm = $("als-create-member-form");
    createMemberForm?.addEventListener("submit", async event => {
      event.preventDefault();
      const submit = $("als-create-member-submit");
      const payload = {
        first_name:$("als-create-first-name").value.trim(),
        last_name:$("als-create-last-name").value.trim(),
        display_name_ar:$("als-create-arabic-name").value.trim(),
        bio:$("als-create-bio").value.trim(),
        email:$("als-create-email").value.trim(),
        password:$("als-create-password").value
      };
      if (!payload.first_name || !payload.email || payload.password.length < 10) {
        status("als-accounts-status").textContent = "Completa nombre, correo y una contraseña de al menos 10 caracteres.";
        return;
      }
      submit.disabled = true;
      status("als-accounts-status").textContent = "Creando cuenta…";
      try {
        const result = await accountRequest(await getToken(),"create_user",payload);
        status("als-accounts-status").textContent = result.message || "Cuenta creada correctamente.";
        createMemberForm.reset();
        await loadAccounts();
      } catch (error) {
        status("als-accounts-status").textContent = error.message;
      } finally { submit.disabled = false; }
    });

    async function loadAccounts() {
      const box = $("als-accounts-list");
      const msg = status("als-accounts-status");
      box.replaceChildren();
      msg.textContent = "Cargando cuentas...";
      try {
        const result = await accountRequest(await getToken(), "list_users");
        const rawUsers = result.users || result.data?.users || [];
        const users = [...new Map(rawUsers.filter(user => user?.id).map(user => [user.id, user])).values()];
        if (!users.length) {
          msg.textContent = "No se han encontrado cuentas.";
          return;
        }
        msg.textContent = "Cuentas: " + users.length;
        users.forEach(user => {
          const row = make("div", undefined, "als-row");
          const email = make("strong", user.email || "Sin correo");
          const info = make("p", "Creada: " + (user.created_at ? new Date(user.created_at).toLocaleDateString() : "—"));
          const targetRole = String(user.role || "member").toLowerCase();
          const canEdit = user.id !== ctx.user.id && targetRole !== "superadmin" &&
            (targetRole !== "admin" || ctx.superadmin);
          if (canEdit) {
            const edit = make("div", undefined, "als-member-edit");
            const legacyNameParts = String(user.display_name || "").trim().split(/\s+/).filter(Boolean);
            const firstName = make("input"); firstName.value = user.first_name || legacyNameParts[0] || ""; firstName.placeholder = "Nombre"; firstName.maxLength = 80;
            const lastName = make("input"); lastName.value = user.last_name || legacyNameParts.slice(1).join(" "); lastName.placeholder = "Apellidos"; lastName.maxLength = 100;
            const arabicName = make("input"); arabicName.value = user.display_name_ar || ""; arabicName.placeholder = "Nombre en árabe"; arabicName.maxLength = 120;
            const bio = make("textarea"); bio.value = user.bio || ""; bio.placeholder = "Descripción breve"; bio.maxLength = 1000;
            const memberEmail = make("input"); memberEmail.value = user.email || ""; memberEmail.type = "email"; memberEmail.placeholder = "Correo";
            const newPassword = make("input"); newPassword.type = "password"; newPassword.placeholder = "Nueva contraseña (opcional)"; newPassword.minLength = 10; newPassword.autocomplete = "new-password";
            edit.append(firstName,lastName,arabicName,bio,memberEmail,newPassword);
            const saveMember = make("button", "Guardar cambios del miembro");
            saveMember.onclick = async () => {
              if (!firstName.value.trim()) { msg.textContent = "El nombre es obligatorio."; return; }
              if (newPassword.value && newPassword.value.length < 10) { msg.textContent = "La nueva contraseña debe tener al menos 10 caracteres."; return; }
              saveMember.disabled = true;
              try {
                const result = await accountRequest(await getToken(), "update_member", {
                  user_id:user.id,
                  first_name:firstName.value.trim(),
                  last_name:lastName.value.trim(),
                  display_name_ar:arabicName.value.trim(),
                  bio:bio.value.trim(),
                  email:memberEmail.value.trim(),
                  password:newPassword.value
                });
                msg.textContent = result.message || "Miembro actualizado.";
                await loadAccounts();
              } catch (error) {
                msg.textContent = error.message;
                saveMember.disabled = false;
              }
            };
            row.append(email,info,edit,saveMember);
          } else {
            row.append(email,info);
            if (targetRole === "superadmin") row.append(make("p","Cuenta protegida del administrador principal."));
            else if (targetRole === "admin") row.append(make("p","Solo el administrador principal puede editar esta cuenta."));
          }
          const reset = make("button", "Enviar cambio de contraseña");
          reset.onclick = async () => {
            reset.disabled = true;
            try {
              await accountRequest(await getToken(), "send_password_reset", {
                user_id: user.id,
                redirect_to: new URL("./", location.href).toString()
              });
              msg.textContent = "Se ha solicitado el envío del enlace de recuperación.";
            } catch (e) {
              msg.textContent = e.message;
            } finally {
              reset.disabled = false;
            }
          };
          if (canEdit) row.append(reset);

          const canDelete = user.id !== ctx.user.id &&
            targetRole !== "superadmin" &&
            (targetRole !== "admin" || ctx.superadmin);
          if (canDelete) {
            const remove = make("button", "Eliminar cuenta");
            remove.style.background = "#9b342e";
            remove.onclick = async () => {
              const label = user.email || "esta cuenta";
              if (!confirm("¿Eliminar definitivamente la cuenta de " + label + "? Esta acción no se puede deshacer.")) return;
              remove.disabled = true;
              try {
                const response = await fetch(deleteEndpoint, {
                  method: "POST",
                  headers: {
                    "Content-Type": "application/json",
                    "Authorization": "Bearer " + await getToken(),
                    "apikey": "sb_publishable_ZWcnDolwodCyaJ6hm7EuqQ_Y3HMJcJf"
                  },
                  body: JSON.stringify({ userId: user.id })
                });
                const result = await response.json().catch(() => ({}));
                if (!response.ok) throw Error(result.error || result.message || "No se pudo eliminar la cuenta.");
                msg.textContent = result.message || "Cuenta eliminada correctamente.";
                await loadAccounts();
              } catch (e) {
                msg.textContent = e.message;
                remove.disabled = false;
              }
            };
            row.append(remove);
          } else if (targetRole === "superadmin") {
            row.append(make("p", "Cuenta protegida del administrador principal."));
          } else if (targetRole === "admin" && !ctx.superadmin) {
            row.append(make("p", "Solo el administrador principal puede eliminar otra cuenta administradora."));
          }

          box.append(row);
        });
      } catch (e) {
        msg.textContent = "Error: " + e.message;
      }
    }

    async function loadMembers() {
      const box = $("als-notice-members");
      box.replaceChildren();
      const { data, error } = await ctx.client.from("profiles")
        .select("id,first_name,last_name,display_name")
        .order("first_name");
      if (error) throw error;
      const uniqueMembers = [...new Map((data || []).filter(member => member?.id).map(member => [member.id, member])).values()];
      uniqueMembers.forEach(member => {
        const name = [member.first_name, member.last_name].filter(Boolean).join(" ") ||
          member.display_name || "Miembro";
        const label = make("label");
        const check = make("input");
        check.type = "checkbox";
        check.value = member.id;
        label.append(check, document.createTextNode(" " + name));
        box.append(label);
      });
    }

    async function loadPrayerAudience() {
      const box = $("als-prayer-audience-members");
      const select = $("als-prayer-audience");
      const status = $("als-prayer-audience-status");
      const [{ data: members, error: membersError }, { data: config, error: configError }] = await Promise.all([
        ctx.client.from("profiles").select("id,first_name,last_name,display_name").order("first_name"),
        ctx.client.from("prayer_reminder_audience").select("audience,target_user_ids").eq("id", 1).maybeSingle()
      ]);
      if (membersError) throw membersError;
      if (configError) throw configError;
      const selected = new Set(config?.target_user_ids || []);
      select.value = config?.audience === "selected" ? "selected" : "all";
      box.replaceChildren();
      const uniqueMembers = [...new Map((members || []).filter(member => member?.id).map(member => [member.id, member])).values()];
      uniqueMembers.forEach(member => {
        const name = [member.first_name, member.last_name].filter(Boolean).join(" ") ||
          member.display_name || "Miembro";
        const label = make("label");
        const check = make("input");
        check.type = "checkbox";
        check.value = member.id;
        check.checked = selected.has(member.id);
        label.append(check, document.createTextNode(" " + name));
        box.append(label);
      });
      box.hidden = select.value !== "selected";
      select.onchange = () => { box.hidden = select.value !== "selected"; };
      status.textContent = "";
    }

    $("als-save-prayer-audience").onclick = async () => {
      const status = $("als-prayer-audience-status");
      const audience = $("als-prayer-audience").value;
      const targetIds = [...$("als-prayer-audience-members").querySelectorAll("input:checked")].map(input => input.value);
      if (audience === "selected" && !targetIds.length) {
        status.textContent = "Selecciona al menos un miembro.";
        return;
      }
      const button = $("als-save-prayer-audience");
      button.disabled = true;
      status.textContent = "Guardando destinatarios…";
      try {
        const { error } = await ctx.client.from("prayer_reminder_audience").upsert({
          id: 1,
          audience,
          target_user_ids: audience === "selected" ? targetIds : [],
          updated_by: ctx.user.id,
          updated_at: new Date().toISOString()
        }, { onConflict: "id" });
        if (error) throw error;
        status.textContent = "La selección se ha guardado.";
      } catch (error) {
        status.textContent = "No se pudo guardar la selección: " + error.message;
      } finally {
        button.disabled = false;
      }
    };

    $("als-notice-audience").onchange = () => {
      $("als-notice-members").hidden = $("als-notice-audience").value !== "selected";
    };
    $("als-notice-repeat").onchange = () => {
      $("als-weekdays").hidden = $("als-notice-repeat").value !== "weekly";
    };

    $("als-load-accounts").onclick = loadAccounts;

    $("als-save-notice").onclick = async () => {
      const msg = $("als-notice-status");
      const title = $("als-notice-title").value.trim();
      const body = $("als-notice-body").value.trim();
      const dateValue = $("als-notice-date").value;
      const repeat = $("als-notice-repeat").value;
      const audience = $("als-notice-audience").value;

      if (!title || !body || !dateValue) {
        msg.textContent = "Completa el título, el mensaje y la fecha.";
        return;
      }

      const scheduled = new Date(dateValue);
      if (Number.isNaN(scheduled.getTime())) {
        msg.textContent = "La fecha no es válida.";
        return;
      }

      const targetIds = [...$("als-notice-members").querySelectorAll("input:checked")]
        .map(x => x.value);
      if (audience === "selected" && !targetIds.length) {
        msg.textContent = "Selecciona al menos un miembro.";
        return;
      }

      const weekdays = [...$("als-weekdays").querySelectorAll("input:checked")]
        .map(x => Number(x.value))
        .filter(day => Number.isInteger(day) && day >= 1 && day <= 7)
        .sort((a, b) => a - b);

      const payload = {
        title, body,
        created_by: ctx.user.id,
        scheduled_at: scheduled.toISOString(),
        next_run_at: scheduled.toISOString(),
        repeat_rule: repeat,
        repeat_interval: 1,
        repeat_unit: ({ daily: "day", weekly: "week", monthly: "month", yearly: "year" })[repeat] || "day",
        day_of_month: scheduled.getDate(),
        month_of_year: scheduled.getMonth() + 1,
        timezone: "Europe/Madrid",
        audience,
        target_user_ids: audience === "selected" ? targetIds : [],
        weekdays,
        active: true,
        ends_at: $("als-notice-end").value
          ? new Date($("als-notice-end").value + "T23:59:59").toISOString()
          : null
      };

      msg.textContent = "Guardando...";
      const { error } = await ctx.client.from("admin_notifications").insert(payload);
      if (error) {
        msg.textContent = "No se pudo guardar: " + error.message;
        return;
      }
      msg.textContent = "Programación guardada. El servidor la procesará cuando llegue la fecha.";
      $("als-notice-title").value = "";
      $("als-notice-body").value = "";
      await loadHistory();
    };

    $("als-send-notice-now").onclick = () => {
      const now = new Date();
      const localNow = new Date(now.getTime() - now.getTimezoneOffset() * 60000)
        .toISOString().slice(0, 16);
      $("als-notice-date").value = localNow;
      $("als-notice-repeat").value = "once";
      $("als-notice-end").value = "";
      $("als-save-notice").click();
    };

    async function loadHistory() {
      const box = $("als-notices-list");
      box.replaceChildren();
      const { data, error } = await ctx.client.from("admin_notifications")
        .select("id,title,scheduled_at,repeat_rule,active,last_sent_at,last_error")
        .order("created_at", { ascending: false }).limit(50);
      if (error) {
        box.textContent = "No se pudo cargar el historial: " + error.message;
        return;
      }
      (data || []).forEach(item => {
        const row = make("div", undefined, "als-row");
        row.append(
          make("strong", item.title),
          make("p", "Programada: " + new Date(item.scheduled_at).toLocaleString()),
          make("p", "Frecuencia: " + item.repeat_rule + " · " + (item.active ? "Activa" : "Pausada")),
          make("p", item.last_error ? "Error: " + item.last_error : (item.last_sent_at ? "Último envío: " + new Date(item.last_sent_at).toLocaleString() : "Pendiente"))
        );
        const toggle = make("button", item.active ? "Pausar" : "Reactivar");
        toggle.onclick = async () => {
          const { error: updateError } = await ctx.client.from("admin_notifications")
            .update({ active: !item.active }).eq("id", item.id);
          if (updateError) alert(updateError.message);
          else await loadHistory();
        };
        row.append(toggle);
        box.append(row);
      });
    }

    $("als-refresh-notices").onclick = loadHistory;

    try {
      await loadMembers();
      await loadPrayerAudience();
    } catch (e) {
      $("als-notice-status").textContent = "No se pudo cargar la lista de miembros: " + e.message;
    }
    await loadHistory();
    await loadAccounts();
  }

  document.addEventListener("click", e => {
    if (e.target.closest('[data-go="settings"]')) setTimeout(init, 300);
  });
  window.addEventListener("load", () => setTimeout(init, 900));
  document.addEventListener("DOMContentLoaded", () => setTimeout(init, 900));

  const authClient = db();
  if (authClient?.auth?.onAuthStateChange) {
    authClient.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT" || !session) {
        $("als-admin-tools")?.remove();
        return;
      }
      if (event === "SIGNED_IN") setTimeout(() => void init(), 0);
    });
  }
})();
