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
    .g-ring{width:min(78vw,310px);aspect-ratio:1;border-radius:50%;margin:24px auto;background:conic-gradient(#d5b65c 0%,#e8e8e0 0);padding:13px;display:grid;place-items:center;box-shadow:0 8px 25px #163c241c}
    .g-ring-inner{width:100%;height:100%;border-radius:50%;background:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;border:1px solid #eee}
    .g-count{font-size:58px;font-weight:800;color:#174c32}
    .g-tap{border:0;border-radius:50%;width:100%;height:100%;background:transparent;color:inherit}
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
    .g-dua{padding:15px;border:1px solid #e5e9e3;border-radius:14px;background:white}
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
    syncQueue = syncQueue.then(async () => {
      const client = db();
      if (!client) return;
      try {
        const { data: session } = await client.auth.getSession();
        if (!session?.session) return;
        const { error } = await client.rpc("record_tasbih_repetitions", { p_delta: delta });
        if (error) throw error;
      } catch (e) {
        console.error("Tasbih: no se pudo sincronizar:", e);
        const status = $("gTasbihStatus");
        if (status) status.textContent = "Guardado en este dispositivo; sincronización pendiente.";
      }
    });
    return syncQueue;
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
        <div class="g-ring" id="gRing"><div class="g-ring-inner">
          <button class="g-tap" id="gTap" aria-label="Contar dhikr">
            <div class="g-count" id="gCount">${count}</div>
            <div>TOCA PARA CONTAR</div>
          </button>
        </div></div>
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
        <p class="g-status" id="gTasbihStatus" aria-live="polite">Los recuentos se guardan en este dispositivo y se sincronizan al iniciar sesión.</p>
      </div>`;

    const update = () => {
      $("gCount").textContent = count;
      $("gRound").textContent = count;
      $("gTotal").textContent = total;
      const pct = Math.min(100, count / Math.max(1,goal) * 100);
      $("gRing").style.background = `conic-gradient(#d5b65c ${pct}%,#e8e8e0 ${pct}%)`;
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
      const client = db();
      if (!client) { $("gPrayerStatus").textContent = "Guardado localmente."; return; }
      try {
        const {data:session} = await client.auth.getSession();
        if (!session?.session) throw new Error("Inicia sesión para sincronizar.");
        const {error} = await client.rpc("record_prayer_completion", {
          p_prayer_date:dateKey,
          p_prayer_name:input.dataset.prayer,
          p_completed:input.checked
        });
        if (error) throw error;
        $("gPrayerStatus").textContent = "Registro sincronizado con tu cuenta.";
      } catch(err) {
        console.warn(err);
        $("gPrayerStatus").textContent = "Guardado localmente. No se pudo sincronizar.";
      }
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
    const section=$("adhkar");
    if(!section)return;
    const items=[
      ["أَسْتَغْفِرُ اللَّهَ","Astaghfirullah","Pido perdón a Allah.","100"],
      ["سُبْحَانَ اللَّهِ وَبِحَمْدِهِ","Subhan Allah wa bihamdihi","Glorificado y alabado sea Allah.","100"],
      ["اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ","Allahumma salli ala Muhammad","Allah, bendice a Muhammad.","33"],
      ["رَضِيتُ بِاللَّهِ رَبًّا وَبِالإِسْلَامِ دِينًا وَبِمُحَمَّدٍ نَبِيًّا","Raditu billahi rabban...","Estoy complacido con Allah como Señor, el Islam como religión y Muhammad como profeta.","3"],
      ["بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ","Bismillah alladhi la yadurru...","En el nombre de Allah, con cuyo nombre nada puede perjudicar.","3"]
    ];
    section.innerHTML=`
      <button class="back" data-go="home">← Inicio</button>
      <div class="g-panel"><div class="g-title">🤲 Adhkar y súplicas</div>
      <p class="g-muted">Recuerdos para la mañana y la tarde</p>
      <div class="g-controls"><button data-adhkar-tab="morning">Mañana</button><button data-adhkar-tab="evening">Tarde</button><button data-adhkar-tab="general">General</button></div>
      <div id="gAdhkarList" class="g-list" style="margin-top:12px"></div></div>`;
    let tab="morning";
    const render=()=>{
      $("gAdhkarList").innerHTML=items.map((it,i)=>`
        <article class="g-dua"><div class="g-arabic">${it[0]}</div>
        <p><strong>${it[1]}</strong></p><p>${it[2]}</p>
        <p class="g-muted">Recomendación de repetición: ${it[3]}</p>
        <button class="g-chip" data-copy-dua="${i}">Copiar súplica</button></article>`).join("");
    };
    section.querySelectorAll("[data-adhkar-tab]").forEach(b=>b.onclick=()=>{tab=b.dataset.adhkarTab;render();});
    $("gAdhkarList").onclick=async e=>{
      const b=e.target.closest("[data-copy-dua]");
      if(!b)return;
      try { await navigator.clipboard.writeText(items[Number(b.dataset.copyDua)][0]); b.textContent="Copiado"; }
      catch { b.textContent="No se pudo copiar"; }
    };
    render();
  }

  /* ---------------- QIBLA ---------------- */
  function qiblaScreen() {
    const section=$("qibla");
    if(!section)return;
    section.innerHTML=`
      <button class="back" data-go="home">← Inicio</button>
      <div class="g-panel"><div class="g-title">🧭 Dirección de la Qibla</div>
      <p class="g-muted">La dirección se calcula desde la ubicación que autorices.</p>
      <div class="g-compass"><div id="gQiblaNeedle" class="g-needle">↑</div></div>
      <h2 id="gQiblaBearing" class="g-title">—</h2>
      <p id="gQiblaStatus" class="g-status">Pulsa para calcular la dirección.</p>
      <button id="gQiblaLocate" class="g-main-btn">Usar mi ubicación</button>
      <p class="g-muted">La ubicación solo se solicita al pulsar el botón.</p></div>`;
    $("gQiblaLocate").onclick=()=>{
      if(!navigator.geolocation){$("gQiblaStatus").textContent="GPS no disponible.";return;}
      $("gQiblaStatus").textContent="Obteniendo ubicación...";
      navigator.geolocation.getCurrentPosition(pos=>{
        const lat=pos.coords.latitude*Math.PI/180;
        const lon=pos.coords.longitude*Math.PI/180;
        const kaabaLat=21.422487*Math.PI/180;
        const kaabaLon=39.826206*Math.PI/180;
        const dLon=kaabaLon-lon;
        const y=Math.sin(dLon);
        const x=Math.cos(lat)*Math.tan(kaabaLat)-Math.sin(lat)*Math.cos(dLon);
        const bearing=(Math.atan2(y,x)*180/Math.PI+360)%360;
        $("gQiblaBearing").textContent=`${bearing.toFixed(1)}° desde el norte`;
        $("gQiblaNeedle").style.transform=`rotate(${bearing}deg)`;
        $("gQiblaStatus").textContent="Dirección calculada. Orienta el dispositivo hacia el indicador.";
      },err=>{
        $("gQiblaStatus").textContent=err.code===1?"Permiso de ubicación denegado.":"No se pudo obtener la ubicación.";
      },{enableHighAccuracy:true,timeout:20000,maximumAge:0});
    };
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

    if(page==="home" && quranRead.size > 0){
      setTimeout(askSaveQuranReading,80);
    }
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
