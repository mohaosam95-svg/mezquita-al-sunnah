(() => {
  "use strict";

  const sb = window.mezquitaSupabase;
  if (!sb) {
    console.error("No se encontró la conexión de Supabase.");
    return;
  }

  const $ = id => document.getElementById(id);
  const MADRID = "Europe/Madrid";
  const PERIOD_KEY = "alsunnah_podium_period";
  const TASBIH_QUEUE = "alsunnah_tasbih_pending";
  const PRAYER_QUEUE = "alsunnah_prayers_pending";

  let period = localStorage.getItem(PERIOD_KEY) || "all";
  let syncingTasbih = false;
  let syncingPrayers = false;

  function madridDate() {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: MADRID,
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    }).formatToParts(new Date());

    const get = type => parts.find(p => p.type === type).value;
    return `${get("year")}-${get("month")}-${get("day")}`;
  }

  function getQueue(key) {
    try {
      return JSON.parse(localStorage.getItem(key) || "[]");
    } catch {
      return [];
    }
  }

  function setQueue(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  function newId() {
    return crypto.randomUUID
      ? crypto.randomUUID()
      : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, c => {
          const r = Math.random() * 16 | 0;
          return (c === "x" ? r : (r & 3 | 8)).toString(16);
        });
  }

  async function hasSession() {
    const { data } = await sb.auth.getSession();
    return !!data.session;
  }

  // Cada toque y cada deshacer tiene un identificador único.
  // Si se reintenta, Supabase no vuelve a sumar el mismo evento.
  async function flushTasbih() {
    if (syncingTasbih || !(await hasSession())) return;
    syncingTasbih = true;

    try {
      let queue = getQueue(TASBIH_QUEUE);

      while (queue.length) {
        const event = queue[0];

        const { error } = await sb.rpc("record_tasbih_event_for_date", {
          p_event_id: event.id,
          p_delta: event.delta,
          p_dhikr: event.dhikr,
          p_activity_date: event.date || madridDate()
        });

        if (error) {
          console.error("Tasbih pendiente de sincronizar:", error.message);
          break;
        }

        queue.shift();
        setQueue(TASBIH_QUEUE, queue);
      }
    } finally {
      syncingTasbih = false;
      refreshPodiums();
    }
  }

  function queueTasbih(delta, dhikrOverride) {
    if (delta !== 1 && delta !== -1) return false;
    const queue = getQueue(TASBIH_QUEUE);
    const dhikr = String(
      dhikrOverride || $("gDhikr")?.value || $("dhikr")?.value || "Dhikr"
    ).slice(0, 160);
    queue.push({ id: newId(), delta, dhikr, date: madridDate() });
    setQueue(TASBIH_QUEUE, queue);
    void flushTasbih();
    return true;
  }

  window.queueAlsTasbihEvent = (delta, dhikr) => queueTasbih(delta, dhikr);

  // Los rezos se guardan por usuario, fecha y oración.
  // Cambiar una marca actualiza el registro, no crea otro.
  async function flushPrayers() {
    if (syncingPrayers || !(await hasSession())) return;
    syncingPrayers = true;

    try {
      let queue = getQueue(PRAYER_QUEUE);

      while (queue.length) {
        const item = queue[0];

        const { error } = await sb.rpc("record_prayer_completion", {
          p_prayer_date: item.date,
          p_prayer_name: item.name,
          p_completed: item.completed
        });

        if (error) {
          console.error("Rezo pendiente de sincronizar:", error.message);
          break;
        }

        queue.shift();
        setQueue(PRAYER_QUEUE, queue);
      }
    } finally {
      syncingPrayers = false;
      refreshPodiums();
    }
  }

  function queuePrayer(name, completed, dateOverride) {
    const date = /^\\d{4}-\\d{2}-\\d{2}$/.test(String(dateOverride || "")) ? String(dateOverride) : madridDate();
    let queue = getQueue(PRAYER_QUEUE);

    // Conserva solo el último estado de esa oración de hoy.
    queue = queue.filter(x => !(x.date === date && x.name === name));
    queue.push({ date, name, completed });

    setQueue(PRAYER_QUEUE, queue);
    void flushPrayers();
    return true;
  }

  // API compartida para que el nuevo formulario de rezos use la misma cola
  // offline que el formulario antiguo, sin duplicar escrituras RPC.
  window.queueAlsPrayerEvent = (name, completed, dateOverride) => {
    const allowed = ["fajr", "dhuhr", "asr", "maghrib", "isha"];
    const normalized = String(name || "").toLowerCase();
    if (!allowed.includes(normalized) || typeof completed !== "boolean") return false;
    return queuePrayer(normalized, completed, dateOverride);
  };

  function confirmPrayerFromNotification() {
    const params = new URLSearchParams(location.search);
    const prayer = String(params.get("confirmPrayer") || "").toLowerCase();
    const date = params.get("date") || "";
    const allowed = ["fajr","dhuhr","asr","maghrib","isha"];
    if (!allowed.includes(prayer) || !/^\\d{4}-\\d{2}-\\d{2}$/.test(date)) return;
    queuePrayer(prayer, true, date);
    params.delete("confirmPrayer");
    params.delete("date");
    const query = params.toString();
    history.replaceState(null, "", location.pathname + (query ? "?" + query : "") + location.hash);
    const status = $("gPrayerStatus") || $("dailySummary");
    if (status) status.textContent = "Oración confirmada desde la notificación. El registro se sincronizará con tu cuenta.";
  }

  window.addEventListener("load", () => setTimeout(confirmPrayerFromNotification, 500), { once: true });

  function prayerNameFromLabel(input) {
    const label = input.closest("label");
    const text = (label?.querySelector("span")?.textContent ||
                  label?.textContent || "").toLowerCase();

    if (text.includes("fajr") || text.includes("al-fajr") ||
        text.includes("amanecer")) return "fajr";
    if (text.includes("dhuhr") || text.includes("duhr") ||
        text.includes("mediodía")) return "dhuhr";
    if (text.includes("asr")) return "asr";
    if (text.includes("maghrib") || text.includes("magrib")) return "maghrib";
    if (text.includes("isha") || text.includes("isha")) return "isha";

    return null;
  }

  // Captura los cambios aunque el listado se dibuje dinámicamente.
  document.addEventListener("change", event => {
    const input = event.target;

    if (!input.matches("#prayerChecklist input[type=checkbox]")) return;

    const name = prayerNameFromLabel(input);
    if (!name) {
      console.warn("No se reconoció el nombre de esta oración.");
      return;
    }

    queuePrayer(name, input.checked);
  }, true);

  // Golden sincroniza desde su controlador; aquí solo el contador clásico.
  document.addEventListener("click", event => {
    const target = event.target.closest("button");
    if (!target) return;
    if (target.id === "countBtn") queueTasbih(1);
    if (target.id === "undoBtn") queueTasbih(-1);
  }, true);

  function createPeriodSelector() {
    const section = $("podiums");
    if (!section || $("podiumPeriod")) return;

    const selector = document.createElement("div");
    selector.className = "card";
    selector.innerHTML = `
      <h3>📅 Periodo de clasificación</h3>
      <select id="podiumPeriod" class="field" aria-label="Periodo del podio">
        <option value="all">Siempre</option>
        <option value="month">Este mes</option>
        <option value="today">Hoy</option>
      </select>
      <p class="muted">Los puestos se calculan automáticamente según los registros sincronizados.</p>
    `;

    const back = section.querySelector(".back");
    if (back) back.after(selector);
    else section.prepend(selector);

    $("podiumPeriod").value = period;

    $("podiumPeriod").addEventListener("change", event => {
      period = event.target.value;
      localStorage.setItem(PERIOD_KEY, period);
      refreshPodiums();
    });
  }

  function ensureQuranPodium() {
    const section = $("podiums");
    if (!section || $("quranPodium")) return;

    const card = document.createElement("div");
    card.className = "card podium-card";
    card.innerHTML = `
      <h3>📖 Podio de lectura del Corán</h3>
      <p class="muted podium-intro">Aleyas registradas como leídas.</p>
      <div id="quranPodium" class="rank-list"></div>
    `;

    section.append(card);
  }

  function drawPodium(id, rows, unit) {
    const box = $(id);
    if (!box) return;

    box.replaceChildren();

    if (!rows || !rows.length) {
      const empty = document.createElement("div");
      empty.className = "rank-empty";
      empty.textContent = "Todavía no hay registros para este periodo.";
      box.append(empty);
      return;
    }

    rows.forEach((member, index) => {
      const row = document.createElement("div");
      row.className = "rank-row" +
        (index === 0 ? " first" : index === 1 ? " second" :
         index === 2 ? " third" : "");

      const position = document.createElement("div");
      position.className = "rank-number";
      position.textContent = member.rank_position || index + 1;

      const person = document.createElement("div");
      person.className = "rank-person";

      const name = document.createElement("strong");
      name.textContent =
        (member.display_name || "Miembro") +
        (index === 0 ? " 👑" : index === 1 ? " 🥈" :
         index === 2 ? " 🥉" : "");

      const subtitle = document.createElement("small");
      subtitle.textContent =
        index === 0 ? "Primer puesto" :
        index === 1 ? "Segundo puesto" :
        index === 2 ? "Tercer puesto" : "Participante";

      person.append(name, subtitle);

      if (member.avatar_url) {
        const img = document.createElement("img");
        img.src = member.avatar_url;
        img.alt = "";
        img.style.cssText =
          "width:42px;height:42px;border-radius:50%;object-fit:cover";
        row.append(img);
      }

      const score = document.createElement("span");
      score.className = "rank-score";

      const amount =
        member.visit_count ??
        member.completed_prayers ??
        member.repetitions ??
        member.ayah_count ??
        0;

      score.textContent = `${Number(amount)} ${unit}`;

      row.append(position, person, score);
      box.append(row);
    });
  }

  const refreshPodiums = () => {
    window.dispatchEvent(new CustomEvent("als:podiums-refresh"));
  };

