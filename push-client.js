(() => {
  "use strict";

  const VAPID_PUBLIC_KEY =
    "BGpcp_WPyitijS-M6CusLdk3OWvedFoIumrFcdQCm9zcLLuKKHA8iMzKK8nagBh3kMg1Vdz1RJDfieXFfIMLyQM";

  const button = document.getElementById("enableNotifications");
  const status = document.getElementById("notificationStatus");

  if (!button || !status) return;

  function normalizedDeviceLanguage() {
    const value = (navigator.languages?.[0] || navigator.language || "es").toLowerCase();
    return value.startsWith("ar") ? "ar" : value.startsWith("en") ? "en" : "es";
  }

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

      // Solicita el permiso antes de cualquier operación asíncrona para conservar
      // el gesto explícito del usuario, requisito de Safari/iOS y navegadores modernos.
      let permission = Notification.permission;
      if (permission === "denied") {
        throw new Error(
          "El navegador ya tiene bloqueadas las notificaciones de Masjid Al-Sunnah. No podemos cambiar ese permiso desde la web. En Android, abre Chrome → ⋮ → Configuración → Configuración de sitios → Notificaciones → Masjid Al-Sunnah → Permitir. Si usas otro navegador, abre los permisos del sitio y cambia Notificaciones a Permitir. Después vuelve aquí y pulsa Activar notificaciones."
        );
      }
      if (permission === "default") permission = await Notification.requestPermission();
      if (permission !== "granted") {
        throw new Error(
          "No se ha concedido el permiso en la ventana del navegador. Elige «Permitir» para recibir avisos. Si no aparece la ventana, revisa los permisos de notificaciones de este sitio en el navegador."
        );
      }

      const sb = window.mezquitaSupabase;
      if (!sb) throw new Error("No se ha podido conectar con Supabase.");
      const { data, error: sessionError } = await sb.auth.getSession();
      if (sessionError) throw sessionError;
      const session = data && data.session;
      if (!session) throw new Error("Inicia sesión antes de activar las notificaciones.");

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
          last_seen_at: new Date().toISOString(),
          device_language: normalizedDeviceLanguage()
        }, {
          onConflict: "endpoint"
        });

      if (saveError) throw saveError;

      window.__ALS_PUSH_SUBSCRIBED__ = true;
      window.dispatchEvent(new CustomEvent("als:push-subscription-changed"));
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

  async function syncExistingSubscription() {
    try {
      const sb = window.mezquitaSupabase;
      if (!sb || !("serviceWorker" in navigator) || !("PushManager" in window)) return;
      const { data, error } = await sb.auth.getSession();
      if (error || !data?.session) return;
      if (!("Notification" in window)) return;
      if (isIOS() && !window.matchMedia("(display-mode: standalone)").matches && !navigator.standalone) {
        button.textContent = "Añadir a pantalla de inicio para activar avisos";
        say("En iPhone, instala primero la aplicación desde Safari: Compartir → Añadir a pantalla de inicio.");
        return;
      }
      const registration = await navigator.serviceWorker.ready;
      let subscription = await registration.pushManager.getSubscription();
      if (!subscription && Notification.permission === "granted") {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: decodeVapidKey(VAPID_PUBLIC_KEY)
        });
      }
      if (!subscription) {
        button.textContent = "Activar notificaciones en este dispositivo";
        if (Notification.permission === "denied") {
          say("Las notificaciones están bloqueadas para esta web. Permítelas en los ajustes del navegador o del dispositivo.", true);
        } else {
          say("Al activar los avisos una vez, este dispositivo quedará registrado y se sincronizará automáticamente en los próximos accesos.");
        }
        return;
      }

      const { error: saveError } = await sb.from("push_devices").upsert({
        user_id: data.session.user.id,
        endpoint: subscription.endpoint,
        subscription: subscription.toJSON(),
        platform: "web",
        enabled: true,
        user_agent: navigator.userAgent.slice(0, 500),
        last_seen_at: new Date().toISOString(),
        device_language: normalizedDeviceLanguage()
      }, { onConflict: "endpoint" });
      if (saveError) throw saveError;

      window.__ALS_PUSH_SUBSCRIBED__ = true;
      button.textContent = "Notificaciones activadas";
      say("Este dispositivo ya tiene las notificaciones activadas.");
      window.dispatchEvent(new CustomEvent("als:push-subscription-changed"));
    } catch (error) {
      console.warn("No se pudo actualizar la suscripción push:", error);
      say(error?.message || "No se pudo registrar este dispositivo. Vuelve a activar las notificaciones.", true);
    }
  }

  window.disableAlsPushForCurrentUser = async function() {
    try {
      const sb = window.mezquitaSupabase;
      if (!sb || !("serviceWorker" in navigator)) return;
      const { data } = await sb.auth.getSession();
      const session = data?.session;
      if (!session) return;
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();
      if (!subscription) return;
      const { error } = await sb.from("push_devices")
        .delete()
        .eq("user_id", session.user.id)
        .eq("endpoint", subscription.endpoint);
      if (error) throw error;
    } catch (error) {
      console.warn("No se pudo desactivar la suscripción antes del cierre de sesión:", error);
    } finally {
      window.__ALS_PUSH_SUBSCRIBED__ = false;
      window.dispatchEvent(new CustomEvent("als:push-subscription-changed"));
    }
  };

  const authClient = window.mezquitaSupabase;
  authClient?.auth?.onAuthStateChange((event, session) => {
    if ((event === "SIGNED_IN" || event === "INITIAL_SESSION") && session) {
      setTimeout(() => void syncExistingSubscription(), 0);
    }
  });
  setTimeout(() => void syncExistingSubscription(), 900);

  // Reemplaza el antiguo comportamiento basado solo en temporizadores.
  window.activateAlsPush = activatePush;
  button.onclick = activatePush;
})();
