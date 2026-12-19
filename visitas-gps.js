(() => {
  "use strict";

  const db = window.mezquitaSupabase;
  const section = document.getElementById("visit");

  if (!section) return;

  const style = document.createElement("style");
  style.textContent = `
    #gpsAttendancePanel .gps-actions{display:grid;gap:10px}
    #gpsAttendancePanel .gps-auto{display:flex;align-items:flex-start;gap:9px;padding:12px;border:1px solid #dce8df;border-radius:12px;background:#f6faf6;font-size:13px}
    #gpsAttendancePanel .gps-auto input{margin-top:3px;accent-color:#0a4d2c}
    #gpsAttendancePanel .gps-auto-status{font-size:12px;min-height:18px;color:#496452}
    #gpsAttendancePanel .gps-register{
      width:100%;border:0;border-radius:14px;padding:16px;
      background:#0a4d2c;color:white;font-weight:800;font-size:16px
    }
    #gpsAttendancePanel .gps-register:disabled{opacity:.55}
    #gpsAttendancePanel .gps-status{
      min-height:20px;margin:10px 0;font-size:13px;color:#66736a
    }
    #gpsAttendancePanel .gps-period{
      width:100%;padding:11px;border:1px solid #e1e8e2;
      border-radius:10px;background:white;margin:8px 0 12px
    }
    #gpsAttendancePanel .gps-history{
      padding:10px 0;border-bottom:1px solid #e1e8e2;
      display:flex;justify-content:space-between;gap:10px;font-size:13px
    }
    #gpsAttendancePanel .gps-person{
      display:flex;align-items:center;gap:10px;min-width:0;flex:1
    }
    #gpsAttendancePanel .gps-person img{
      width:38px;height:38px;object-fit:cover;border-radius:50%
    }
    #gpsAttendancePanel .gps-person strong{overflow-wrap:anywhere}
  `;
  document.head.appendChild(style);

  const panel = document.createElement("div");
  panel.id = "gpsAttendancePanel";
  panel.className = "card podium-card";
  panel.innerHTML = `
    <h3>📍 Registrar mi visita a la mezquita</h3>
    <p class="muted">
      Puedes registrar la visita manualmente o activar la asistencia automática.
      La ubicación solo se consulta dentro de los 30 minutos posteriores a cada adhan.
    </p>
    <label class="gps-auto">
      <input type="checkbox" id="gpsAutoAttendance" checked>
      <span><strong>Activar asistencia automática</strong><br>Por defecto está activada. El navegador te pedirá permiso de ubicación si hace falta. Solo funciona mientras la aplicación está abierta y visible; no hace seguimiento continuo.</span>
    </label>
    <p class="gps-auto-status" id="gpsAutoStatus" aria-live="polite"></p>
    <div class="gps-actions">
      <button type="button" class="gps-register" id="gpsRegisterButton">
        📍 Registrar mi visita
      </button>
      <p class="gps-status" id="gpsRegisterStatus" aria-live="polite"></p>
    </div>
    <h3 style="margin-top:22px">🗓️ Mis últimas visitas</h3>
    <div id="gpsVisitHistory">Cargando historial...</div>
    <p class="muted" style="margin-top:12px">
      El historial es privado. No guardamos tu ubicación exacta ni hacemos
      seguimiento continuo. El registro requiere iniciar sesión.
    </p>
  `;

  const host = section.querySelector("#gpsVisitContent") || section;
  host.append(panel);
  const $ = id => document.getElementById(id);
  const button = $("gpsRegisterButton");
  const status = $("gpsRegisterStatus");
  const historyBox = $("gpsVisitHistory");

  function message(text, isError = false) {
    status.textContent = text;
    status.style.color = isError ? "#a43b35" : "#66736a";
  }

  function emptyMessage(container, text) {
    container.replaceChildren();
    const p = document.createElement("p");
    p.className = "rank-empty";
    p.textContent = text;
    container.appendChild(p);
  }

  function addAvatar(container, url, name) {
    const person = document.createElement("div");
    person.className = "gps-person";

    if (url) {
      const img = document.createElement("img");
      img.src = url;
      img.alt = "";
      img.loading = "lazy";
      img.onerror = () => {
        img.remove();
        const fallback = document.createElement("span");
        fallback.textContent = "👤";
        person.prepend(fallback);
      };
      person.appendChild(img);
    } else {
      const fallback = document.createElement("span");
      fallback.textContent = "👤";
      person.appendChild(fallback);
    }

    const strong = document.createElement("strong");
    strong.textContent = name || "Miembro";
    person.appendChild(strong);
    container.appendChild(person);
  }

  async function getUser() {
    if (!db) throw new Error("No se encuentra la conexión con Supabase.");
    const { data, error } = await db.auth.getUser();
    if (error) throw error;
    if (!data.user) throw new Error("Inicia sesión para utilizar la asistencia.");
    return data.user;
  }

  async function loadHistory() {
    if (!db) return;

    try {
      const user = await getUser();

      const { data, error } = await db
        .from("visits")
        .select("visited_at,source")
        .eq("user_id", user.id)
        .eq("source", "gps")
        .order("visited_at", { ascending: false })
        .limit(20);

      if (error) throw error;

      historyBox.replaceChildren();

      if (!data || data.length === 0) {
        emptyMessage(historyBox, "Todavía no has registrado visitas.");
        return;
      }

      data.forEach(visit => {
        const row = document.createElement("div");
        row.className = "gps-history";

        const date = document.createElement("span");
        date.textContent = new Date(visit.visited_at).toLocaleString("es-ES", {
          dateStyle: "medium",
          timeStyle: "short"
        });

        const source = document.createElement("strong");
        source.textContent = "Visita GPS";

        row.append(date, source);
        historyBox.appendChild(row);
      });
    } catch (error) {
      console.error("Error del historial:", error);
      emptyMessage(historyBox, error.message || "No se pudo cargar el historial.");
    }
  }

  async function refreshAll() {
    if (!db?.auth) {
      emptyMessage(historyBox, "No se encuentra la conexión con Supabase.");
      button.disabled = true;
      return;
    }
    try {
      const { data, error } = await db.auth.getSession();
      if (error) throw error;
      if (!data?.session) {
        emptyMessage(historyBox, "Inicia sesión para consultar tu historial.");
        button.disabled = true;
        return;
      }
      button.disabled = false;
      await loadHistory();
    } catch (error) {
      console.warn("No se pudo verificar la sesión de asistencia:", error);
      emptyMessage(historyBox, "No se pudo verificar la sesión.");
      button.disabled = true;
    }
  }

  function registerWithGPS() {
    if (!navigator.geolocation) {
      message("Este dispositivo o navegador no permite utilizar el GPS.", true);
      return;
    }

    button.disabled = true;
    button.textContent = "Obteniendo ubicación...";
    message("Comprobando tu ubicación. Espera un momento...");

    navigator.geolocation.getCurrentPosition(async position => {
      try {
        const user = await getUser();
        const coords = position.coords;

        if (coords.accuracy > 50) {
          throw new Error(
            "La precisión GPS es de " + Math.round(coords.accuracy) +
            " metros. Necesitamos 50 metros o menos. Inténtalo en un lugar abierto."
          );
        }

        message("Verificando que estás dentro de la zona de la mezquita...");

        const { data, error } = await db.rpc("register_gps_visit", {
          p_latitude: coords.latitude,
          p_longitude: coords.longitude,
          p_accuracy_m: coords.accuracy
        });

        if (error) throw error;
        if (!data || data.success !== true) {
          throw new Error("No se ha podido confirmar el registro.");
        }

        message("¡Visita registrada correctamente! Distancia aproximada: " +
          data.distance_m + " metros.");

        await refreshAll();
      } catch (error) {
        console.error("Error al registrar visita:", error);
        message(error.message || "No se pudo registrar la visita.", true);
      } finally {
        button.disabled = false;
        button.textContent = "📍 Registrar mi visita";
      }
    }, error => {
      const errors = {
        1: "Has denegado el permiso de ubicación. Actívalo en los ajustes del navegador.",
        2: "No se pudo determinar tu ubicación. Comprueba el GPS.",
        3: "Se agotó el tiempo de espera del GPS. Inténtalo de nuevo."
      };

      message(errors[error.code] || "No se pudo obtener tu ubicación.", true);
      button.disabled = false;
      button.textContent = "📍 Registrar mi visita";
    }, {
      enableHighAccuracy: true,
      timeout: 20000,
      maximumAge: 0
    });
  }

  const autoToggle = $("gpsAutoAttendance");
  const autoStatus = $("gpsAutoStatus");
  const AUTO_KEY = "als_auto_adhan_attendance_v1";
  // Limita los intentos por franja y reintenta errores transitorios sin consultar
  // continuamente la ubicación. La base de datos sigue siendo la autoridad contra duplicados.
  const autoAttempted = new Map();
  const AUTO_MAX_ATTEMPTS = 18;
  const AUTO_RETRY_MS = 90_000;
  let autoTimer = null;

  function autoEnabled() {
    try {
      const saved = localStorage.getItem(AUTO_KEY);
      return saved === null ? true : saved === "1";
    } catch { return true; }
  }

  function locationPermissionGuided() {
    try { return localStorage.getItem("als_location_permission_guided_v1") === "1"; }
    catch { return false; }
  }

  function setAutoStatus(text, error = false) {
    autoStatus.textContent = text;
    autoStatus.style.color = error ? "#a43b35" : "#496452";
  }

  function scheduleAutoRetry(active, state, text, error = true) {
    state.nextAt = Date.now() + AUTO_RETRY_MS;
    autoAttempted.set(active.key, state);
    if (state.attempts >= AUTO_MAX_ATTEMPTS) {
      setAutoStatus(text + " Se han agotado los intentos de esta franja.", error);
      return;
    }
    setAutoStatus(text + " Volveremos a intentarlo mientras siga abierta esta franja.", error);
  }

  function currentPrayerWindow() {
    const times = window.ALS_PRAYER_TIMES || {};
    const names = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];
    const now = new Date();
    const dateKey = [now.getFullYear(), String(now.getMonth()+1).padStart(2,"0"), String(now.getDate()).padStart(2,"0")].join("-");
    for (const prayer of names) {
      const match = String(times[prayer] || "").match(/(\d{1,2}):(\d{2})/);
      if (!match) continue;
      const at = new Date(now.getFullYear(), now.getMonth(), now.getDate(), Number(match[1]), Number(match[2]), 0, 0);
      if (now >= at && now <= new Date(at.getTime() + 30 * 60_000)) {
        return { prayer, at, dateKey, key: dateKey + ":" + prayer };
      }
    }
    return null;
  }

  window.alsRequestLocationPermission = function() {
    return new Promise(resolve => {
      if (!navigator.geolocation) {
        const error = "Este dispositivo no ofrece servicios de ubicación.";
        setAutoStatus(error, true);
        resolve({ ok:false, error });
        return;
      }
      navigator.geolocation.getCurrentPosition(
        () => {
          try { localStorage.setItem("als_location_permission_guided_v1", "1"); } catch {}
          setAutoStatus("Permiso de ubicación concedido. La aplicación solo comprobará la asistencia en la franja de oración correspondiente.");
          window.dispatchEvent(new CustomEvent("als:location-permission-guided"));
          void checkAutomaticAttendance();
          resolve({ ok:true });
        },
        error => {
          const message = error.code === 1
            ? "No se concedió el permiso de ubicación. Puedes activarlo en los ajustes del dispositivo."
            : error.code === 2 ? "No se pudo determinar la ubicación. Inténtalo en un lugar abierto."
            : "El GPS tardó demasiado. Vuelve a intentarlo.";
          setAutoStatus(message, true);
          resolve({ ok:false, error:message });
        },
        { enableHighAccuracy:true, timeout:15000, maximumAge:0 }
      );
    });
  };

  async function checkAutomaticAttendance() {
    if (!autoEnabled() || document.visibilityState !== "visible" || !navigator.geolocation || !db) return;
    if (!locationPermissionGuided()) {
      setAutoStatus("La asistencia automática está preparada. Concede el permiso desde el asistente inicial o al activar esta opción.");
      return;
    }
    let user;
    try { user = await getUser(); } catch { return; }
    const active = currentPrayerWindow();
    if (!active) return;

    const state = autoAttempted.get(active.key) || {
      attempts: 0,
      nextAt: 0,
      completed: false,
      blocked: false
    };
    if (state.completed || state.blocked) return;
    if (state.attempts >= AUTO_MAX_ATTEMPTS) {
      setAutoStatus("No quedan más intentos automáticos para " + active.prayer + " en esta franja.", true);
      return;
    }
    if (Date.now() < state.nextAt) return;

    try {
      const sessionKey = "adhan:" + active.dateKey + ":" + active.prayer;
      const { data: existing, error: existingError } = await db.from("visits")
        .select("id").eq("user_id", user.id).eq("session_key", sessionKey).maybeSingle();
      if (existingError) throw existingError;
      if (existing) {
        state.completed = true;
        autoAttempted.set(active.key, state);
        setAutoStatus("Asistencia de " + active.prayer + " ya registrada. No volveremos a consultar tu ubicación en esta franja.");
        return;
      }
    } catch (error) {
      console.warn("No se pudo comprobar la asistencia automática:", error);
      scheduleAutoRetry(active, state, "No se pudo comprobar si la asistencia ya estaba registrada.");
      return;
    }

    state.attempts += 1;
    state.nextAt = Date.now() + AUTO_RETRY_MS;
    autoAttempted.set(active.key, state);
    setAutoStatus("Comprobando ubicación para " + active.prayer + " (intento " +
      state.attempts + " de " + AUTO_MAX_ATTEMPTS + ")…");

    navigator.geolocation.getCurrentPosition(async position => {
      try {
        const coords = position.coords;
        if (coords.accuracy > 50) {
          throw new Error("La precisión GPS no es suficiente (" + Math.round(coords.accuracy) + " m).");
        }
        const { data, error } = await db.rpc("register_adhan_attendance", {
          p_prayer: active.prayer,
          p_prayer_at: active.at.toISOString(),
          p_latitude: coords.latitude,
          p_longitude: coords.longitude,
          p_accuracy_m: coords.accuracy
        });
        if (error) throw error;
        if (data?.success || data?.already_registered) {
          state.completed = true;
          autoAttempted.set(active.key, state);
          setAutoStatus(data?.success
            ? "¡Asistencia de " + active.prayer + " registrada! No consultaremos tu ubicación de nuevo durante esta franja."
            : "La asistencia de " + active.prayer + " ya estaba registrada. No volveremos a consultar tu ubicación.");
          if (data?.success) await refreshAll();
          return;
        }
        scheduleAutoRetry(active, state, "No se pudo confirmar la asistencia automática.");
      } catch (error) {
        console.warn("Asistencia automática:", error);
        scheduleAutoRetry(active, state, error.message || "No se pudo registrar la asistencia automática.");
      }
    }, error => {
      if (error.code === 1) {
        state.blocked = true;
        autoAttempted.set(active.key, state);
        setAutoStatus("Permiso de ubicación denegado. Actívalo en los ajustes del navegador y vuelve a activar la asistencia automática.", true);
        return;
      }
      const errors = {
        2: "No se pudo determinar tu ubicación ahora.",
        3: "Se agotó el tiempo de espera del GPS."
      };
      scheduleAutoRetry(active, state, errors[error.code] || "No se pudo obtener la ubicación ahora.");
    }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 });
  }

  autoToggle.checked = autoEnabled();
  autoToggle.addEventListener("change", () => {
    try { localStorage.setItem(AUTO_KEY, autoToggle.checked ? "1" : "0"); } catch {}
    setAutoStatus(autoToggle.checked ? "Asistencia automática activada." : "Asistencia automática desactivada.");
    if (autoToggle.checked) {
      const active = currentPrayerWindow();
      if (active) autoAttempted.delete(active.key);
      if (!locationPermissionGuided()) void window.alsRequestLocationPermission();
      else void checkAutomaticAttendance();
    }
  });

  function startAutomaticAttendance() {
    if (autoTimer) clearInterval(autoTimer);
    autoTimer = setInterval(() => { void checkAutomaticAttendance(); }, 90_000);
    void checkAutomaticAttendance();
  }
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") void checkAutomaticAttendance();
  });
  window.addEventListener("focus", () => { void checkAutomaticAttendance(); });
  window.addEventListener("als:prayer-times-updated", () => { void checkAutomaticAttendance(); });
  startAutomaticAttendance();

  button.addEventListener("click", registerWithGPS);

  document.addEventListener("click", event => {
    const target = event.target.closest("[data-go]");
    if (target && target.dataset.go === "visit") {
      setTimeout(refreshAll, 150);
    }
  });

  if (db) {
    db.auth.onAuthStateChange(() => {
      setTimeout(() => {
        void refreshAll();
        void checkAutomaticAttendance();
      }, 100);
    });
  }

  refreshAll();
})();