async function refreshPodiumsLegacy() {
    if (!document.getElementById("podiums")) return;

    createPeriodSelector();
    ensureQuranPodium();

    if (!(await hasSession())) {
      ["attendancePodium", "prayerPodium",
       "tasbihPodium", "quranPodium"].forEach(id => {
        const box = $(id);
        if (box) box.textContent = "Inicia sesión para consultar la clasificación.";
      });
      return;
    }

    const calls = [
      ["attendancePodium", "get_attendance_podium", "visitas", "visit_count"],
      ["prayerPodium", "get_prayer_podium", "rezos", "completed_prayers"],
      ["tasbihPodium", "get_tasbih_podium", "repeticiones", "repetitions"],
      ["quranPodium", "get_quran_podium", "aleyas", "ayah_count"]
    ];

    await Promise.all(calls.map(async ([id, rpc, unit]) => {
      const box = $(id);
      if (box) box.textContent = "Cargando clasificación...";

      const { data, error } = await sb.rpc(rpc, {
        p_period: period
      });

      if (error) {
        console.error(`Error en ${rpc}:`, error.message);
        if (box) box.textContent = "No se pudo cargar este podio.";
        return;
      }

      drawPodium(id, data || [], unit);
    }));
  }

  // Sincroniza las marcas que ya estaban guardadas localmente hoy.
  function syncExistingPrayerMarks() {
    document.querySelectorAll(
      "#prayerChecklist input[type=checkbox]:checked"
    ).forEach(input => {
      const name = prayerNameFromLabel(input);
      if (name) queuePrayer(name, true);
    });
  }

  document.addEventListener("click", event => {
    const classicTasbih = event.target.closest("#countBtn, #undoBtn");
    if (classicTasbih) {
      queueTasbih(classicTasbih.id === "countBtn" ? 1 : -1);
    }

    const target = event.target.closest("[data-go]");
    if (!target) return;

    if (target.dataset.go === "podiums") {
      setTimeout(refreshPodiums, 150);
    }

    if (target.dataset.go === "prayers") {
      setTimeout(syncExistingPrayerMarks, 250);
    }
  });

  window.addEventListener("online", () => {
    flushTasbih();
    flushPrayers();
  });

  sb.auth.onAuthStateChange(() => {
    setTimeout(() => {
      flushTasbih();
      flushPrayers();
      refreshPodiums();
    }, 300);
  });

  createPeriodSelector();
  ensureQuranPodium();
  flushTasbih();
  flushPrayers();

  // Si se abre directamente la pantalla de podios.
  if ($("podiums")?.classList.contains("show") ||
      $("podiums")?.classList.contains("active")) {
    refreshPodiums();
  }

  console.log("Podios sincronizados: asistencia, rezos, Tasbih y Corán.");
})();
