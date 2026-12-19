(() => {
  "use strict";

  if (window.__ALS_PRAYER_PUSH_SETTINGS__) return;
  window.__ALS_PRAYER_PUSH_SETTINGS__ = true;

  const $ = id => document.getElementById(id);
  const client = () => window.mezquitaSupabase;
  const USER_KEY = "als_prayer_settings_user_id";
  let saveTimer = null;
  let saveQueue = Promise.resolve();
  let applying = false;

  function status(message, isError = false) {
    const target = $("locationStatus") || $("notificationStatus");
    if (!target) return;
    target.textContent = message;
    target.style.color = isError ? "#a43b35" : "";
  }

  function updateDependentVisibility() {
    const active=$("preAlert")?.checked===true||$("onTimeAlert")?.checked===true;
    const label=document.querySelector('label[for="voice"]');
    const voice=$("voice");
    const note=voice?.nextElementSibling;
    [label,voice,note].filter(Boolean).forEach(node=>{node.hidden=!active;});
  }

  function currentValues() {
    const latitude = Number($("lat")?.value);
    const longitude = Number($("lon")?.value);
    if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90 ||
        !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
      throw new Error("La latitud o longitud no es válida.");
    }

    const preAlert = $("preAlert")?.checked !== false;
    const onTimeAlert = $("onTimeAlert")?.checked !== false;
    const voice = ["mishary_dubai", "ahmad_alnafees", "hafiz_mustafa", "mishary_alafasy", "mansour_zahrani", "ahmed_al_imadi", "majed_al_hamathani", "mokhtar_hadj_slimane", "nasser_al_qatami", "aaqib_azeez", "silent"].includes($("voice")?.value)
      ? $("voice").value : "mishary_dubai";

    return {
      city: String($("city")?.value || "Valdepeñas").trim().slice(0, 120) || "Valdepeñas",
      latitude,
      longitude,
      method: Number($("method")?.value || 3),
      school: Number($("asr")?.value || 0),
      pre_alert: preAlert,
      on_time_alert: onTimeAlert,
      voice,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/Madrid",
      enabled: preAlert || onTimeAlert
    };
  }

  function saveLocal(values) {
    try {
      localStorage.setItem("masjid_location", JSON.stringify({
        city: values.city,
        lat: values.latitude,
        lon: values.longitude,
        method: String(values.method),
        asr: String(values.school)
      }));
      const key = "als_app_settings";
      const stored = JSON.parse(localStorage.getItem(key) || "{}");
      Object.assign(stored, {
        city: values.city,
        lat: String(values.latitude),
        lon: String(values.longitude),
        method: String(values.method),
        asr: String(values.school),
        preAlert: values.pre_alert,
        onTimeAlert: values.on_time_alert,
        voice: values.voice
      });
      localStorage.setItem(key, JSON.stringify(stored));
    } catch (error) {
      console.warn("No se pudieron guardar localmente las preferencias de oración:", error);
    }
  }

  function applySettings(row) {
    applying = true;
    if ($("city")) $("city").value = row.city || "Valdepeñas";
    if ($("lat")) $("lat").value = String(row.latitude ?? 38.7621);
    if ($("lon")) $("lon").value = String(row.longitude ?? -3.3848);
    if ($("method")) $("method").value = String(row.method ?? 3);
    if ($("asr")) $("asr").value = String(row.school ?? 0);
    if ($("preAlert")) $("preAlert").checked = row.pre_alert !== false;
    if ($("onTimeAlert")) $("onTimeAlert").checked = row.on_time_alert !== false;
    if ($("voice")) {
      const legacyVoice = { official: "mishary_dubai", voice1: "ahmad_alnafees", voice2: "hafiz_mustafa" };
      const savedVoice = legacyVoice[row.voice] || row.voice;
      $("voice").value = ["mishary_dubai", "ahmad_alnafees", "hafiz_mustafa", "mishary_alafasy", "mansour_zahrani", "ahmed_al_imadi", "majed_al_hamathani", "mokhtar_hadj_slimane", "nasser_al_qatami", "aaqib_azeez", "silent"].includes(savedVoice)
        ? savedVoice : "mishary_dubai";
    }

    updateDependentVisibility();
    const values = currentValues();
    saveLocal(values);
    applying = false;

    if (typeof window.loadPrayerTimes === "function") {
      void window.loadPrayerTimes();
    }
  }

  async function saveSettings() {
    const sb = client();
    if (!sb || applying) return;

    const { data: auth, error: authError } = await sb.auth.getUser();
    if (authError) throw authError;
    if (!auth?.user) return;

    const values = currentValues();
    const { error } = await sb.from("prayer_notification_settings").upsert({
      user_id: auth.user.id,
      ...values,
      updated_at: new Date().toISOString()
    }, { onConflict: "user_id" });

    if (error) throw error;
    localStorage.setItem(USER_KEY, auth.user.id);
    saveLocal(values);
    status("Preferencias de oración sincronizadas con tu cuenta.");
  }

  function scheduleSave() {
    if (applying) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      saveQueue = saveQueue
        .then(saveSettings)
        .catch(error => {
          console.error("No se pudieron sincronizar las preferencias de oración:", error);
          status(error.message || "No se pudieron guardar las preferencias.", true);
        });
    }, 450);
  }

  async function loadSettings() {
    const sb = client();
    if (!sb) return;

    try {
      const { data: auth, error: authError } = await sb.auth.getUser();
      if (authError) throw authError;
      if (!auth?.user) return;

      const { data: row, error } = await sb.from("prayer_notification_settings")
        .select("city,latitude,longitude,method,school,pre_alert,on_time_alert,voice,timezone,enabled")
        .eq("user_id", auth.user.id)
        .maybeSingle();
      if (error) throw error;

      if (row) {
        applySettings(row);
        localStorage.setItem(USER_KEY, auth.user.id);
        status("Preferencias de oración cargadas desde tu cuenta.");
      } else if (localStorage.getItem(USER_KEY) === auth.user.id) {
        await saveSettings();
      } else {
        applySettings({
          city: "Valdepeñas",
          latitude: 38.7621,
          longitude: -3.3848,
          method: 3,
          school: 0,
          pre_alert: true,
          on_time_alert: true,
          voice: "mishary_dubai",
          timezone: "Europe/Madrid"
        });
        await saveSettings();
      }
    } catch (error) {
      console.error("Error cargando preferencias de oración:", error);
      status(error.message || "No se pudieron cargar las preferencias de oración.", true);
    }
  }

  ["city", "lat", "lon", "method", "asr", "preAlert", "onTimeAlert", "voice"]
    .forEach(id => $(id)?.addEventListener("change", scheduleSave));
  $("preAlert")?.addEventListener("change",updateDependentVisibility);
  $("onTimeAlert")?.addEventListener("change",updateDependentVisibility);
  updateDependentVisibility();

  $("saveLocation")?.addEventListener("click", () => setTimeout(scheduleSave, 0));

  const sb = client();
  if (sb?.auth?.onAuthStateChange) {
    sb.auth.onAuthStateChange((event, session) => {
      if ((event === "SIGNED_IN" || event === "INITIAL_SESSION") && session) {
        setTimeout(() => void loadSettings(), 0);
      }
    });
  }

  setTimeout(() => void loadSettings(), 800);
})();
