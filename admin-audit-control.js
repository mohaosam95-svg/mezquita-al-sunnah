(() => {
  "use strict";
  if (window.__ALS_AUDIT_CONTROL__) return;
  window.__ALS_AUDIT_CONTROL__ = true;

  const $ = id => document.getElementById(id);
  const db = () => window.mezquitaSupabase;
  const text = (value, fallback = "—") =>
    typeof value === "string" && value.trim() ? value.trim() : fallback;

  let mounting = false;
  let lastRuntimeFailureAt = 0;
  function reportRuntimeFailure() {
    const now = Date.now();
    if (now - lastRuntimeFailureAt < 30000) return;
    lastRuntimeFailureAt = now;
    const client = db();
    if (!client?.functions?.invoke) return;
    void client.functions.invoke("audit-event", { body: { event: "unhandled_rejection" } })
      .catch(() => {});
  }
  window.addEventListener("unhandledrejection", reportRuntimeFailure);
  window.addEventListener("error", event => {
    if (event?.error) reportRuntimeFailure();
  });

  async function mount() {
    const settings = $("settings");
    const client = db();
    if (!settings || !client || $("als-audit-control") || mounting) return;
    mounting = true;

    try {
      const { data: auth, error: authError } = await client.auth.getUser();
      if (authError || !auth?.user) return;

      const { data: profile, error: profileError } = await client
        .from("profiles").select("role").eq("id", auth.user.id).maybeSingle();
      if (profileError) throw profileError;

      const claimRole = auth.user.app_metadata?.role;
      const role = profile?.role;
      if (claimRole !== "superadmin" && !["admin", "superadmin"].includes(role)) return;

      const panel = document.createElement("section");
      panel.id = "als-audit-control";
      panel.className = "card";
      panel.innerHTML = `
        <h3>🛡️ Centro de control y auditoría</h3>
        <p class="muted">Indicadores de la comunidad y registro de cambios confirmados en la base de datos.</p>
        <div class="als-audit-status" id="als-audit-status" role="status" aria-live="polite">Preparando el panel…</div>
        <div class="als-audit-metrics" id="als-audit-metrics"></div>
        <div class="row" style="margin:18px 0 8px;flex-wrap:wrap">
          <h4 style="margin:0">Actividad reciente</h4>
          <button type="button" class="btn secondary" id="als-audit-refresh">Actualizar</button>
        </div>
        <label for="als-audit-filter">Filtrar actividad</label>
        <select id="als-audit-filter" class="field">
          <option value="all">Todas las acciones</option>
          <option value="success">Correctas</option>
          <option value="failed">Fallidas notificadas</option>
        </select>
        <div id="als-audit-list" aria-live="polite"></div>
        <p class="muted small">Los cambios guardados se registran automáticamente. También se anotan los fallos no controlados y los intentos administrativos instrumentados; los errores gestionados internamente por módulos aún no instrumentados pueden no aparecer.</p>
      `;

      const style = document.createElement("style");
      style.textContent = `
        #als-audit-control .als-audit-metrics{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;margin:14px 0}
        #als-audit-control .als-audit-metric{border:1px solid var(--line);border-radius:12px;padding:12px;background:#f8faf8}
        #als-audit-control .als-audit-metric strong{display:block;font-size:23px;color:var(--green)}
        #als-audit-control .als-audit-metric span{font-size:12px;color:var(--muted)}
        #als-audit-control .als-audit-entry{padding:11px 0;border-bottom:1px solid var(--line)}
        #als-audit-control .als-audit-entry:last-child{border-bottom:0}
        #als-audit-control .als-audit-entry p{margin:4px 0;font-size:13px;overflow-wrap:anywhere}
        #als-audit-control .als-audit-status{font-size:13px;color:var(--muted);padding:8px 0}
        @media(min-width:520px){#als-audit-control .als-audit-metrics{grid-template-columns:repeat(3,minmax(0,1fr))}}
        @media(min-width:760px){#als-audit-control .als-audit-metrics{grid-template-columns:repeat(5,minmax(0,1fr))}}
      `;
      document.head.append(style);
      settings.append(panel);

      let entries = [];
      const status = $("als-audit-status");
      const list = $("als-audit-list");
      const metrics = $("als-audit-metrics");

      function metric(label, value) {
        const card = document.createElement("div");
        card.className = "als-audit-metric";
        const strong = document.createElement("strong");
        strong.textContent = String(value ?? "—");
        const caption = document.createElement("span");
        caption.textContent = label;
        card.append(strong, caption);
        return card;
      }

      function renderEntries() {
        list.replaceChildren();
        const filter = $("als-audit-filter").value;
        const visible = entries.filter(entry => {
          const outcome = entry.details?.status === "failed" ? "failed" : "success";
          return filter === "all" || filter === outcome;
        });
        if (!visible.length) {
          const empty = document.createElement("p");
          empty.className = "muted";
          empty.textContent = "Todavía no hay acciones registradas para este filtro.";
          list.append(empty);
          return;
        }
        visible.forEach(entry => {
          const item = document.createElement("article");
          item.className = "als-audit-entry";
          const heading = document.createElement("strong");
          const actionLabels = { db_insert: "Registro creado", db_update: "Registro actualizado", db_delete: "Registro eliminado", delete_member: "Miembro eliminado", admin_password_reset: "Restablecimiento de contraseña", admin_list_accounts: "Consulta de cuentas", client_runtime_failure: "Error no controlado en el navegador" };
          heading.textContent = actionLabels[entry.action] || text(entry.action, "Acción");
          const outcome = document.createElement("span");
          outcome.className = "badge";
          outcome.textContent = entry.details?.status === "failed" ? "Fallida" : "Correcta";
          const who = document.createElement("p");
          who.className = "muted";
          who.textContent = (entry.actor_name || (entry.actor_id ? "Miembro" : "Sistema")) +
            " · " + text(entry.target_type, "registro");
          const when = document.createElement("p");
          when.className = "muted small";
          const date = new Date(entry.created_at);
          when.textContent = Number.isNaN(date.getTime()) ? "Fecha no disponible" :
            new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(date);
          const details = document.createElement("p");
          details.textContent = text(entry.details?.operation, "") +
            (entry.details?.table ? " · " + entry.details.table : "") +
            (Array.isArray(entry.details?.changed_fields) && entry.details.changed_fields.length
              ? " · Campos: " + entry.details.changed_fields.join(", ") : "");
          item.append(heading, document.createTextNode(" "), outcome, who, when);
          if (details.textContent) item.append(details);
          list.append(item);
        });
      }

      async function countRows(table, configure) {
        let query = client.from(table).select("id", { count: "exact", head: true });
        if (configure) query = configure(query);
        const { count, error } = await query;
        if (error) throw error;
        return count ?? 0;
      }

      async function refresh() {
        const button = $("als-audit-refresh");
        button.disabled = true;
        status.textContent = "Actualizando indicadores y actividad…";
        try {
          const results = await Promise.all([
            countRows("profiles"),
            countRows("admin_logs"),
            countRows("admin_logs", query => query.contains("details", { status: "failed" })),
            countRows("visits"),
            countRows("push_devices", query => query.eq("enabled", true)),
            client.from("admin_logs")
              .select("id,actor_id,action,target_type,target_id,details,created_at")
              .order("created_at", { ascending: false }).limit(100)
          ]);
          const [members, logs, failures, visits, devices, audit] = results;
          if (audit.error) throw audit.error;
          entries = audit.data || [];

          const actorIds = [...new Set(entries.map(row => row.actor_id).filter(Boolean))];
          let names = new Map();
          if (actorIds.length) {
            const { data: actors, error } = await client.from("profiles")
              .select("id,first_name,last_name,display_name").in("id", actorIds);
            if (error) throw error;
            (actors || []).forEach(actor => {
              names.set(actor.id,
                [actor.first_name, actor.last_name].filter(Boolean).join(" ") ||
                actor.display_name || "Miembro");
            });
          }
          entries = entries.map(entry => ({ ...entry, actor_name: names.get(entry.actor_id) }));
          metrics.replaceChildren(
            metric("Miembros", members),
            metric("Acciones registradas", logs),
            metric("Fallos registrados", failures),
            metric("Registros de asistencia", visits),
            metric("Dispositivos push activos", devices)
          );
          renderEntries();
          status.textContent = "Conectado · Datos actualizados correctamente.";
        } catch (error) {
          console.error("Centro de control:", error);
          status.textContent = "No se pudo completar la consulta: " + (error.message || "Error desconocido.");
        } finally {
          button.disabled = false;
        }
      }

      $("als-audit-refresh").addEventListener("click", refresh);
      $("als-audit-filter").addEventListener("change", renderEntries);
      await refresh();
    } catch (error) {
      console.error("No se pudo iniciar el centro de control:", error);
    } finally {
      mounting = false;
    }
  }

  function start() {
    const client = db();
    void mount();
    client?.auth?.onAuthStateChange((_event, session) => {
      if (!session?.user) {
        $("als-audit-control")?.remove();
      } else if (!$("als-audit-control")) {
        void mount();
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();
