/* MEZQUITA AL-SUNNAH — INTEGRACIÓN GENERAL */
(() => {
  "use strict";

  if (window.__ALSUNNAH_INTEGRATION__) return;
  window.__ALSUNNAH_INTEGRATION__ = true;

  const $ = id => document.getElementById(id);
  const db = () => window.mezquitaSupabase || null;
  const local = {
    get(k, fallback) {
      try { return JSON.parse(localStorage.getItem("als_" + k)) ?? fallback; }
      catch { return fallback; }
    },
    set(k, value) {
      localStorage.setItem("als_" + k, JSON.stringify(value));
    }
  };

  const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, c => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
  })[c]);

  const style = document.createElement("style");
  style.textContent = `
    .g-panel{background:#fff;border-radius:22px;padding:18px;margin:12px 0;border:1px solid #e5e9e3}
    .g-title{text-align:center;color:#174c32;font-size:23px;font-weight:800}
    .g-arabic{font-family:serif;font-size:29px;text-align:center;direction:rtl;line-height:2}
    .g-muted{text-align:center;color:#718075;font-size:13px}
    .g-bead-string{width:min(100%,390px);margin:24px auto 8px;padding:22px 14px;border:0;border-radius:0;background:transparent;display:grid;grid-template-columns:repeat(11,minmax(0,1fr));gap:10px 7px;position:relative;cursor:pointer}
    .g-bead-string::before{content:"";position:absolute;inset:12px 8px;border:3px solid #b98c35;border-radius:48% 52% 46% 54% / 52% 48% 52% 48%;pointer-events:none;z-index:0}
    .g-bead{position:relative;z-index:1;display:block;width:100%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 32% 25%,#fff1c5 0,#e5c16c 30%,#9c6d22 78%,#684512 100%);border:1px solid #7f5a20;box-shadow:inset 0 2px 3px #fff9,0 2px 4px #182b1d55}
    .g-bead-marker{background:radial-gradient(circle at 32% 25%,#f4f7f2 0,#a8c6b0 35%,#326b49 82%);border-color:#174c32}
    .g-bead-string:active .g-bead{filter:brightness(1.12)}
    .g-count{font-size:42px;font-weight:850;color:#174c32;line-height:1.1}
    .g-counter-under{text-align:center;margin:5px auto 18px;color:#174c32}
    .g-counter-under small{display:block;color:#66736a;font-size:12px;margin-top:3px}
    .g-tap{display:block;width:100%;color:inherit}
    .g-main-btn{background:#0a4d2c;color:white;border:0;border-radius:14px;padding:14px 18px;font-weight:700;width:100%;margin-top:8px}
    .g-controls{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
    .g-controls button,.g-chip{border:1px solid #dfe7df;background:#f6f8f5;border-radius:12px;padding:10px}
    .g-list{display:grid;gap:8px}
    .g-row{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:13px;border:1px solid #e5e9e3;border-radius:13px;background:white}
    .g-row button{border:0;background:#f2f6f1;border-radius:10px;padding:9px}
    .g-ayah{font-family:serif;direction:rtl;text-align:right;font-size:25px;line-height:2.1;padding:15px;border-bottom:1px solid #e8e8e0}
    .g-translation{direction:ltr;text-align:left;font:15px/1.7 system-ui;color:#59665d;padding:8px 0}
    .g-ayah button{border:0;background:#f2f6f1;border-radius:20px;padding:7px;margin:4px}
    .g-field{width:100%;padding:12px;border:1px solid #dce5dc;border-radius:12px;margin:7px 0;background:white}
    .g-progress{height:9px;background:#e8eee8;border-radius:20px;overflow:hidden}
    .g-progress i{display:block;height:100%;background:#d5b65c;width:0;transition:width .2s}
    .g-status{font-size:13px;text-align:center;color:#617064;min-height:20px}
    .g-round{font-size:12px;color:#66736a}
    .g-dua{padding:18px;border:1px solid #e5e9e3;border-radius:18px;background:white;min-height:clamp(440px,68vh,720px);display:flex;flex-direction:column;gap:5px;box-shadow:0 5px 18px #163c240d}.g-dua [data-adhkar-count]{width:136px!important;height:136px;min-height:136px!important;max-width:136px;margin:8px auto 4px;order:3;align-self:center;border-radius:50%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;background:radial-gradient(circle at 35% 25%,#24734c,#0a4d2c 72%);border:5px solid #e6c875;color:#fff;box-shadow:0 7px 18px #0a4d2c30;font-weight:800}.g-dua [data-adhkar-count] .g-count{font-size:38px;line-height:1.05;color:#fff}.g-dua [data-adhkar-count] span:last-child{font-size:10px;letter-spacing:.5px;text-align:center;padding:0 8px}.g-dua .g-controls{margin-top:auto!important;order:2}
    .g-dua .g-arabic{font-size:25px}
    .g-compass{width:230px;height:230px;border:8px solid #e6eadf;border-radius:50%;margin:20px auto;display:grid;place-items:center;position:relative;background:radial-gradient(circle,#fff 55%,#f4f7f1)}
    .g-needle{font-size:90px;color:#0a4d2c;transform:rotate(0deg);transition:transform .3s}
    .g-bookmark{color:#987a25}
  `;
  document.head.appendChild(style);

  const dayKey = () => {
    const d = new Date();
    return [d.getFullYear(), String(d.getMonth()+1).padStart(2,"0"), String(d.getDate()).padStart(2,"0")].join("-");
  };

  /* ---------------- TASBIH ---------------- */
  let count = Number(local.get("tasbih_count", 0));
  let total = Number(local.get("tasbih_total", 0));
  let goal = 100;
  let dhikr = "سُبْحَانَ اللَّهِ";
  let vibration = true;
  let syncQueue = Promise.resolve();

  function syncTasbih(delta) {
    const enqueue = window.queueAlsTasbihEvent;
    if (typeof enqueue !== "function") {
      const status = $("gTasbihStatus");
      if (status) status.textContent = "Guardado en este dispositivo; sincronización pendiente.";
      console.warn("La cola de sincronización del Tasbih aún no está disponible.");
      return Promise.resolve(false);
    }
    const accepted = enqueue(delta, $("gDhikr")?.value || dhikr);
    if (!accepted) {
      const status = $("gTasbihStatus");
      if (status) status.textContent = "No se pudo registrar esta repetición.";
    }
    return Promise.resolve(accepted);
  }

  function tasbihScreen() {
    const section = $("tasbih");
    if (!section) return;

    section.innerHTML = `
      <button class="back" data-go="home">← Inicio</button>
      <div class="g-panel">
        <div class="g-title">📿 Tasbih Al-Sunnah</div>
        <div class="g-arabic" id="gDhikrArabic">${dhikr}</div>
        <p class="g-muted" id="gDhikrMeaning">Glorificado sea Allah</p>
        <div class="g-row"><span>Total acumulado</span><strong id="gTotal">${total}</strong></div>
        <div class="g-row"><span>Esta vuelta</span><strong id="gRound">${count}</strong></div>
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
          <option value="سُبْحَانَ اللَّهِ|Glorificado sea Allah">سُبْحَانَ اللَّهِ — Subhan Allah</option>
          <option value="الْحَمْدُ لِلَّهِ|Alabado sea Allah">الْحَمْدُ لِلَّهِ — Alhamdulillah</option>
          <option value="اللَّهُ أَكْبَرُ|Allah es el más grande">اللَّهُ أَكْبَرُ — Allahu Akbar</option>
          <option value="أَسْتَغْفِرُ اللَّهَ|Pido perdón a Allah">أَسْتَغْفِرُ اللَّهَ — Astaghfirullah</option>
          <option value="لَا إِلَٰهَ إِلَّا اللَّهُ|No hay divinidad excepto Allah">لَا إِلَٰهَ إِلَّا اللَّهُ — La ilaha illa Allah</option>
          <option value="لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ|No hay fuerza ni poder sino en Allah">لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ</option>
        </select>
        <button class="g-tap g-bead-string" id="gTap" type="button" aria-label="Tocar las cuentas del Tasbih para contar">
          ${Array.from({ length: 33 }, (_, index) => `<span class="g-bead${index % 11 === 10 ? " g-bead-marker" : ""}" aria-hidden="true"></span>`).join("")}
        </button>
        <div class="g-counter-under" aria-live="polite">
          <div class="g-count" id="gCount">${count}</div>
          <small>REPETICIONES · TOCA LAS CUENTAS PARA CONTAR</small>
        </div>
        <p class="g-status" id="gTasbihStatus" aria-live="polite">Los recuentos se guardan en este dispositivo y se sincronizan al iniciar sesión.</p>
      </div>`;

    const update = () => {
      $("gCount").textContent = count;
      $("gRound").textContent = count;
      $("gTotal").textContent = total;
      local.set("tasbih_count", count);
      local.set("tasbih_total", total);
    };

    $("gTap").onclick = () => {
      count++; total++;
      local.set("tasbih_count", count);
      local.set("tasbih_total", total);
      if (vibration && navigator.vibrate) navigator.vibrate(25);
      if (count === goal && navigator.vibrate) navigator.vibrate([100,50,100]);
      syncTasbih(1);
      update();
    };
    $("gUndo").onclick = () => {
      if (count > 0) {
        count--; total = Math.max(0,total-1);
        syncTasbih(-1); update();
      }
    };
    $("gReset").onclick = () => {
      if (confirm("¿Reiniciar el contador de esta vuelta?")) {
        const removed = count;
        count = 0;
        if (removed) {
          total = Math.max(0,total-removed);
          // La función RPC admite decrementos de una repetición.
          for (let i=0;i<removed;i++) syncTasbih(-1);
        }
        update();
      }
    };
    $("gVibrate").onclick = () => {
      vibration = !vibration;
      $("gVibrate").textContent = vibration ? "📳 Vibración" : "🔕 Sin vibración";
    };
    $("gGoal").onchange = e => {
      $("gCustom").hidden = e.target.value !== "custom";
      goal = e.target.value === "custom" ? Math.max(1,Number($("gCustom").value)||100) : Number(e.target.value);
      update();
    };
    $("gCustom").onchange = e => { goal = Math.max(1,Number(e.target.value)||100); update(); };
    $("gDhikr").onchange = e => {
      const [arabic,meaning] = e.target.value.split("|");
      dhikr = arabic;
      $("gDhikrArabic").textContent = arabic;
      $("gDhikrMeaning").textContent = meaning;
      count = 0; local.set("tasbih_count",0); update();
    };
    update();
  }

  /* ---------------- REZOS ---------------- */
  async function prayerScreen() {
    const section = $("prayers");
    if (!section) return;

    const keys = ["Fajr","Dhuhr","Asr","Maghrib","Isha"];
    const labels = {
      Fajr:"Fajr · الفجر", Dhuhr:"Dhuhr · الظهر", Asr:"Asr · العصر",
      Maghrib:"Maghrib · المغرب", Isha:"Isha · العشاء"
    };
    const date = new Date();
    const dateKey = dayKey();
    const storageKey = "als_prayers_" + dateKey;
    let completed = local.get("prayers_" + dateKey, {});

    section.innerHTML = `
      <button class="back" data-go="home">← Inicio</button>
      <div class="g-panel">
        <div class="g-title">🕌 Mis cinco oraciones</div>
        <p class="g-muted">${date.toLocaleDateString("es-ES",{weekday:"long",day:"numeric",month:"long",year:"numeric"})}</p>
        <h3>Horarios de hoy</h3><div id="gPrayerTimes" class="g-list">Consultando horarios...</div>
        <h3>Registro de hoy</h3>
        <p class="g-muted">Marca las oraciones realizadas. Tu registro es privado.</p>
        <div id="gPrayerChecks" class="g-list"></div>
        <div class="g-progress"><i id="gPrayerProgress"></i></div>
        <p id="gPrayerSummary" class="g-muted"></p>
        <p id="gPrayerStatus" class="g-status" aria-live="polite"></p>
        <button class="g-main-btn" id="gPrayerRefresh">Actualizar horarios</button>
      </div>`;

    function render() {
      $("gPrayerChecks").innerHTML = keys.map(k => `
        <label class="g-row"><span>${labels[k]}</span>
        <input type="checkbox" data-prayer="${k}" ${completed[k]?"checked":""} style="width:22px;height:22px"></label>
      `).join("");
      const n = keys.filter(k=>completed[k]).length;
      $("gPrayerProgress").style.width = (n/5*100)+"%";
      $("gPrayerSummary").textContent = `${n} de 5 oraciones registradas hoy.`;
    }

    $("gPrayerChecks").onchange = async e => {
      const input = e.target.closest("[data-prayer]");
      if (!input) return;
      completed[input.dataset.prayer] = input.checked;
      local.set("prayers_" + dateKey, completed);
      render();
      const enqueue = window.queueAlsPrayerEvent;
      if (typeof enqueue === "function") {
        const accepted = enqueue(input.dataset.prayer, input.checked);
        $("gPrayerStatus").textContent = accepted
          ? "Registro guardado. Se sincronizará con tu cuenta cuando haya conexión."
          : "No se pudo guardar el registro. Inténtalo de nuevo.";
        return;
      }

      // Respaldo si el módulo de sincronización aún no se ha cargado.
      const client = db();
      if (!client) {
        $("gPrayerStatus").textContent = "Guardado localmente; sincronización pendiente.";
        return;
      }
      $("gPrayerStatus").textContent = "El módulo de sincronización no está disponible. Recarga la aplicación.";
    };
    render();

    async function loadTimes() {
      const box = $("gPrayerTimes");
      box.textContent = "Consultando horarios...";
      try {
        const lat = Number($("lat")?.value || 38.7557089);
        const lon = Number($("lon")?.value || -3.3941322);
        const method = $("method")?.value || "3";
        const school = $("asr")?.value || "0";
        const stamp = `${date.getDate()}-${date.getMonth()+1}-${date.getFullYear()}`;
        const url = `https://api.aladhan.com/v1/timings/${stamp}?latitude=${lat}&longitude=${lon}&method=${method}&school=${school}`;
        const response = await fetch(url);
        if (!response.ok) throw new Error("Error HTTP " + response.status);
        const json = await response.json();
        if (json.code !== 200) throw new Error("Horarios no disponibles");
        const t = json.data.timings;
        const names = [["Fajr","Fajr · الفجر"],["Sunrise","Shuruq · الشروق"],["Dhuhr","Dhuhr · الظهر"],["Asr","Asr · العصر"],["Maghrib","Maghrib · المغرب"],["Isha","Isha · العشاء"]];
        box.innerHTML = names.map(([k,label])=>`<div class="g-row"><strong>${label}</strong><strong>${escapeHTML(String(t[k]||"--:--").slice(0,5))}</strong></div>`).join("");
      } catch(err) {
        console.error(err);
        box.textContent = "No se pudieron cargar los horarios. Comprueba Internet y la ubicación.";
      }
    }
    $("gPrayerRefresh").onclick = loadTimes;
    await loadTimes();
  }

  /* ---------------- CORÁN ---------------- */
  let quranRead = new Map();
  let quranObserver = null;

  async function quranScreen() {
    // Si el Mushaf vectorial está disponible, no montar el lector antiguo debajo.
    if (window.ALS_MUSHAF) return;
    const section = $("quran");
    if (!section) return;
    quranRead = new Map();

    section.innerHTML = `
      <button class="back" data-go="home">← Inicio</button>
      <div class="g-panel">
        <div class="g-title">📖 القرآن الكريم</div>
        <p class="g-muted">El Sagrado Corán · Árabe y traducción española</p>
        <label>Recitador</label>
        <select class="g-field" id="gReciter">
          <option value="ar.alafasy">Mishary Al-Afasy</option>
          <option value="ar.abdurrahmaansudais">Abdurrahman Al-Sudais</option>
          <option value="ar.husary">Mahmoud Khalil Al-Husary</option>
          <option value="ar.minshawi">Mohamed Siddiq Al-Minshawi</option>
        </select>
        <label>Sura</label><select class="g-field" id="gSurah"></select>
        <div class="g-row"><button id="gPlaySurah">▶ Reproducir sura</button><button id="gStopAudio">■ Detener</button></div>
        <audio id="gAudio" controls style="width:100%;margin-top:12px"></audio>
        <p class="g-muted">Las aleyas que aparezcan en pantalla se preparan para registrar tu lectura cuando vuelvas a Inicio.</p>
        <div id="gAyahs" class="g-list">Cargando el Corán...</div>
      </div>`;

    let bookmarks = local.get("bookmarks", []);
    const audio = $("gAudio");
    try {
      const response = await fetch("https://api.alquran.cloud/v1/surah");
      const data = await response.json();
      if (!response.ok || !data.data) throw new Error("No se pudo cargar el índice");
      const surahs = data.data;
      $("gSurah").innerHTML = surahs.map(s=>`<option value="${s.number}">${s.number}. ${escapeHTML(s.name)} — ${escapeHTML(s.englishName)}</option>`).join("");

      $("gSurah").onchange = loadSurah;
      $("gPlaySurah").onclick = () => {
        const n = $("gSurah").value, reciter = $("gReciter").value;
        audio.src = `https://cdn.islamic.network/quran/audio-surah/128/${reciter}/${n}.mp3`;
        audio.play().catch(()=>{});
      };
      $("gStopAudio").onclick = () => { audio.pause(); audio.currentTime=0; };
      await loadSurah();
    } catch(err) {
      console.error(err);
      $("gAyahs").textContent = "No se pudo cargar el Corán. Comprueba Internet.";
    }

    async function loadSurah() {
      if (quranObserver) quranObserver.disconnect();
      quranRead.clear();
      const n = Number($("gSurah").value);
      const box = $("gAyahs");
      box.textContent = "Cargando sura y traducción...";
      try {
        const [arabicResponse, spanishResponse] = await Promise.all([
          fetch(`https://api.alquran.cloud/v1/surah/${n}/quran-uthmani`),
          fetch(`https://api.alquran.cloud/v1/surah/${n}/es.cortes`)
        ]);
        const arabicData = await arabicResponse.json();
        let spanishData = null;
        if (spanishResponse.ok) {
          const sj = await spanishResponse.json();
          if (sj.code === 200) spanishData = sj.data.ayahs;
        }
        if (arabicData.code !== 200) throw new Error("Sura no disponible");
        const ayahs = arabicData.data.ayahs;
        box.innerHTML = ayahs.map((a,i)=>{
          const key = `${n}:${a.numberInSurah}`;
          const saved = bookmarks.includes(key);
          const translation = spanishData?.[i]?.text || "Traducción española no disponible.";
          return `<article class="g-ayah" data-read="${a.number}" data-surah="${n}" data-ayah="${a.numberInSurah}">
            <div>${escapeHTML(a.text)}</div>
            <div class="g-translation">${escapeHTML(translation)}</div>
            <div style="text-align:left;font:13px system-ui;color:#718075">
              Aleya ${a.numberInSurah}
              <button data-bookmark="${key}">${saved?"★ Guardado":"☆ Favorito"}</button>
              <button data-audio="${a.number}">▶ Escuchar</button>
            </div>
          </article>`;
        }).join("");

        box.querySelectorAll("[data-bookmark]").forEach(button=>{
          button.onclick=()=>{
            const key=button.dataset.bookmark;
            bookmarks=bookmarks.includes(key)?bookmarks.filter(x=>x!==key):[...bookmarks,key];
            local.set("bookmarks",bookmarks);
            button.textContent=bookmarks.includes(key)?"★ Guardado":"☆ Favorito";
          };
        });
        box.querySelectorAll("[data-audio]").forEach(button=>{
          button.onclick=async()=>{
            try {
              const reciter=$("gReciter").value;
              const response=await fetch(`https://api.alquran.cloud/v1/ayah/${button.dataset.audio}/${reciter}`);
              const data=await response.json();
              if(data.code!==200) throw new Error("Audio no disponible");
              audio.src=data.data.audio;
              audio.play().catch(()=>{});
            } catch(err) { console.error(err); }
          };
        });

        quranObserver = new IntersectionObserver(entries=>{
          for(const entry of entries) if(entry.isIntersecting) {
            const el=entry.target;
            quranRead.set(el.dataset.read,{
              global:Number(el.dataset.read),
              surah:Number(el.dataset.surah),
              ayah:Number(el.dataset.ayah)
            });
          }
        },{threshold:0.35});
        box.querySelectorAll("[data-read]").forEach(el=>quranObserver.observe(el));
      } catch(err) {
        console.error(err);
        box.textContent="No se pudo cargar esta sura o su traducción.";
      }
    }
  }

  async function askSaveQuranReading() {
    if (!quranRead.size) return;
    const yes = confirm("¿Quieres contar las aleyas que has leído?");
    if (!yes) { quranRead.clear(); return; }
    const client = db();
    if (!client) {
      alert("Inicia sesión para guardar tu lectura en tu cuenta.");
      quranRead.clear();
      return;
    }
    try {
      const {data:session} = await client.auth.getSession();
      if (!session?.session) throw new Error("Inicia sesión para guardar tu lectura.");
      let saved = 0;
      for (const ayah of quranRead.values()) {
        const {error} = await client.rpc("record_quran_ayah",{
          p_ayah_number:ayah.global,
          p_surah_number:ayah.surah,
          p_ayah_in_surah:ayah.ayah
        });
        if (error) throw error;
        saved++;
      }
      alert(`${saved} aleyas registradas en tu cuenta.`);
    } catch(err) {
      console.error("Error guardando lectura:",err);
      alert("No se pudo sincronizar la lectura. Comprueba tu conexión e inténtalo más tarde.");
    } finally {
      quranRead.clear();
    }
  }

  /* ---------------- ADHKAR ---------------- */
  function adhkarScreen() {
    const section = $("adhkar");
    if (!section) return;

    const items = [
      {
        id:"bismillah-proteccion", tabs:["morning","evening"],
        arabic:"بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ",
        transliteration:"Bismillahil-ladhi la yadurru ma‘a ismihi shay’un fil-ardi wa la fis-sama’i wa huwas-Sami‘ul-‘Alim.",
        meaning:"En el nombre de Allah, con cuyo nombre nada puede perjudicar en la tierra ni en el cielo. Él es el Omnioyente, el Omnisciente.",
        goal:3, source:"Sunan Abi Dawud 5088",
        url:"https://sunnah.com/abudawud:5088",
        benefit:"Se recita tres veces por la mañana y tres por la tarde como protección."
      },
      {
        id:"sayyid-istighfar", tabs:["morning","evening"],
        arabic:"اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَٰهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَىٰ عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي، فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ",
        transliteration:"Allahumma anta Rabbi, la ilaha illa anta, khalaqtani wa ana ‘abduka, wa ana ‘ala ‘ahdika wa wa‘dika mastata‘tu, a‘udhu bika min sharri ma sana‘tu, abu’u laka bini‘matika ‘alayya, wa abu’u bidhanbi faghfir li, fa innahu la yaghfirudh-dhunuba illa anta.",
        meaning:"Oh Allah, Tú eres mi Señor; no hay divinidad excepto Tú. Me creaste y soy Tu siervo. Reconozco Tus favores y mis faltas; perdóname, pues nadie perdona los pecados excepto Tú.",
        goal:1, source:"Sahih al-Bukhari 6306",
        url:"https://sunnah.com/bukhari:6306",
        benefit:"El Profeta ﷺ enseñó esta fórmula como la mejor manera de pedir perdón. Se recita por la mañana y por la noche."
      },
      {
        id:"ikhlas", tabs:["morning","evening"],
        arabic:"قُلْ هُوَ اللَّهُ أَحَدٌ ۝ اللَّهُ الصَّمَدُ ۝ لَمْ يَلِدْ وَلَمْ يُولَدْ ۝ وَلَمْ يَكُنْ لَهُ كُفُوًا أَحَدٌ",
        transliteration:"Qul huwa Allahu ahad. Allahus-samad. Lam yalid wa lam yulad. Wa lam yakun lahu kufuwan ahad.",
        meaning:"Sura Al-Ikhlas: afirma la unicidad absoluta de Allah.",
        goal:3, source:"Riyad as-Salihin 1456",
        url:"https://sunnah.com/riyadussalihin:1456",
        benefit:"Recitar Al-Ikhlas tres veces al amanecer y al anochecer."
      },
      {
        id:"falaq", tabs:["morning","evening"],
        arabic:"قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ ۝ مِنْ شَرِّ مَا خَلَقَ ۝ وَمِنْ شَرِّ غَاسِقٍ إِذَا وَقَبَ ۝ وَمِنْ شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ ۝ وَمِنْ شَرِّ حَاسِدٍ إِذَا حَسَدَ",
        transliteration:"Qul a'udhu bi Rabbil-falaq. Min sharri ma khalaq. Wa min sharri ghasiqin idha waqab. Wa min sharrin-naffathati fil-uqad. Wa min sharri hasidin idha hasad.",
        meaning:"Sura Al-Falaq: buscar refugio en el Señor del alba frente al mal.",
        goal:3, source:"Riyad as-Salihin 1456",
        url:"https://sunnah.com/riyadussalihin:1456",
        benefit:"Recitar Al-Falaq tres veces al amanecer y al anochecer."
      },
      {
        id:"nas", tabs:["morning","evening"],
        arabic:"قُلْ أَعُوذُ بِرَبِّ النَّاسِ ۝ مَلِكِ النَّاسِ ۝ إِلَٰهِ النَّاسِ ۝ مِنْ شَرِّ الْوَسْوَاسِ الْخَنَّاسِ ۝ الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ ۝ مِنَ الْجِنَّةِ وَالنَّاسِ",
        transliteration:"Qul a'udhu bi Rabbin-nas. Malikin-nas. Ilahin-nas. Min sharril-waswasil-khannas. Alladhi yuwaswisu fi sudurin-nas. Minal-jinnati wan-nas.",
        meaning:"Sura An-Nas: buscar refugio en Allah frente a los susurros y el mal.",
        goal:3, source:"Riyad as-Salihin 1456",
        url:"https://sunnah.com/riyadussalihin:1456",
        benefit:"Recitar An-Nas tres veces al amanecer y al anochecer."
      },
      {
        id:"istighfar-100", tabs:["general"],
        arabic:"أَسْتَغْفِرُ اللَّهَ",
        transliteration:"Astaghfirullah.",
        meaning:"Pido perdón a Allah.",
        goal:100, source:"Sahih Muslim 2702",
        url:"https://sunnah.com/muslim:2702",
        benefit:"El Mensajero de Allah ﷺ pidió perdón a Allah cien veces al día."
      },
      {
        id:"subhanallah-100", tabs:["general"],
        arabic:"سُبْحَانَ اللَّهِ وَبِحَمْدِهِ",
        transliteration:"Subhan Allahi wa bihamdihi.",
        meaning:"Glorificado sea Allah y alabado sea.",
        goal:100, source:"Sahih Muslim 2691",
        url:"https://sunnah.com/muslim:2691",
        benefit:"Quien lo dice cien veces en un día recibe la recompensa mencionada en este hadiz."
      },
      {
        id:"tahlil-100", tabs:["general"],
        arabic:"لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ",
        transliteration:"La ilaha illa Allah wahdahu la sharika lah, lahul-mulku wa lahul-hamdu wa huwa ‘ala kulli shay’in qadir.",
        meaning:"No hay divinidad excepto Allah, Único y sin asociados. Suyos son el reino y la alabanza, y Él tiene poder sobre todas las cosas.",
        goal:100, source:"Sahih Muslim 2691",
        url:"https://sunnah.com/muslim:2691",
        benefit:"El hadiz menciona la recompensa de decir esta fórmula cien veces durante el día."
      }
    ,
{
  "id": "bika-asbahna",
  "tabs": [
    "morning"
  ],
  "arabic": "اللَّهُمَّ بِكَ أَصْبَحْنَا، وَبِكَ أَمْسَيْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ النُّشُورُ",
  "transliteration": "Allahumma bika asbahna, wa bika amsayna, wa bika nahya, wa bika namutu, wa ilaykan-nushur.",
  "meaning": "Allah, por Ti amanecemos, por Ti llega la tarde, por Ti vivimos y morimos, y hacia Ti será la resurrección.",
  "goal": 1,
  "source": "Sunan Abi Dawud 5068; Jami at-Tirmidhi 3390",
  "url": "https://sunnah.com/abudawud:5068",
  "benefit": "Súplica transmitida para recitar al comenzar la mañana."
},
{
  "id": "bika-amsayna",
  "tabs": [
    "evening"
  ],
  "arabic": "اللَّهُمَّ بِكَ أَمْسَيْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ النُّشُورُ",
  "transliteration": "Allahumma bika amsayna, wa bika nahya, wa bika namutu, wa ilaykan-nushur.",
  "meaning": "Allah, por Ti llega la tarde, por Ti vivimos y morimos, y hacia Ti será la resurrección.",
  "goal": 1,
  "source": "Sunan Abi Dawud 5068; Jami at-Tirmidhi 3390",
  "url": "https://sunnah.com/abudawud:5068",
  "benefit": "Versión para recitar al comenzar la tarde."
}
,
{
  "id": "dua-afiyah",
  "tabs": [
    "morning",
    "evening"
  ],
  "arabic": "اللَّهُمَّ إِنِّي أَسْأَلُكَ الْعَافِيَةَ فِي الدُّنْيَا وَالْآخِرَةِ، اللَّهُمَّ إِنِّي أَسْأَلُكَ الْعَفْوَ وَالْعَافِيَةَ فِي دِينِي وَدُنْيَايَ وَأَهْلِي وَمَالِي، اللَّهُمَّ اسْتُرْ عَوْرَاتِي وَآمِنْ رَوْعَاتِي، اللَّهُمَّ احْفَظْنِي مِنْ بَيْنِ يَدَيَّ وَمِنْ خَلْفِي وَعَنْ يَمِينِي وَعَنْ شِمَالِي وَمِنْ فَوْقِي، وَأَعُوذُ بِعَظَمَتِكَ أَنْ أُغْتَالَ مِنْ تَحْتِي",
  "transliteration": "Allahumma inni as'alukal-'afiyata fid-dunya wal-akhirah. Allahumma inni as'alukal-'afwa wal-'afiyata fi dini wa dunyaya wa ahli wa mali. Allahummastur 'awrati wa amin raw'ati. Allahummahfazni min bayni yadayya wa min khalfi wa an yamini wa an shimali wa min fawqi, wa a'udhu bi'azamatika an ughtala min tahti.",
  "meaning": "Allah, te pido bienestar en esta vida y en la otra. Te pido perdón y protección en mi religión, mi vida, mi familia y mis bienes. Cubre mis defectos, calma mis temores y protégeme por delante, por detrás, por la derecha, por la izquierda y por encima. Me refugio en Tu grandeza de ser alcanzado por debajo de mí.",
  "goal": 1,
  "source": "Sunan Abi Dawud 5074; auténtico según Al-Albani",
  "url": "https://sunnah.com/abudawud:5074",
  "benefit": "Súplica de bienestar, perdón y protección que el Profeta ﷺ recitaba por la mañana y por la tarde."
}
,
{
  "id": "asbahna-mulk",
  "tabs": [
    "morning"
  ],
  "arabic": "أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ",
  "transliteration": "Asbahna wa asbahal-mulku lillah, wal-hamdu lillah, la ilaha illallahu wahdahu la sharika lah.",
  "meaning": "Hemos llegado a la mañana y el dominio pertenece a Allah. Toda alabanza es para Allah. No hay divinidad digna de adoración excepto Allah, Único, sin asociado.",
  "goal": 1,
  "source": "Sahih Muslim 2723",
  "url": "https://sunnah.com/muslim:2723",
  "benefit": "Recuerdo de Allah al comenzar la mañana."
}
,
{
  "id": "amsayna-mulk",
  "tabs": [
    "evening"
  ],
  "arabic": "أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، رَبِّ أَسْأَلُكَ خَيْرَ مَا فِي هَذِهِ اللَّيْلَةِ وَخَيْرَ مَا بَعْدَهَا، وَأَعُوذُ بِكَ مِنْ شَرِّ مَا فِي هَذِهِ اللَّيْلَةِ وَشَرِّ مَا بَعْدَهَا، رَبِّ أَعُوذُ بِكَ مِنَ الْكَسَلِ وَسُوءِ الْكِبَرِ، رَبِّ أَعُوذُ بِكَ مِنْ عَذَابٍ فِي النَّارِ وَعَذَابٍ فِي الْقَبْرِ",
  "transliteration": "Amsayna wa amsal-mulku lillah, wal-hamdu lillah, la ilaha illallahu wahdahu la sharika lah. Lahul-mulku wa lahul-hamdu wa huwa ala kulli shay'in qadir. Rabbi as'aluka khayra ma fi hadhihil-laylati wa khayra ma ba'daha, wa a'udhu bika min sharri ma fi hadhihil-laylati wa sharri ma ba'daha. Rabbi a'udhu bika minal-kasali wa su'il-kibar. Rabbi a'udhu bika min adhabi fin-nari wa adhabi fil-qabr.",
  "meaning": "Hemos llegado a la tarde y el dominio pertenece a Allah. Toda alabanza es para Allah. No hay divinidad digna de adoración excepto Allah, Único, sin asociado. Suyo es el dominio y suya es la alabanza, y Él tiene poder sobre todas las cosas. Señor mío, te pido el bien de esta noche y el bien que venga después, y busco refugio en Ti del mal de esta noche y del mal que venga después. Señor mío, busco refugio en Ti de la pereza, de la vejez penosa y del castigo del Fuego y de la tumba.",
  "goal": 1,
  "source": "Sahih Muslim 2723",
  "url": "https://sunnah.com/muslim:2723",
  "benefit": "Súplica transmitida para el recuerdo de Allah al llegar la tarde."
}
,
{
  "id": "dua-ilman-nafian",
  "tabs": ["morning", "after-prayer"],
  "arabic": "اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْمًا نَافِعًا، وَرِزْقًا طَيِّبًا، وَعَمَلًا مُتَقَبَّلًا",
  "transliteration": "Allahumma inni as'aluka 'ilman nafi'an, wa rizqan tayyiban, wa 'amalan mutaqabbalan.",
  "meaning": "¡Allah! Te pido conocimiento beneficioso, sustento bueno y obras aceptadas.",
  "goal": 1,
  "source": "Sunan Ibn Majah 925; Sahih según Al-Albani y Darussalam",
  "url": "https://sunnah.com/ibnmajah:925",
  "benefit": "Súplica que el Profeta ﷺ decía al terminar la oración del Fajr."
}
,
{
  "id": "tasbih-despues-salah",
  "tabs": ["after-prayer"],
  "arabic": "سُبْحَانَ اللَّهِ",
  "transliteration": "Subhan Allah.",
  "meaning": "Glorificado sea Allah.",
  "goal": 33,
  "source": "Sahih Muslim 597a",
  "url": "https://sunnah.com/muslim:597a",
  "benefit": "Se recita 33 veces después de cada oración obligatoria."
},
{
  "id": "tahmid-despues-salah",
  "tabs": ["after-prayer"],
  "arabic": "الْحَمْدُ لِلَّهِ",
  "transliteration": "Alhamdulillah.",
  "meaning": "Toda alabanza pertenece a Allah.",
  "goal": 33,
  "source": "Sahih Muslim 597a",
  "url": "https://sunnah.com/muslim:597a",
  "benefit": "Se recita 33 veces después de cada oración obligatoria."
},
{
  "id": "takbir-despues-salah",
  "tabs": ["after-prayer"],
  "arabic": "اللَّهُ أَكْبَرُ",
  "transliteration": "Allahu Akbar.",
  "meaning": "Allah es el Más Grande.",
  "goal": 33,
  "source": "Sahih Muslim 597a",
  "url": "https://sunnah.com/muslim:597a",
  "benefit": "Se recita 33 veces en esta forma de dhikr después de cada oración obligatoria."
},
{
  "id": "tahlil-despues-salah",
  "tabs": ["after-prayer"],
  "arabic": "لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ",
  "transliteration": "La ilaha illallahu wahdahu la sharika lah, lahul-mulku wa lahul-hamdu wa huwa 'ala kulli shay'in qadir.",
  "meaning": "No hay divinidad digna de adoración excepto Allah, Único y sin asociado. Suyo es el dominio, Suya es la alabanza y Él tiene poder sobre todas las cosas.",
  "goal": 1,
  "source": "Sahih Muslim 597a",
  "url": "https://sunnah.com/muslim:597a",
  "benefit": "Esta fórmula completa los cien recuerdos después de recitar 33 veces Subhanallah, 33 veces Alhamdulillah y 33 veces Allahu Akbar."
}
,
{
  "id": "ayat-al-kursi",
  "tabs": ["general", "after-prayer"],
  "arabic": "اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَنْ ذَا الَّذِي يَشْفَعُ عِنْدَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ",
  "transliteration": "Allahu la ilaha illa huwa al-hayyul-qayyum. La ta'khudhuhu sinatun wa la nawm. Lahu ma fis-samawati wa ma fil-ard. Man dhal-ladhi yashfa'u 'indahu illa bi-idhnih. Ya'lamu ma bayna aydihim wa ma khalfahum. Wa la yuhituna bi-shay'in min 'ilmihi illa bima sha'. Wasi'a kursiyyuhus-samawati wal-ard. Wa la ya'uduhu hifzuhuma wa huwal-'aliyyul-'azim.",
  "meaning": "Allah, no hay divinidad digna de adoración excepto Él, el Viviente, el Sustentador. No le afectan ni la somnolencia ni el sueño. A Él pertenece cuanto hay en los cielos y en la Tierra. ¿Quién puede interceder ante Él sin Su permiso? Conoce lo que hay delante y detrás de Sus criaturas. Ellas no abarcan nada de Su conocimiento salvo lo que Él quiere. Su Kursi abarca los cielos y la Tierra, y preservarlos no le cansa. Él es el Altísimo, el Grandioso.",
  "goal": 1,
  "source": "Corán 2:255; Sahih al-Bujari 2311",
  "url": "https://quran.com/2/255",
  "benefit": "Se recita después de las oraciones obligatorias y antes de dormir."
},
{
  "id": "akhir-al-baqara",
  "tabs": [
    "evening"
  ],
  "arabic": "آمَنَ الرَّسُولُ بِمَا أُنْزِلَ إِلَيْهِ مِنْ رَبِّهِ وَالْمُؤْمِنُونَ ۚ كُلٌّ آمَنَ بِاللَّهِ وَمَلَائِكَتِهِ وَكُتُبِهِ وَرُسُلِهِ لَا نُفَرِّقُ بَيْنَ أَحَدٍ مِنْ رُسُلِهِ ۚ وَقَالُوا سَمِعْنَا وَأَطَعْنَا ۖ غُفْرَانَكَ رَبَّنَا وَإِلَيْكَ الْمَصِيرُ ۝ لَا يُكَلِّفُ اللَّهُ نَفْسًا إِلَّا وُسْعَهَا ۚ لَهَا مَا كَسَبَتْ وَعَلَيْهَا مَا اكْتَسَبَتْ ۗ رَبَّنَا لَا تُؤَاخِذْنَا إِنْ نَسِينَا أَوْ أَخْطَأْنَا ۚ رَبَّنَا وَلَا تَحْمِلْ عَلَيْنَا إِصْرًا كَمَا حَمَلْتَهُ عَلَى الَّذِينَ مِنْ قَبْلِنَا ۚ رَبَّنَا وَلَا تُحَمِّلْنَا مَا لَا طَاقَةَ لَنَا بِهِ ۖ وَاعْفُ عَنَّا وَاغْفِرْ لَنَا وَارْحَمْنَا ۚ أَنْتَ مَوْلَانَا فَانْصُرْنَا عَلَى الْقَوْمِ الْكَافِرِينَ",
  "transliteration": "Amana-r-rasulu bima unzila ilayhi mir-rabbihi wal-mu'minun. Kullun amana billahi wa mala'ikatihi wa kutubihi wa rusulihi. La nufarriqu bayna ahadin min rusulih. Wa qalu sami'na wa ata'na, ghufranaka rabbana wa ilaykal-masir. La yukallifullahu nafsan illa wus'aha. Laha ma kasabat wa 'alayha maktasabat. Rabbana la tu'akhidhna in nasina aw akhta'na. Rabbana wa la tahmil 'alayna isran kama hamaltahu 'alal-ladhina min qablina. Rabbana wa la tuhammilna ma la taqata lana bih. Wa'fu 'anna, waghfir lana, warhamna. Anta mawlana fansurna 'alal-qawmil-kafirin.",
  "meaning": "El Mensajero cree en lo que le ha sido revelado por su Señor, y también los creyentes. Todos creen en Allah, Sus ángeles, Sus libros y Sus mensajeros. No hacemos distinción entre ninguno de Sus mensajeros. Y dicen: «Oímos y obedecemos. Concédenos Tu perdón, Señor nuestro, y a Ti es el retorno». Allah no exige a nadie por encima de su capacidad. Cada persona recibirá la recompensa de lo que haya hecho y cargará con las consecuencias de sus malas obras. «Señor nuestro, no nos castigues si olvidamos o nos equivocamos. Señor nuestro, no pongas sobre nosotros una carga como la que pusiste sobre quienes nos precedieron. Señor nuestro, no nos impongas aquello que no podamos soportar. Pasa por alto nuestras faltas, perdónanos y ten misericordia de nosotros. Tú eres nuestro Protector; auxílianos frente a la gente incrédula».",
  "goal": 1,
  "source": "Corán 2:285-286; Sahih al-Bujari 5009 y Sahih Muslim 808",
  "url": "https://quran.com/2/285-286",
  "benefit": "Los dos últimos versículos de Al-Baqara se recitan por la noche."
}
,
{
  "id": "istighfar-despues-salah",
  "tabs": ["after-prayer"],
  "arabic": "أَسْتَغْفِرُ اللَّهَ",
  "transliteration": "Astaghfirullah.",
  "meaning": "Pido perdón a Allah.",
  "goal": 3,
  "source": "Sahih Muslim 591",
  "url": "https://sunnah.com/muslim:591",
  "benefit": "Se dice tres veces inmediatamente después de terminar cada oración obligatoria."
},
{
  "id": "allahumma-antas-salam",
  "tabs": ["after-prayer"],
  "arabic": "اللَّهُمَّ أَنْتَ السَّلَامُ وَمِنْكَ السَّلَامُ تَبَارَكْتَ ذَا الْجَلَالِ وَالْإِكْرَامِ",
  "transliteration": "Allahumma antas-salamu wa minkas-salam, tabarakta dhal-jalali wal-ikram.",
  "meaning": "Allah, Tú eres la Paz y de Ti procede la paz. Bendito seas, Poseedor de majestad y honor.",
  "goal": 1,
  "source": "Sahih Muslim 591",
  "url": "https://sunnah.com/muslim:591",
  "benefit": "Se dice una vez después de pedir perdón tres veces al terminar cada oración obligatoria."
}
,
{
  "id": "la-mania-lima-ataita",
  "tabs": ["after-prayer"],
  "arabic": "لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، اللَّهُمَّ لَا مَانِعَ لِمَا أَعْطَيْتَ، وَلَا مُعْطِيَ لِمَا مَنَعْتَ، وَلَا يَنْفَعُ ذَا الْجَدِّ مِنْكَ الْجَدُّ",
  "transliteration": "La ilaha illallahu wahdahu la sharika lah, lahul-mulku wa lahul-hamdu wa huwa 'ala kulli shay'in qadir. Allahumma la mani'a lima a'tayta, wa la mu'tiya lima mana'ta, wa la yanfa'u dhal-jaddi minkal-jadd.",
  "meaning": "No hay divinidad digna de adoración excepto Allah, Único y sin asociado. Suyo es el dominio, Suya es la alabanza y Él tiene poder sobre todas las cosas. ¡Allah! Nadie puede impedir lo que Tú concedas, nadie puede conceder lo que Tú impidas, y la riqueza o el poder no pueden beneficiar a quien los posee frente a Ti.",
  "goal": 1,
  "source": "Sahih al-Bujari 844",
  "url": "https://sunnah.com/bukhari:844",
  "benefit": "El Profeta ﷺ decía esta súplica al terminar cada oración obligatoria."
}
,
{
  "id": "dua-huda-tuqa-afaf",
  "tabs": [
    "general"
  ],
  "arabic": "اللَّهُمَّ إِنِّي أَسْأَلُكَ الْهُدَى وَالتُّقَى وَالْعَفَافَ وَالْغِنَى",
  "transliteration": "Allahumma inni as'alukal-huda wat-tuqa wal-'afafa wal-ghina.",
  "meaning": "Allah, te pido guía, temor reverencial, castidad y autosuficiencia.",
  "goal": 1,
  "source": "Sahih Muslim 2721",
  "url": "https://sunnah.com/muslim:2721",
  "benefit": "Súplica profética para pedir guía, piedad, pureza y suficiencia."
}
,
{
  "id": "dhikr-tawhid-despues-salah",
  "tabs": ["after-prayer"],
  "arabic": "لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَلَا نَعْبُدُ إِلَّا إِيَّاهُ، لَهُ النِّعْمَةُ وَلَهُ الْفَضْلُ وَلَهُ الثَّنَاءُ الْحَسَنُ، لَا إِلَهَ إِلَّا اللَّهُ مُخْلِصِينَ لَهُ الدِّينَ وَلَوْ كَرِهَ الْكَافِرُونَ",
  "transliteration": "La ilaha illallahu wahdahu la sharika lah, lahul-mulku wa lahul-hamdu wa huwa 'ala kulli shay'in qadir. La hawla wa la quwwata illa billah. La ilaha illallah wa la na'budu illa iyyah. Lahuni'matu wa lahul-fadlu wa lahuth-thana'ul-hasan. La ilaha illallah mukhlisina lahud-dina wa law karihal-kafirun.",
  "meaning": "No hay divinidad digna de adoración excepto Allah, Único y sin asociado. Suyo es el dominio y Suya es la alabanza, y Él tiene poder sobre todas las cosas. No hay fuerza ni poder excepto por Allah. No hay divinidad digna de adoración excepto Allah y no adoramos sino a Él. Suya es la gracia, Suyo el favor y Suya la alabanza más hermosa. No hay divinidad digna de adoración excepto Allah; a Él dedicamos sinceramente nuestra religión, aunque eso disguste a los incrédulos.",
  "goal": 1,
  "source": "Sahih Muslim 594a",
  "url": "https://sunnah.com/muslim:594a",
  "benefit": "Dhikr transmitido para después de cada oración obligatoria."
}
,
{
  "id": "allahumma-a-inni-dhikr",
  "tabs": ["after-prayer"],
  "arabic": "اللَّهُمَّ أَعِنِّي عَلَى ذِكْرِكَ وَشُكْرِكَ وَحُسْنِ عِبَادَتِكَ",
  "transliteration": "Allahumma a'inni 'ala dhikrika wa shukrika wa husni 'ibadatik.",
  "meaning": "Allah, ayúdame a recordarte, agradecerte y adorarte de la mejor manera.",
  "goal": 1,
  "source": "Sunan Abi Dawud 1522",
  "url": "https://sunnah.com/abudawud:1522",
  "benefit": "El Profeta ﷺ aconsejó a Mu'adh ibn Jabal que no dejara esta súplica al terminar cada oración."
}
];

    section.innerHTML = `
      <button class="back" data-go="home">← Inicio</button>
      <div class="g-panel">
        <div class="g-title">🤲 Adhkar y súplicas de la Sunnah</div>
        <p class="g-muted">Invocaciones con sus referencias y objetivos de repetición.</p>
        <div class="g-controls">
          <button data-adhkar-tab="morning">🌅 Mañana</button>
          <button data-adhkar-tab="evening">🌇 Tarde</button>
          <button data-adhkar-tab="general">📿 Generales</button>
          <button data-adhkar-tab="after-prayer">🕌 Después de la oración</button>
        </div>
        <div id="gAdhkarList" class="g-list" style="margin-top:14px"></div>
      </div>`;

    let tab = "morning";

  function dayStamp() {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "Europe/Madrid",
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    }).formatToParts(new Date());
    const get = type => parts.find(part => part.type === type)?.value || "";
    return `${get("year")}-${get("month")}-${get("day")}`;
  }

    const list = $("gAdhkarList");

    const render = () => {
      const visible = items.filter(item => item.tabs.includes(tab));

      list.innerHTML = visible.map(item => {
        const key = "adhkar_count_" + tab + "_" + item.id + "_" + dayStamp();
        let count = Number(local.get(key, -1));

        if (!Number.isFinite(count) || count < 0) {
          const legacyKey = "adhkar_count_" + item.id + "_" + dayStamp();
          count = Math.max(0, Number(local.get(legacyKey, 0)) || 0);
          local.set(key, count);
        }

        count = Math.max(0, count);
        const pct = Math.min(100, count / item.goal * 100);
        const done = count >= item.goal;

        return `
          <article class="g-dua" data-adhkar-card="${item.id}">
            <div class="g-arabic" data-adhkar-part="arabic" dir="rtl">${item.arabic}</div>
            <p data-adhkar-part="transliteration"><strong>${item.transliteration}</strong></p>
            <p data-adhkar-part="translation">${item.meaning}</p>
            <p class="g-muted" data-adhkar-part="benefit">${item.benefit}</p>
            <p class="g-muted" data-adhkar-part="reference">Referencia: <a href="${item.url}" target="_blank" rel="noopener">${item.source}</a></p>
            <div class="g-row">
              <span>Tu progreso</span>
              <strong>${count} / ${item.goal}</strong>
            </div>
            <div style="height:7px;background:#e8e8e0;border-radius:20px;overflow:hidden;margin:8px 0 12px">
              <div style="height:100%;width:${pct}%;background:#d5b65c;border-radius:20px"></div>
            </div>
            <button class="g-tap g-adhkar-counter" data-adhkar-count="${item.id}" aria-label="Contar ${item.transliteration}">
              <span class="g-count">${count}</span>
              <span>${done ? "✓ OBJETIVO COMPLETADO" : "TOCA PARA CONTAR"}</span>
            </button>
            <div class="g-controls" style="margin-top:10px">
              <button data-adhkar-undo="${item.id}">↶ Deshacer</button>
              <button data-adhkar-reset="${item.id}">↻ Reiniciar</button>
              <button data-adhkar-copy="${item.id}">Copiar</button>
            </div>
          </article>`;
      }).join("") || '<p class="g-muted">No hay invocaciones en esta sección.</p>';
    };

    section.querySelectorAll("[data-adhkar-tab]").forEach(button => {
      button.onclick = () => {
        tab = button.dataset.adhkarTab;
        render();
      };
    });

    list.onclick = async event => {
      const countButton = event.target.closest("[data-adhkar-count]");
      const undoButton = event.target.closest("[data-adhkar-undo]");
      const resetButton = event.target.closest("[data-adhkar-reset]");
      const copyButton = event.target.closest("[data-adhkar-copy]");

      const id =
        countButton?.dataset.adhkarCount ||
        undoButton?.dataset.adhkarUndo ||
        resetButton?.dataset.adhkarReset ||
        copyButton?.dataset.adhkarCopy;

      if (!id) return;

      const item = items.find(entry => entry.id === id);
      if (!item) return;

      const key = "adhkar_count_" + tab + "_" + id + "_" + dayStamp();
      let count = Math.max(0, Number(local.get(key, 0)) || 0);

      if (countButton) {
        count++;
        local.set(key, count);
        if (navigator.vibrate) navigator.vibrate(20);
        if (count === item.goal && navigator.vibrate) {
          navigator.vibrate([100, 50, 100]);
        }
        render();
        return;
      }

      if (undoButton) {
        count = Math.max(0, count - 1);
        local.set(key, count);
        render();
        return;
      }

      if (resetButton) {
        if (confirm("¿Reiniciar el contador de esta súplica?")) {
          local.set(key, 0);
          render();
        }
        return;
      }

      if (copyButton) {
        try {
          await navigator.clipboard.writeText(item.arabic);
          copyButton.textContent = "Copiado ✓";
        } catch {
          copyButton.textContent = "No se pudo copiar";
        }
      }
    };

    render();
  }





  function qiblaScreen() {
    const section = $("qibla");
    if (!section) return;

    if (window.__alsQiblaCleanup) window.__alsQiblaCleanup();

    section.style.background = "#080c10";
    section.style.color = "#fff";

    section.innerHTML = `
      <div style="min-height:100%;padding:16px 12px 28px;background:radial-gradient(circle at 50% 38%,#25333b,#080c10 72%);color:white;text-align:center;box-sizing:border-box">
        <div style="max-width:440px;margin:auto;display:flex;align-items:center;justify-content:space-between">
          <button class="back" data-go="home" style="background:#ffffff12;color:white;border:1px solid #ffffff30;border-radius:12px;padding:8px 14px;font-size:21px">←</button>
          <div style="text-align:right">
            <div style="font-size:23px;font-weight:800">BRÚJULA QIBLA</div>
            <div style="font-size:13px;color:#aab8c0">بوصلة القبلة</div>
          </div>
        </div>

        <div style="font-size:13px;color:#b5c1c7;margin:20px auto 8px">
          Gira la tablet hasta que la aguja verde señale la Kaaba.
        </div>

        <div style="width:min(94vw,440px);margin:auto">
          <svg viewBox="0 0 400 400" width="100%" role="img" aria-label="Brújula Qibla con indicador de la Kaaba">
            <defs>
              <radialGradient id="qbg"><stop stop-color="#293941"/><stop offset=".75" stop-color="#111c22"/><stop offset="1" stop-color="#070b0e"/></radialGradient>
              <linearGradient id="qmetal" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f0f3f4"/><stop offset=".45" stop-color="#77858d"/><stop offset="1" stop-color="#dfe5e7"/></linearGradient>
              <linearGradient id="qgreen" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#8affc1"/><stop offset=".5" stop-color="#23d987"/><stop offset="1" stop-color="#087647"/></linearGradient>
              <filter id="qglow"><feGaussianBlur stdDeviation="4"/></filter>
            </defs>

            <circle cx="200" cy="200" r="190" fill="#000" opacity=".35"/>
            <circle cx="200" cy="200" r="184" fill="url(#qbg)" stroke="url(#qmetal)" stroke-width="5"/>
            <circle cx="200" cy="200" r="169" fill="none" stroke="#73828a" stroke-width="1.5"/>

            <!-- Escala geográfica: gira con la orientación del dispositivo -->
            <g id="gQiblaDial">
              <circle cx="200" cy="200" r="157" fill="none" stroke="#65757e" stroke-width="1"/>
              <g id="gQiblaTicks" stroke="#c1cbd0" stroke-linecap="round">
                ${Array.from({length:72},(_,i)=>{
                  const angle=i*5*Math.PI/180;
                  const major=i%18===0;
                  const medium=i%3===0;
                  const r1=major?145:(medium?150:153);
                  const r2=major?161:160;
                  const x1=200+Math.sin(angle)*r1;
                  const y1=200-Math.cos(angle)*r1;
                  const x2=200+Math.sin(angle)*r2;
                  const y2=200-Math.cos(angle)*r2;
                  return '<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke-width="'+(major?3:(medium?2:1))+'" opacity="'+(major?1:.65)+'"/>';
                }).join("")}
              </g>
              <g fill="#e1e9ed" font-size="16" font-weight="800" text-anchor="middle">
                <text x="200" y="65">N</text>
                <text x="200" y="344">S</text>
                <text x="345" y="205">E</text>
                <text x="55" y="205">O</text>
              </g>
            </g>

            <!-- Kaaba fija en la parte superior: punto al que debe llegar la aguja -->
            <g id="gQiblaKaaba">
              <circle cx="200" cy="38" r="25" fill="#20d987" opacity=".20" filter="url(#qglow)"/>
              <circle cx="200" cy="38" r="22" fill="#101a1f" stroke="#e1c77b" stroke-width="2.5"/>
              <g transform="translate(200 38)">
                <path d="M-12 -7 L0 -14 L12 -7 L0 0Z" fill="#d5d9d9" stroke="#fff" stroke-width=".8"/>
                <path d="M-12 -7 L0 0 V13 L-12 6Z" fill="#090d10" stroke="#b8c2c7" stroke-width=".8"/>
                <path d="M0 0 L12 -7 V6 L0 13Z" fill="#303a40" stroke="#c1c9cd" stroke-width=".8"/>
                <path d="M-11 -1 L0 5 L11 -1" fill="none" stroke="#d8b65e" stroke-width="2"/>
              </g>
            </g>

            <!-- Aguja verde móvil: apunta hacia la Kaaba al alinear el dispositivo -->
            <g id="gQiblaNeedle">
              <path d="M200 200 L188 65 Q200 48 212 65 Z" fill="#20d987" opacity=".35" filter="url(#qglow)"/>
              <path d="M200 200 L188 73 Q200 56 212 73 Z" fill="url(#qgreen)" stroke="#b9ffda" stroke-width="1.5"/>
              <path d="M200 200 L200 73 L212 73 Z" fill="#a5ffd0" opacity=".35"/>
              <path d="M200 200 L188 73 L200 88 Z" fill="#e1fff0" opacity=".28"/>
            </g>

            <circle cx="200" cy="200" r="19" fill="url(#qmetal)" stroke="#fff" stroke-width="2"/>
            <circle cx="200" cy="200" r="6" fill="#1b292e"/>
          </svg>
        </div>

        <div style="max-width:420px;margin:10px auto;padding:16px;background:#ffffff0b;border:1px solid #ffffff20;border-radius:18px">
          <div id="gQiblaStatus" aria-live="polite" style="font-size:14px;color:#dce7eb">Obteniendo ubicación…</div>
          <div style="display:flex;justify-content:center;gap:28px;margin-top:12px">
            <div>
              <div id="gQiblaBearing" style="font-size:29px;font-weight:800;color:#6cebad">—°</div>
              <div style="font-size:11px;color:#9eabb2">RUMBO QIBLA</div>
            </div>
            <div>
              <div id="gQiblaHeading" style="font-size:29px;font-weight:800;color:#fff">—°</div>
              <div style="font-size:11px;color:#9eabb2">TU ORIENTACIÓN</div>
            </div>
          </div>
          <div id="gQiblaSource" style="font-size:11px;color:#9eabb2;margin-top:10px">Esperando GPS y brújula</div>
        </div>

        <div id="gQiblaAlignment" style="font-size:15px;font-weight:800;color:#f0d58b;margin:12px auto">
          Esperando orientación…
        </div>

        <button id="gQiblaRecalibrate" type="button" style="display:block;width:min(100%,420px);margin:14px auto;padding:15px;border:0;border-radius:14px;background:linear-gradient(110deg,#08794d,#20bd7a);color:white;font-size:16px;font-weight:800">
          ↻ Recalibrar brújula
        </button>
      </div>`;

    const needle = $("gQiblaNeedle");
    const dial = $("gQiblaDial");
    const status = $("gQiblaStatus");
    const bearingLabel = $("gQiblaBearing");
    const headingLabel = $("gQiblaHeading");
    const source = $("gQiblaSource");
    const alignment = $("gQiblaAlignment");
    const button = $("gQiblaRecalibrate");

    let bearing = null;
    let heading = null;
    let busy = false;
    let sensorStarted = false;
    let destroyed = false;

    const norm = n => (n % 360 + 360) % 360;

    function render() {
      if (bearing === null) return;

      bearingLabel.textContent = bearing.toFixed(1) + "°";

      if (heading === null) {
        needle.setAttribute("transform", "rotate(" + bearing + " 200 200)");
        dial.setAttribute("transform", "rotate(0 200 200)");
        headingLabel.textContent = "—°";
        alignment.textContent = "Esperando señal de la brújula…";
        return;
      }

      // La aguja apunta al rumbo de la Qibla respecto al dispositivo.
      const relative = norm(bearing - heading);
      const signed = ((relative + 180) % 360) - 180;

      needle.setAttribute("transform", "rotate(" + signed + " 200 200)");
      dial.setAttribute("transform", "rotate(" + (-heading) + " 200 200)");
      headingLabel.textContent = heading.toFixed(0) + "°";

      if (Math.abs(signed) <= 5) {
        alignment.textContent = "✓ ¡QIBLA ALINEADA! Estás mirando hacia la Kaaba.";
        alignment.style.color = "#65f0a8";
        status.textContent = "Dirección correcta hacia la Kaaba.";
        status.style.color = "#65f0a8";
      } else {
        alignment.textContent = Math.abs(signed) <= 15
          ? "Casi alineado · gira suavemente"
          : (signed > 0 ? "Gira hacia la derecha →" : "← Gira hacia la izquierda");
        alignment.style.color = "#f0d58b";
        status.textContent = "Mueve el dispositivo hasta hacer coincidir la aguja con la Kaaba.";
        status.style.color = "#dce7eb";
      }
    }

    function onOrientation(event) {
      let value = null;

      if (Number.isFinite(event.webkitCompassHeading)) {
        value = event.webkitCompassHeading;
      } else if (
        Number.isFinite(event.alpha) &&
        (event.absolute === true || event.type === "deviceorientationabsolute")
      ) {
        value = 360 - event.alpha;
      }

      if (value === null || !Number.isFinite(value)) return;

      heading = norm(value);
      render();
    }

    function cleanup() {
      destroyed = true;
      window.removeEventListener("deviceorientation", onOrientation, true);
      window.removeEventListener("deviceorientationabsolute", onOrientation, true);
      document.removeEventListener("click", onNavigation);
      if (window.__alsQiblaCleanup === cleanup) window.__alsQiblaCleanup = null;
    }

    function onNavigation(event) {
      const nav = event.target.closest?.("[data-go]");
      if (nav && nav.dataset.go !== "qibla") cleanup();
    }

    window.__alsQiblaCleanup = cleanup;
    document.addEventListener("click", onNavigation);

    async function startSensor(fromTap) {
      if (typeof DeviceOrientationEvent === "undefined") {
        source.textContent = "El navegador no ofrece sensor de orientación.";
        return false;
      }

      if (typeof DeviceOrientationEvent.requestPermission === "function") {
        if (!fromTap) {
          source.textContent = "Pulsa recalibrar para autorizar el sensor.";
          return false;
        }
        const permission = await DeviceOrientationEvent.requestPermission();
        if (permission !== "granted") throw new Error("Permiso de brújula denegado.");
      }

      if (!sensorStarted) {
        window.addEventListener("deviceorientation", onOrientation, true);
        window.addEventListener("deviceorientationabsolute", onOrientation, true);
        sensorStarted = true;
      }
      return true;
    }

    function fallbackBearing(lat, lon) {
      const rad = Math.PI / 180;
      const p1 = lat * rad;
      const p2 = 21.422487 * rad;
      const dl = (39.826206 - lon) * rad;
      const y = Math.sin(dl);
      const x = Math.cos(p1) * Math.tan(p2) -
                Math.sin(p1) * Math.cos(dl);
      return norm(Math.atan2(y, x) / rad);
    }

    async function getBearing(lat, lon) {
      try {
        const url = "https://api.aladhan.com/v1/qibla/" +
          encodeURIComponent(lat) + "/" + encodeURIComponent(lon);
        const response = await fetch(url, {cache:"no-store"});
        if (!response.ok) throw new Error("API HTTP " + response.status);
        const json = await response.json();
        const value = Number(json?.data?.direction);
        if (json.code !== 200 || !Number.isFinite(value)) throw new Error("Respuesta inválida");
        source.textContent = "Rumbo obtenido de la API AlAdhan.";
        return norm(value);
      } catch (error) {
        source.textContent = "API no disponible: cálculo geográfico alternativo.";
        return fallbackBearing(lat, lon);
      }
    }

    async function activate(fromTap) {
      if (busy || destroyed) return;
      busy = true;
      button.disabled = true;
      status.textContent = "Calculando dirección y activando sensores…";

      try {
        await startSensor(fromTap);

        if (!navigator.geolocation) {
          throw new Error("La ubicación GPS no está disponible.");
        }

        const pos = await new Promise((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            enableHighAccuracy:true,
            timeout:25000,
            maximumAge:0
          });
        });

        bearing = await getBearing(pos.coords.latitude, pos.coords.longitude);
        render();

        if (heading === null) {
          status.textContent = "Rumbo calculado. Esperando señal del sensor.";
          alignment.textContent = "Activa la brújula para orientar la aguja.";
        }
      } catch (error) {
        status.textContent = error?.code === 1
          ? "Permite el acceso a la ubicación GPS."
          : error?.code === 2
            ? "No se pudo obtener GPS. Comprueba la ubicación."
            : error?.code === 3
              ? "Tiempo de espera agotado. Inténtalo de nuevo."
              : (error?.message || "No se pudo activar la brújula.");
        alignment.textContent = "Pulsa recalibrar para volver a intentarlo.";
      } finally {
        busy = false;
        button.disabled = false;
      }
    }

    button.addEventListener("click", () => {
      heading = null;
      render();
      activate(true);
    });

    // Arranque automático al entrar en la pantalla.
    setTimeout(() => {
      if (!destroyed) activate(false);
    }, 100);
  }

  /* ---------------- PODIOS ---------------- */
  async function loadActivityPodiums() {
    const section=$("podiums");
    if(!section)return;
    let panel=$("gActivityPodiums");
    if(!panel){
      panel=document.createElement("div");
      panel.id="gActivityPodiums";
      panel.className="g-panel";
      panel.innerHTML=`
        <div class="g-title">🏆 Actividad de la comunidad</div>
        <h3>📿 Podio de Tasbih</h3><div id="gTasbihPodium" class="g-list">Cargando...</div>
        <h3>🕌 Podio de rezos</h3><div id="gPrayerPodium" class="g-list">Cargando...</div>
        <p class="g-muted">Las clasificaciones dependen de los registros autorizados en Supabase.</p>`;
      section.appendChild(panel);
    }
    const client=db();
    if(!client){
      $("gTasbihPodium").textContent="Inicia sesión para consultar el podio.";
      $("gPrayerPodium").textContent="Inicia sesión para consultar el podio.";
      return;
    }
    async function load(rpc,id){
      const box=$(id);
      try{
        const {data,error}=await client.rpc(rpc,{p_period:"month"});
        if(error)throw error;
        if(!data?.length){box.textContent="Todavía no hay registros.";return;}
        box.innerHTML="";
        data.forEach(item=>{
          const row=document.createElement("div");
          row.className="g-row";
          const name=document.createElement("strong");
          name.textContent=`${item.rank_position??"—"}. ${item.display_name??"Miembro"}`;
          const score=document.createElement("span");
          score.textContent=String(item.repetitions??item.completed_prayers??item.repetition_count??item.prayer_count??item.total_count??item.count??0);
          row.append(name,score);box.appendChild(row);
        });
      }catch(err){
        console.error("Podio no disponible:",rpc,err);
        box.textContent="No se pudo cargar esta clasificación.";
      }
    }
    await Promise.all([
      load("get_tasbih_podium","gTasbihPodium"),
      load("get_prayer_podium","gPrayerPodium")
    ]);
  }

  /* ---------------- NAVEGACIÓN ---------------- */
  document.addEventListener("click",event=>{
    const target=event.target.closest("[data-go]");
    if(!target)return;
    const page=target.dataset.go;

    setTimeout(()=>{
      if(page==="tasbih")tasbihScreen();
      if(page==="prayers")prayerScreen();
      if(page==="quran")quranScreen();
      if(page==="adhkar")adhkarScreen();
      if(page==="qibla")qiblaScreen();
      if(page==="podiums")loadActivityPodiums();
    },80);
  });

  document.addEventListener("click",event=>{
    if(event.target.closest("#prayerGrid,#prayerHint,.hero")){
      const button=document.querySelector('[data-go="prayers"]');
      if(button)button.click();
    }
  });

  document.addEventListener("DOMContentLoaded",()=>{
    if($("tasbih")?.classList.contains("show")||$("tasbih")?.classList.contains("active"))tasbihScreen();
  });

  console.info("Integración Al-Sunnah cargada.");
})();
