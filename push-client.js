(() => {
  "use strict";

  const VAPID_PUBLIC_KEY =
    "BGpcp_WPyitijS-M6CusLdk3OWvedFoIumrFcdQCm9zcLLuKKHA8iMzKK8nagBh3kMg1Vdz1RJDfieXFfIMLyQM";

  const button = document.getElementById("enableNotifications");
  const status = document.getElementById("notificationStatus");

  if (!button || !status) return;

  function say(message) {
    status.textContent = message;
  }

  function decodeVapidKey(value) {
    const padding = "=".repeat((4 - value.length % 4) % 4);
    const base64 = (value + padding)
      .replace(/-/g, "+")
      .replace(/_/g, "/");
    const raw = atob(base64);
    const result = new Uint8Array(raw.length);

    for (let i = 0; i < raw.length; i++) {
      result[i] = raw.charCodeAt(i);
    }

    return result;
  }

  function isIOS() {
    return /iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" &&
       navigator.maxTouchPoints > 1);
  }

  async function activatePush() {
    const originalText = button.textContent;
    button.disabled = true;
    button.textContent = "Activando…";

    try {
      if (!window.isSecureContext) {
        throw new Error("Las notificaciones requieren HTTPS.");
      }

      if (!("serviceWorker" in navigator) ||
          !("PushManager" in window) ||
          !("Notification" in window)) {
        throw new Error("Este navegador no admite notificaciones push.");
      }

      if (isIOS() &&
          !window.matchMedia("(display-mode: standalone)").matches &&
          !navigator.standalone) {
        throw new Error(
          "En iPhone, añade primero la web a la pantalla de inicio y ábrela desde su icono."
        );
      }

      const sb = window.mezquitaSupabase;
      if (!sb) throw new Error("No se ha podido conectar con Supabase.");

      const { data, error: sessionError } = await sb.auth.getSession();
      if (sessionError) throw sessionError;

      const session = data && data.session;
      if (!session) {
        throw new Error("Inicia sesión antes de activar las notificaciones.");
      }

      let permission = Notification.permission;

      if (permission !== "granted") {
        permission = await Notification.requestPermission();
      }

      if (permission !== "granted") {
        throw new Error("No se concedió permiso para las notificaciones.");
      }

      const registration = await navigator.serviceWorker.ready;
      let subscription = await registration.pushManager.getSubscription();

      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: decodeVapidKey(VAPID_PUBLIC_KEY)
        });
      }

      const subscriptionData = subscription.toJSON();
      const endpoint = subscription.endpoint;

      if (!endpoint || !subscriptionData.keys ||
          !subscriptionData.keys.p256dh ||
          !subscriptionData.keys.auth) {
        throw new Error("La suscripción del navegador no es válida.");
      }

      const { error: saveError } = await sb
        .from("push_devices")
        .upsert({
          user_id: session.user.id,
          endpoint: endpoint,
          subscription: subscriptionData,
          platform: "web",
          enabled: true,
          user_agent: navigator.userAgent.slice(0, 500),
          last_seen_at: new Date().toISOString()
        }, {
          onConflict: "endpoint"
        });

      if (saveError) throw saveError;

      say("¡Notificaciones activadas! Este móvil ya está registrado.");
      button.textContent = "Notificaciones activadas";

    } catch (error) {
      console.error("Error activando notificaciones:", error);
      say(error && error.message
        ? error.message
        : "No se pudieron activar las notificaciones.");
      button.textContent = originalText;
    } finally {
      button.disabled = false;
    }
  }

  // Reemplaza el antiguo comportamiento basado solo en temporizadores.
  button.onclick = activatePush;
})();
