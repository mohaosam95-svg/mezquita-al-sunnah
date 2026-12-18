/* MEZQUITA AL-SUNNAH — NUEVAS SECCIONES */

(() => {
  const $ = (id) => document.getElementById(id);

  const css = document.createElement("style");
  css.textContent = `
    .g-panel{background:#fff;border-radius:22px;padding:18px;margin:12px 0;border:1px solid #e5e9e3}
    .g-title{text-align:center;color:#174c32;font-size:23px;font-weight:800}
    .g-arabic{font-family:serif;font-size:29px;text-align:center;direction:rtl;line-height:2}
    .g-muted{text-align:center;color:#718075;font-size:13px}
    .g-ring{width:min(78vw,310px);aspect-ratio:1;border-radius:50%;margin:24px auto;background:conic-gradient(#d5b65c 0%,#e8e8e0 0);padding:13px;display:grid;place-items:center;box-shadow:0 8px 25px #163c241c}
    .g-ring-inner{width:100%;height:100%;border-radius:50%;background:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;border:1px solid #eee}
    .g-count{font-size:58px;font-weight:800;color:#174c32}
    .g-tap{border:0;border-radius:50%;width:100%;height:100%;background:transparent;color:inherit}
    .g-main-btn{background:#0a4d2c;color:white;border:0;border-radius:14px;padding:14px 18px;font-weight:700;width:100%;margin-top:8px}
    .g-controls{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
    .g-controls button,.g-chip{border:1px solid #dfe7df;background:#f6f8f5;border-radius:12px;padding:10px}
    .g-list{display:grid;gap:8px}
    .g-row{display:flex;justify-content:space-between;align-items:center;padding:13px;border:1px solid #e5e9e3;border-radius:13px;background:white}
    .g-row button{border:0;background:transparent;text-align:left;width:100%;padding:5px}
    .g-ayah{font-family:serif;direction:rtl;text-align:right;font-size:25px;line-height:2.1;padding:15px;border-bottom:1px solid #e8e8e0}
    .g-ayah button{border:0;background:#f2f6f1;border-radius:20px;padding:7px;margin:4px}
    .g-field{width:100%;padding:12px;border:1px solid #dce5dc;border-radius:12px;margin:7px 0}
  `;
  document.head.append(css);

  const read = (key, fallback) => {
    try { return JSON.parse(localStorage.getItem("golden_" + key)) ?? fallback; }
    catch { return fallback; }
  };
  const save = (key, value) =>
    localStorage.setItem("golden_" + key, JSON.stringify(value));

  /* TASBIH */
  let count = read("count", 0);
  let total = read("total", 0);
  let goal = 100;
  let dhikr = "سُبْحَانَ اللَّهِ";
  let history = read("history", []);

  function tasbihScreen() {
    const section = $("tasbih");
    if (!section) return;

    section.innerHTML = `
      <button class="back" data-go="home">← Inicio</button>
      <div class="g-panel">
        <div class="g-title">📿 Tasbih Al-Sunnah</div>
        <div class="g-arabic" id="gDhikrArabic">${dhikr}</div>
        <p class="g-muted" id="gDhikrMeaning">Glorificado sea Allah</p>
        <div class="g-row">
          <span>Total acumulado</span><strong id="gTotal">${total}</strong>
        </div>
        <div class="g-row">
          <span>Repeticiones de esta vuelta</span><strong id="gRound">${count}</strong>
        </div>
        <div class="g-ring" id="gRing" style="background:conic-gradient(#d5b65c 0%,#e8e8e0 0%)">
          <div class="g-ring-inner">
            <button class="g-tap" id="gTap" aria-label="Contar dhikr">
              <div class="g-count" id="gCount">${count}</div>
              <div>TOCA PARA CONTAR</div>
            </button>
          </div>
        </div>
        <label>Objetivo</label>
        <select class="g-field" id="gGoal">
          <option value="33">33 repeticiones</option>
          <option value="34">34 repeticiones</option>
          <option value="100" selected>100 repeticiones</option>
          <option value="custom">Personalizado</option>
        </select>
        <input class="g-field" id="gCustom" type="number" min="1" placeholder="Objetivo personalizado" hidden>
        <div class="g-controls">
          <button id="gUndo">↶ Deshacer</button>
          <button id="gReset">↻ Reiniciar</button>
          <button id="gVibrate">📳 Vibración</button>
        </div>
        <label>Selecciona el dhikr</label>
        <select class="g-field" id="gDhikr">
          <option value="سُبْحَانَ اللَّهِ|Subhan Allah">سُبْحَانَ اللَّهِ — Subhan Allah</option>
          <option value="الْحَمْدُ لِلَّهِ|Alhamdulillah">الْحَمْدُ لِلَّهِ — Alhamdulillah</option>
          <option value="اللَّهُ أَكْبَرُ|Allahu Akbar">اللَّهُ أَكْبَرُ — Allahu Akbar</option>
          <option value="أَسْتَغْفِرُ اللَّهَ|Astaghfirullah">أَسْتَغْفِرُ اللَّهَ — Astaghfirullah</option>
          <option value="لَا إِلَٰهَ إِلَّا اللَّهُ|La ilaha illa Allah">لَا إِلَٰهَ إِلَّا اللَّهُ — La ilaha illa Allah</option>
        </select>
        <p class="g-muted">Tus recuentos se guardan en este dispositivo.</p>
      </div>`;

    let vibration = true;
    const update = () => {
      $("gCount").textContent = count;
      $("gRound").textContent = count;
      $("gTotal").textContent = total;
      const pct = Math.min(100, count / goal * 100);
      $("gRing").style.background =
        `conic-gradient(#d5b65c ${pct}%,#e8e8e0 ${pct}%)`;
      save("count", count);
      save("total", total);
    };

    $("gTap").onclick = () => {
      count++;
      total++;
      if (vibration && navigator.vibrate) navigator.vibrate(25);
      if (count === goal) {
        if (navigator.vibrate) navigator.vibrate([100, 50, 100]);
        history.push({dhikr, count, date:new Date().toISOString()});
        save("history", history);
      }
      update();
    };
    $("gUndo").onclick = () => {
      if (count > 0) { count--; total = Math.max(0, total - 1); update(); }
    };
    $("gReset").onclick = () => {
      if (confirm("¿Reiniciar el contador de esta vuelta?")) {
        count = 0; update();
      }
    };
    $("gVibrate").onclick = (e) => {
      vibration = !vibration;
      e.currentTarget.textContent = vibration ? "📳 Vibración" : "🔕 Sin vibración";
    };
    $("gGoal").onchange = (e) => {
      $("gCustom").hidden = e.target.value !== "custom";
      if (e.target.value !== "custom") goal = Number(e.target.value);
      else goal = Number($("gCustom").value) || 100;
      update();
    };
    $("gCustom").onchange = (e) => {
      goal = Math.max(1, Number(e.target.value) || 100);
      update();
    };
    $("gDhikr").onchange = (e) => {
      const [arabic, meaning] = e.target.value.split("|");
      dhikr = arabic;
      $("gDhikrArabic").textContent = arabic;
      $("gDhikrMeaning").textContent = meaning;
      count = 0;
      update();
    };
    update();
  }

  /* HORARIOS Y REGISTRO DE LOS CINCO REZOS */
  async function prayerScreen() {
    const section = $("prayers");
    if (!section) return;

    const prayerKeys = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];
    const prayerLabels = {
      Fajr: "Fajr · الفجر",
      Dhuhr: "Dhuhr · الظهر",
      Asr: "Asr · العصر",
      Maghrib: "Maghrib · المغرب",
      Isha: "Isha · العشاء"
    };

    const date = new Date();
    const dateKey = [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, "0"),
      String(date.getDate()).padStart(2, "0")
    ].join("-");

    const storageKey = "golden_prayers_" + dateKey;
    let completed = {};
    try {
      completed = JSON.parse(localStorage.getItem(storageKey)) || {};
    } catch {
      completed = {};
    }

    section.innerHTML = `
      <button class="back" data-go="home">← Inicio</button>
      <div class="g-panel">
        <div class="g-title">🕌 Mis cinco oraciones</div>
        <p class="g-muted" id="gPrayerDate"></p>
        <div id="gPrayerTimes" class="g-list">
          Consultando horarios...
        </div>
        <h3>Registro de hoy</h3>
        <p class="g-muted">
          Marca cada oración cuando la hayas realizado.
          Tu registro personal no se publica.
        </p>
        <div id="gPrayerChecks" class="g-list"></div>
        <div class="progress" style="margin-top:15px">
          <i id="gPrayerProgress"></i>
        </div>
        <p id="gPrayerSummary" class="g-muted"></p>
        <p id="gPrayerStatus" class="g-muted" aria-live="polite"></p>
        <button class="g-main-btn" id="gPrayerRefresh">
          Actualizar horarios
        </button>
      </div>`;

    $("gPrayerDate").textContent =
      date.toLocaleDateString("es-ES", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
      });

    function renderChecks() {
      const box = $("gPrayerChecks");
      if (!box) return;

      box.innerHTML = prayerKeys.map(name => `
        <label class="g-row" style="cursor:pointer">
          <span>${prayerLabels[name]}</span>
          <input type="checkbox"
            data-prayer="${name}"
            ${completed[name] ? "checked" : ""}
            style="width:22px;height:22px">
        </label>
      `).join("");

      const count = prayerKeys.filter(name => completed[name]).length;
      $("gPrayerProgress").style.width = (count / 5 * 100) + "%";
      $("gPrayerSummary").textContent =
        `${count} de 5 oraciones registradas hoy.`;
    }

    $("gPrayerChecks").addEventListener("change", async event => {
      const input = event.target.closest("[data-prayer]");
      if (!input) return;

      const name = input.dataset.prayer;
      const value = input.checked;
      completed[name] = value;

      localStorage.setItem(storageKey, JSON.stringify(completed));
      renderChecks();

      const status = $("gPrayerStatus");
      const sb = window.mezquitaSupabase;

      if (!sb) {
        status.textContent =
          "Guardado en este dispositivo. La sincronización requiere iniciar sesión.";
        return;
      }

      try {
        const { data: sessionData } = await sb.auth.getSession();
        if (!sessionData.session) {
          status.textContent =
            "Guardado localmente. Inicia sesión para sincronizarlo.";
          return;
        }

        const { error } = await sb.rpc("record_prayer_completion", {
          p_prayer_date: dateKey,
          p_prayer_name: name,
          p_completed: value
        });

        if (error) throw error;

        status.textContent = "Registro sincronizado con tu cuenta.";
      } catch (error) {
        console.error("Error al sincronizar el rezo:", error);
        status.textContent =
          "Guardado localmente. No se pudo sincronizar; inténtalo más tarde.";
      }
    });

    renderChecks();

    async function load() {
      const box = $("gPrayerTimes");
      box.textContent = "Consultando horarios...";

      try {
        const city = $("city")?.value || "Valdepenas";
        const lat = Number($("lat")?.value || 38.7621);
        const lon = Number($("lon")?.value || -3.3848);
        const method = $("method")?.value || "3";
        const school = $("asr")?.value || "0";

        const stamp =
          `${date.getDate()}-${date.getMonth() + 1}-${date.getFullYear()}`;

        const url =
          `https://api.aladhan.com/v1/timings/${stamp}` +
          `?latitude=${lat}&longitude=${lon}` +
          `&method=${method}&school=${school}`;

        const response = await fetch(url);
        if (!response.ok) throw new Error("Error HTTP " + response.status);

        const json = await response.json();
        if (json.code !== 200) throw new Error("Horarios no disponibles");

        const t = json.data.timings;
        const names = [
          ["Fajr", "Fajr · الفجر"],
          ["Sunrise", "Shuruq · الشروق"],
          ["Dhuhr", "Dhuhr · الظهر"],
          ["Asr", "Asr · العصر"],
          ["Maghrib", "Maghrib · المغرب"],
          ["Isha", "Isha · العشاء"]
        ];

        box.innerHTML = names.map(([key, label]) => `
          <div class="g-row">
            <strong>${label}</strong>
            <strong>${String(t[key]).slice(0, 5)}</strong>
          </div>
        `).join("");

      } catch (error) {
        console.error("Error de horarios:", error);
        box.textContent =
          "No se pudieron cargar los horarios. Comprueba Internet y tu ubicación.";
      }
    }

    $("gPrayerRefresh").onclick = load;
    await load();
  }


  /* CORÁN */
  async function quranScreen() {
    const section = $("quran");
    if (!section) return;

    section.innerHTML = `
      <button class="back" data-go="home">← Inicio</button>
      <div class="g-panel">
        <div class="g-title">📖 القرآن الكريم</div>
        <p class="g-muted">El Sagrado Corán · Texto árabe</p>
        <select class="g-field" id="gReciter">
          <option value="ar.alafasy">Mishary Al-Afasy</option>
          <option value="ar.abdurrahmaansudais">Abdurrahman Al-Sudais</option>
          <option value="ar.husary">Mahmoud Khalil Al-Husary</option>
          <option value="ar.minshawi">Mohamed Siddiq Al-Minshawi</option>
        </select>
        <select class="g-field" id="gSurah"></select>
        <div class="g-row">
          <button id="gPlaySurah">▶ Reproducir sura</button>
          <button id="gStopAudio">■ Detener</button>
        </div>
        <audio id="gAudio" controls style="width:100%;margin-top:12px"></audio>
        <div id="gAyahs" class="g-list">Cargando índice del Corán...</div>
      </div>`;

    let surahs = [];
    let audio = $("gAudio");
    let bookmarks = read("bookmarks", []);

    try {
      const response = await fetch("https://api.alquran.cloud/v1/surah");
      const data = await response.json();
      surahs = data.data;
      $("gSurah").innerHTML = surahs.map(s =>
        `<option value="${s.number}">${s.number}. ${s.name} — ${s.englishName}</option>`
      ).join("");
      $("gSurah").onchange = loadSurah;
      $("gPlaySurah").onclick = () => {
        const n = $("gSurah").value;
        const reciter = $("gReciter").value;
        audio.src = `https://cdn.islamic.network/quran/audio-surah/128/${reciter}/${n}.mp3`;
        audio.play();
      };
      $("gStopAudio").onclick = () => { audio.pause(); audio.currentTime = 0; };
      await loadSurah();
    } catch {
      $("gAyahs").textContent = "No se pudo cargar el Corán. Comprueba Internet.";
    }

    async function loadSurah() {
      const n = $("gSurah").value;
      $("gAyahs").textContent = "Cargando sura...";
      try {
        const response = await fetch(`https://api.alquran.cloud/v1/surah/${n}/quran-uthmani`);
        const data = await response.json();
        $("gAyahs").innerHTML = data.data.ayahs.map(a => {
          const key = `${n}:${a.numberInSurah}`;
          const saved = bookmarks.includes(key);
          return `<div class="g-ayah">
            <div>${a.text}</div>
            <div style="text-align:left;font:13px system-ui;color:#718075">
              Aleya ${a.numberInSurah}
              <button data-bookmark="${key}">${saved ? "★ Guardado" : "☆ Marcar"}</button>
              <button data-audio="${a.number}">▶ Escuchar</button>
            </div>
          </div>`;
        }).join("");
        $("gAyahs").querySelectorAll("[data-bookmark]").forEach(button => {
          button.onclick = () => {
            const key = button.dataset.bookmark;
            bookmarks = bookmarks.includes(key)
              ? bookmarks.filter(x => x !== key) : [...bookmarks, key];
            save("bookmarks", bookmarks);
            button.textContent = bookmarks.includes(key) ? "★ Guardado" : "☆ Marcar";
          };
        });
        $("gAyahs").querySelectorAll("[data-audio]").forEach(button => {
          button.onclick = async () => {
            const reciter = $("gReciter").value;
            const number = button.dataset.audio;
            const edition = reciter.replace("ar.", "");
            const response = await fetch(`https://api.alquran.cloud/v1/ayah/${number}/${reciter}`);
            const data = await response.json();
            audio.src = data.data.audio;
            audio.play();
          };
        });
      } catch {
        $("gAyahs").textContent = "No se pudo cargar esta sura.";
      }
    }
  }

  /* ABRIR LAS PANTALLAS */
  document.addEventListener("click", event => {
    const target = event.target.closest("[data-go]");
    if (!target) return;
    const page = target.dataset.go;
    setTimeout(() => {
      if (page === "tasbih") tasbihScreen();
      if (page === "prayers") prayerScreen();
      if (page === "quran") quranScreen();
    }, 50);
  });

  /* TARJETA VERDE DE HORARIOS */
  document.addEventListener("click", event => {
    if (event.target.closest("#prayerGrid, #prayerHint, .hero")) {
      const button = document.querySelector('[data-go="prayers"]');
      if (button) button.click();
    }
  });

  /* SI YA ESTÁ ABIERTA UNA SECCIÓN */
  document.addEventListener("DOMContentLoaded", () => {
    if ($("tasbih")?.classList.contains("active")) tasbihScreen();
  });
})();
