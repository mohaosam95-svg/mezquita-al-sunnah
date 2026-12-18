(() => {
  "use strict";

  if (window.__ALS_IMMEDIATE_PUSH_V2__) return;
  window.__ALS_IMMEDIATE_PUSH_V2__ = true;

  const $ = id => document.getElementById(id);
  const t = value => window.alsTranslateText ? window.alsTranslateText(value) : value;
  const sb = () => window.mezquitaSupabase;

  function el(tag, text, cls) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  }

  async function montar() {
    const host = $("als-admin-tools");
    const client = sb();

    if (!host || !client || $("als-immediate-push")) return;

    try {
      const { data: auth, error: authError } =
        await client.auth.getUser();

      if (authError || !auth?.user) return;

      const { data: profile, error: profileError } =
        await client.from("profiles")
          .select("role")
          .eq("id", auth.user.id)
          .maybeSingle();

      if (profileError) throw profileError;

      const profileAdmin = ["admin", "superadmin"].includes(profile?.role);
      const rootClaim = auth.user.app_metadata?.role === "superadmin";
      if (!profileAdmin && !rootClaim) return;

      const box = el("section");
      box.id = "als-immediate-push";
      box.className = "card";
      box.style.cssText =
        "margin:16px 0;padding:16px;border:1px solid #d9e5dc;border-radius:14px";

      box.append(
        el("h3", "📨 Enviar notificación ahora"),
        el("p",
          "Envía un aviso a los dispositivos que tengan activadas las notificaciones.",
          "muted")
      );

      const titleLabel = el("label", "Título");
      const title = el("input");
      title.className = "field";
      title.maxLength = 100;
      title.placeholder = "Título del aviso";

      const messageLabel = el("label", "Mensaje");
      const message = el("textarea");
      message.className = "field";
      message.rows = 4;
      message.maxLength = 1200;
      message.placeholder = "Escribe el mensaje";

      const audienceLabel = el("label", "Destinatarios");
      const audience = el("select");
      audience.className = "field";

      [
        ["all", "Todos los miembros"],
        ["selected", "Solo miembros seleccionados"]
      ].forEach(([value, label]) => {
        const option = el("option", label);
        option.value = value;
        audience.append(option);
      });

      const recipients = el("select");
      recipients.className = "field";
      recipients.multiple = true;
      recipients.size = 7;
      recipients.hidden = true;
      recipients.setAttribute(
        "aria-label",
        "Seleccionar miembros destinatarios"
      );

      const help = el(
        "p",
        "Elige expresamente los destinatarios antes de enviar.",
        "muted"
      );

      const status = el("p", "", "muted");
      status.setAttribute("role", "status");
      status.setAttribute("aria-live", "polite");

      const send = el("button", "Enviar notificación", "btn");
      send.type = "button";

      box.append(
        titleLabel, title,
        messageLabel, message,
        audienceLabel, audience,
        recipients, help, send, status
      );

      host.append(box);

      const { data: members, error: membersError } =
        await client.from("profiles")
          .select("id,first_name,last_name,display_name")
          .order("display_name");

      if (membersError) throw membersError;

      (members || []).forEach(member => {
        const name = [
          member.first_name,
          member.last_name
        ].filter(Boolean).join(" ") ||
          member.display_name ||
          "Miembro";

        const option = el("option", name);
        option.value = member.id;
        recipients.append(option);
      });

      audience.onchange = () => {
        const selected = audience.value === "selected";
        recipients.hidden = !selected;
        help.textContent = selected
          ? "Selecciona uno o varios miembros."
          : "El aviso se enviará a todos los miembros con dispositivos suscritos.";
      };

      send.onclick = async () => {
        const heading = title.value.trim();
        const body = message.value.trim();

        if (!heading || heading.length > 100) {
          status.textContent =
            "Escribe un título de entre 1 y 100 caracteres.";
          return;
        }

        if (!body || body.length > 1200) {
          status.textContent =
            "Escribe un mensaje de entre 1 y 1200 caracteres.";
          return;
        }

        const userIds = Array.from(recipients.selectedOptions)
          .map(option => option.value);

        if (audience.value === "selected" && !userIds.length) {
          status.textContent =
            "Selecciona al menos un miembro.";
          return;
        }

        const confirmation = audience.value === "all"
          ? "¿Enviar esta notificación a TODOS los miembros?"
          : `¿Enviar esta notificación a ${userIds.length} miembro(s)?`;

        if (!confirm(t(confirmation))) return;

        send.disabled = true;
        status.textContent = "Enviando notificación…";

        try {
          const { data, error } =
            await client.functions.invoke("push-notifications", {
              body: {
                title: heading,
                message: body,
                user_ids: audience.value === "selected"
                  ? userIds
                  : []
              }
            });

          if (error) throw error;
          if (!data?.ok) {
            throw new Error(
              data?.error || "El servidor no confirmó el envío."
            );
          }

          const sent = Number(data.sent || 0);
          const failed = Number(data.failed || 0);
          const expired = Number(data.expired || 0);
          const devices = Number(data.devices || 0);

          status.textContent =
            `Resultado: ${sent} envíos aceptados, ` +
            `${failed} fallos, ${expired} suscripciones caducadas ` +
            `y ${devices} dispositivos encontrados.`;

          if (sent > 0) {
            title.value = "";
            message.value = "";
            recipients.selectedIndex = -1;
          } else {
            status.textContent +=
              " No se ha confirmado ningún envío. Comprueba que los miembros hayan activado las notificaciones.";
          }
        } catch (error) {
          console.error("Error enviando notificación:", error);
          status.textContent =
            "No se pudo enviar: " +
            (error.message || "Error desconocido.");
        } finally {
          send.disabled = false;
        }
      };
    } catch (error) {
      console.error("Panel de envío inmediato:", error);
    }
  }

  function iniciar() {
    montar();

    const observer = new MutationObserver(() => {
      if ($("als-admin-tools") && !$("als-immediate-push")) {
        montar();
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", iniciar, {
      once: true
    });
  } else {
    iniciar();
  }
})();
