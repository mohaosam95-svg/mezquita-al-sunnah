(() => {
  "use strict";
  if (window.__ALS_FIRST_RUN_SETUP__) return;
  window.__ALS_FIRST_RUN_SETUP__ = true;

  const DONE_KEY = "als_first_run_setup_user_v1";
  const $ = id => document.getElementById(id);
  const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const isStandalone = () => window.matchMedia?.("(display-mode: standalone)").matches ||
    window.navigator.standalone === true;

  let currentUserId = null;
  let panel = null;

  function status(node, message, error = false) {
    if (!node) return;
    node.textContent = message;
    node.style.color = error ? "#a43b35" : "#496452";
  }

  function closeSetup(completed = true) {
    if (completed && currentUserId) {
      try { localStorage.setItem(DONE_KEY, currentUserId); } catch {}
    }
    panel?.remove();
    panel = null;
  }

  function render(user, force = false) {
    if (!user?.id || panel || (!force && localStorage.getItem(DONE_KEY) === user.id)) return;
    currentUserId = user.id;
    panel = document.createElement("div");
    panel.id = "als-first-run-setup";
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-modal", "true");
    panel.setAttribute("aria-labelledby", "als-first-run-title");
    panel.style.cssText = "position:fixed;inset:0;z-index:1000001;background:#071c12b8;display:flex;align-items:center;justify-content:center;padding:16px;overflow:auto";
    const card = document.createElement("section");
    card.style.cssText = "width:min(100%,520px);max-height:92dvh;overflow:auto;background:#fff;border-radius:20px;padding:22px;box-shadow:0 20px 70px #0005;color:#17231b;font:15px/1.5 system-ui,sans-serif";
    const title = document.createElement("h2");
    title.id = "als-first-run-title";
    title.textContent = "Bienvenido a Masjid Al-Sunnah";
    title.style.cssText = "margin:0 0 8px;color:#0a4d2c;font-size:22px";
    const intro = document.createElement("p");
    intro.textContent = "Vamos a preparar este dispositivo una sola vez. Puedes activar los avisos y, si lo deseas, la asistencia automática por ubicación.";
    const pushTitle = document.createElement("h3");
    pushTitle.textContent = "1. Notificaciones";
    const pushText = document.createElement("p");
    pushText.textContent = "Activa los avisos de oración, anuncios y mensajes. Si Chrome ya los bloqueó, te indicaremos dónde permitirlos; al volver, pulsa de nuevo el botón y registraremos este dispositivo.";
    const pushButton = document.createElement("button");
    pushButton.type = "button";
    pushButton.textContent = "Activar notificaciones";
    pushButton.style.cssText = "width:100%;padding:12px;border:0;border-radius:11px;background:#0a4d2c;color:white;font-weight:700;margin:4px 0";
    const pushStatus = document.createElement("p");
    pushStatus.setAttribute("aria-live","polite");
    pushStatus.style.cssText = "font-size:13px;margin:4px 0 12px";
    pushButton.addEventListener("click", async () => {
      pushButton.disabled = true;
      status(pushStatus,"Solicitando permiso y registrando este dispositivo…");
      try {
        if (typeof window.activateAlsPush !== "function") throw new Error("El módulo de notificaciones todavía no está listo. Vuelve a intentarlo en unos segundos.");
        await window.activateAlsPush();
        if ("Notification" in window && Notification.permission === "granted" && window.__ALS_PUSH_SUBSCRIBED__) {
          status(pushStatus,"Notificaciones activadas. Este dispositivo se actualizará automáticamente en los próximos accesos.");
          pushButton.textContent = "Notificaciones activadas ✓";
        } else if ("Notification" in window && Notification.permission === "denied") {
          status(pushStatus,"Chrome ha bloqueado este permiso. Abre ⋮ → Configuración → Configuración de sitios → Notificaciones → Masjid Al-Sunnah → Permitir. Regresa aquí y pulsa «Activar notificaciones» otra vez. La web no puede cambiar por sí sola un permiso bloqueado.",true);
          pushButton.textContent = "He permitido el permiso — Reintentar";
        } else {
          status(pushStatus,$("notificationStatus")?.textContent || "No se ha podido confirmar el registro. Puedes volver a intentarlo desde Ajustes.",true);
        }
      } catch (error) {
        status(pushStatus,error.message || "No se pudo activar el servicio de notificaciones.",true);
      } finally { pushButton.disabled = false; }
    });

    const locationTitle = document.createElement("h3");
    locationTitle.textContent = "2. Asistencia automática por ubicación (opcional)";
    const locationText = document.createElement("p");
    locationText.textContent = "Si lo autorizas, la aplicación comprobará la ubicación únicamente dentro de los 30 minutos posteriores a cada adhan. Cuando se registre tu asistencia en esa franja, dejará de consultar tu ubicación hasta la siguiente oración. No guardamos tu ubicación exacta.";
    const locationButton = document.createElement("button");
    locationButton.type = "button";
    locationButton.textContent = "Permitir ubicación para asistencia";
    locationButton.style.cssText = "width:100%;padding:12px;border:1px solid #cbd9ce;border-radius:11px;background:#edf4ee;color:#0a4d2c;font-weight:700;margin:4px 0";
    const locationStatus = document.createElement("p");
    locationStatus.setAttribute("aria-live","polite");
    locationStatus.style.cssText = "font-size:13px;margin:4px 0 12px";
    locationButton.addEventListener("click", async () => {
      locationButton.disabled = true;
      status(locationStatus,"Solicitando permiso de ubicación…");
      try {
        if (typeof window.alsRequestLocationPermission === "function") {
          const result = await window.alsRequestLocationPermission();
          if (!result?.ok) throw new Error(result?.error || "No se concedió el permiso.");
        } else if (navigator.geolocation) {
          await new Promise((resolve,reject)=>navigator.geolocation.getCurrentPosition(resolve,reject,{enableHighAccuracy:true,timeout:15000,maximumAge:0}));
          localStorage.setItem("als_location_permission_guided_v1","1");
        } else throw new Error("Este dispositivo no ofrece servicios de ubicación.");
        status(locationStatus,"Permiso concedido. La asistencia automática queda preparada.");
        locationButton.textContent = "Ubicación autorizada ✓";
      } catch (error) {
        status(locationStatus,error.message || "No se pudo obtener el permiso.",true);
      } finally { locationButton.disabled = false; }
    });

    const installTitle = document.createElement("h3");
    installTitle.textContent = "3. Instalar en la pantalla de inicio";
    const installText = document.createElement("p");
    installText.textContent = isIOS()
      ? "En iPhone o iPad: abre la web en Safari, pulsa Compartir y elige «Añadir a pantalla de inicio». Las notificaciones web solo funcionan desde la aplicación instalada y con iOS 16.4 o posterior."
      : "En Android: utiliza «Instalar aplicación» o «Añadir a pantalla de inicio» desde el navegador. Así tendrás una ventana independiente y podrás recibir avisos push después de conceder el permiso.";
    const note = document.createElement("p");
    note.textContent = "Los permisos pertenecen al sistema operativo. Puedes rechazarlos y seguir utilizando las funciones que no los necesiten. No se activará la ubicación ni se enviarán avisos sin tu autorización.";
    note.style.cssText = "padding:11px;border-radius:10px;background:#fff7df;color:#614b16;font-size:13px";
    const finish = document.createElement("button");
    finish.type = "button";
    finish.textContent = "Finalizar configuración";
    finish.style.cssText = "width:100%;padding:13px;border:0;border-radius:11px;background:#0a4d2c;color:white;font-weight:800;margin-top:8px";
    finish.addEventListener("click",()=>closeSetup(true));
    const later = document.createElement("button");
    later.type = "button";
    later.textContent = "Ahora no";
    later.style.cssText = "display:block;width:100%;padding:10px;border:0;background:transparent;color:#53645a;margin-top:4px";
    later.addEventListener("click",()=>closeSetup(true));

    card.append(title,intro,pushTitle,pushText,pushButton,pushStatus,locationTitle,locationText,locationButton,locationStatus,installTitle,installText,note,finish,later);
    panel.append(card);
    document.body.append(panel);
    document.documentElement.lang = localStorage.getItem("alsunnah_language") || "es";
    window.dispatchEvent(new CustomEvent("als:language-changed"));
  }

  async function check(force = false) {
    const client = window.mezquitaSupabase;
    if (!client?.auth?.getUser) return;
    try {
      const {data,error} = await client.auth.getUser();
      if (error || !data?.user) return;
      render(data.user, force);
    } catch {}
  }

  function ensureReopenButton() {
    const host = $("settingsAccountCard") || $("settings");
    if (!host || $("als-reopen-first-run-setup")) return;
    const button = document.createElement("button");
    button.id = "als-reopen-first-run-setup";
    button.type = "button";
    button.textContent = "Revisar permisos y configuración inicial";
    button.style.cssText = "width:100%;padding:11px;border:1px solid #cbd9ce;border-radius:10px;background:#edf4ee;color:#0a4d2c;font-weight:700;margin:8px 0";
    button.addEventListener("click",()=>void check(true));
    host.append(button);
  }

  document.addEventListener("DOMContentLoaded",ensureReopenButton,{once:true});
  window.addEventListener("load",ensureReopenButton,{once:true});

  const client = window.mezquitaSupabase;
  client?.auth?.onAuthStateChange((event,session)=>{
    if (event === "SIGNED_OUT" || !session) {
      panel?.remove(); panel=null; currentUserId=null;
      return;
    }
    if (session?.user) setTimeout(()=>render(session.user),500);
  });
  setTimeout(check,1200);
})();