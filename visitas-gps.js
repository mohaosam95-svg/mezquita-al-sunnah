(() => {
  "use strict";

  const db = window.mezquitaSupabase;
  const section = document.getElementById("podiums");

  if (!section) return;

  const style = document.createElement("style");
  style.textContent = `
    #gpsAttendancePanel .gps-actions{display:grid;gap:10px}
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
      Pulsa el botón al llegar. La ubicación solo se consulta en ese momento.
      Se necesita una precisión GPS de 50 metros o mejor.
    </p>
    <div class="gps-actions">
      <button type="button" class="gps-register" id="gpsRegisterButton">
        📍 Registrar mi visita
      </button>
      <p class="gps-status" id="gpsRegisterStatus" aria-live="polite"></p>
    </div>
    <h3>🏆 Podio de asistencia</h3>
    <label for="gpsPodiumPeriod">Periodo de clasificación</label>
    <select class="gps-period" id="gpsPodiumPeriod">
      <option value="week">Esta semana</option>
      <option value="month">Este mes</option>
      <option value="all">Clasificación general</option>
    </select>
    <div id="gpsPodiumList" class="rank-list">Cargando clasificación...</div>
    <h3 style="margin-top:22px">🗓️ Mis últimas visitas</h3>
    <div id="gpsVisitHistory">Cargando historial...</div>
    <p class="muted" style="margin-top:12px">
      El historial es privado. No guardamos tu ubicación exacta ni hacemos
      seguimiento continuo. El registro requiere iniciar sesión.
    </p>
  `;

  const back = section.querySelector(".back");
  if (back) back.insertAdjacentElement("afterend", panel);
  else section.prepend(panel);

  // Oculta el antiguo podio local para no confundirlo con el conectado.
  const oldPodium = document.getElementById("attendancePodium");
  if (oldPodium) {
    const oldCard = oldPodium.closest(".podium-card");
    if (oldCard) oldCard.hidden = true;
  }

  const $ = id => document.getElementById(id);
  const button = $("gpsRegisterButton");
  const status = $("gpsRegisterStatus");
  const podiumList = $("gpsPodiumList");
  const historyBox = $("gpsVisitHistory");
  const periodSelect = $("gpsPodiumPeriod");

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

  async function loadPodium() {
    if (!db) {
      emptyMessage(podiumList, "No se encuentra la conexión con Supabase.");
      return;
    }

    podiumList.textContent = "Comprobando sesión…";

    // Este método también puede invocarse desde el selector de periodo.
    // Verificar aquí evita que una llamada directa adelante a refreshAll().
    const { data: authData, error: authError } = await db.auth.getSession();
    if (authError) {
      console.warn("No se pudo verificar la sesión antes del podio:", authError);
      emptyMessage(podiumList, "No se pudo comprobar la sesión. Vuelve a intentarlo.");
      return;
    }
    if (!authData?.session?.user) {
      emptyMessage(podiumList, "Inicia sesión para consultar el podio de asistencia.");
      return;
    }

    podiumList.textContent = "Cargando clasificación…";

    const { data, error } = await db.rpc("get_attendance_podium", {
      p_period: periodSelect.value
    });

    if (error) {
      console.error("Error del podio GPS:", error);
      emptyMessage(podiumList, "No se pudo cargar el podio: " + error.message);
      return;
    }

    podiumList.replaceChildren();

    if (!data || data.length === 0) {
      emptyMessage(podiumList, "Todavía no hay visitas registradas en este periodo.");
      return;
    }

    data.forEach(item => {
      const row = document.createElement("div");
      row.className = "rank-row" + (Number(item.rank_position) === 1 ? " first" : Number(item.rank_position) === 2 ? " second" : Number(item.rank_position) === 3 ? " third" : "");

      const number = document.createElement("div");
      number.className = "rank-number";
      number.textContent = String(item.rank_position);

      addAvatar(row, item.avatar_url, item.display_name);

      const score = document.createElement("span");
      score.className = "rank-score";
      score.textContent = `${item.visit_count} visitas`;

      row.prepend(number);
      row.appendChild(score);
      podiumList.appendChild(row);
    });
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
      emptyMessage(podiumList, "No se encuentra la conexión con Supabase.");
      emptyMessage(historyBox, "No se encuentra la conexión con Supabase.");
      button.disabled = true;
      return;
    }

    try {
      const { data, error } = await db.auth.getSession();
      if (error) throw error;
      if (!data?.session) {
        emptyMessage(podiumList, "Inicia sesión para consultar el podio de asistencia.");
        emptyMessage(historyBox, "Inicia sesión para consultar tu historial.");
        button.disabled = true;
        return;
      }
      button.disabled = false;
      await Promise.all([loadPodium(), loadHistory()]);
    } catch (error) {
      console.warn("No se pudo verificar la sesión de asistencia:", error);
      emptyMessage(podiumList, "No se pudo verificar la sesión.");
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

  button.addEventListener("click", registerWithGPS);
  periodSelect.addEventListener("change", loadPodium);

  document.addEventListener("click", event => {
    const target = event.target.closest("[data-go]");
    if (target && target.dataset.go === "podiums") {
      setTimeout(refreshAll, 150);
    }
  });

  if (db) {
    db.auth.onAuthStateChange(() => {
      setTimeout(refreshAll, 100);
    });
  }

  refreshAll();
})();
