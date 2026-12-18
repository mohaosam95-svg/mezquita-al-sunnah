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

  /* HORARIOS DE ORACIÓN */
  async function prayerScreen() {
    const section = $("prayers");
    if (!section) return;

    section.innerHTML = `
      <button class="back" data-go="home">← Inicio</button>
      <div class="g-panel">
        <div class="g-title">🕌 Horarios de oración</div>
        <p class="g-muted">Valdepeñas · España</p>
        <div id="gPrayerDate" class="g-muted"></div>
        <div id="gPrayerList" class="g-list">Cargando horarios...</div>
        <button class="g-main-btn" id="gPrayerRefresh">Actualizar horarios</button>
        <h3>Preferencias</h3>
        <label>Método de cálculo</label>
        <select id="gMethod" class="g-field">
          <option value="3">Liga Mundial Islámica</option>
          <option value="2">ISNA</option>
          <option value="4">Umm Al-Qura</option>
          <option value="5">Autoridad Egipcia</option>
        </select>
        <label><input type="checkbox" id="gAsr"> Método Hanafi para Asr</label>
      </div>`;

    const load = async () => {
      $("gPrayerList").textContent = "Cargando horarios...";
      const now = new Date();
      $("gPrayerDate").textContent = now.toLocaleDateString("es-ES", {
        weekday:"long", day:"numeric", month:"long", year:"numeric"
      });
      const method = $("gMethod").value;
      const school = $("gAsr").checked ? 1 : 0;
      const url = `https://api.aladhan.com/v1/timingsByCity/${now.getDate()}-${now.getMonth()+1}-${now.getFullYear()}?city=Valdepenas&country=Spain&method=${method}&school=${school}`;
      try {
        const response = await fetch(url);
        if (!response.ok) throw new Error("Error de conexión");
        const json = await response.json();
        const t = json.data.timings;
        const names = [
          ["Fajr","Al-Fajr"],["Sunrise","Shuruq"],["Dhuhr","Dhuhr"],
          ["Asr","Asr"],["Maghrib","Maghrib"],["Isha","Isha"]
        ];
        $("gPrayerList").innerHTML = names.map(([key,label]) =>
          `<div class="g-row"><strong>${label}</strong><strong>${String(t[key]).slice(0,5)}</strong></div>`
        ).join("");
      } catch {
        $("gPrayerList").textContent = "No se pudieron cargar los horarios. Comprueba tu conexión.";
      }
    };
    $("gPrayerRefresh").onclick = load;
    $("gMethod").onchange = load;
    $("gAsr").onchange = load;
    load();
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
