
(() => {
"use strict";
if (window.__ALSUNNAH_INTEGRACION_TOTAL__) return;
window.__ALSUNNAH_INTEGRACION_TOTAL__ = true;

const $ = id => document.getElementById(id);
const read = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem("als_" + key)) ?? fallback; }
  catch { return fallback; }
};
const save = (key, value) => {
  try { localStorage.setItem("als_" + key, JSON.stringify(value)); }
  catch (e) { console.error("No se pudo guardar", e); }
};
const today = () => new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Madrid",
  year: "numeric", month: "2-digit", day: "2-digit"
}).format(new Date());

const adhkar = [
  {
    id:"morning", name:"Adhkar de la mañana", icon:"🌅",
    items:[
      ["morning-1","أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ","Hemos amanecido y el dominio pertenece a Allah.","1"],
      ["morning-2","اللَّهُمَّ بِكَ أَصْبَحْنَا وَبِكَ أَمْسَيْنَا","Oh Allah, por Ti amanecemos y por Ti anochecemos.","1"],
      ["morning-3","سُبْحَانَ اللَّهِ وَبِحَمْدِهِ","Glorificado sea Allah y alabado sea.","100"],
      ["morning-4","أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ","Pido perdón a Allah y me arrepiento ante Él.","100"],
      ["morning-5","رَضِيتُ بِاللَّهِ رَبًّا وَبِالإِسْلَامِ دِينًا وَبِمُحَمَّدٍ ﷺ نَبِيًّا","Estoy complacido con Allah como Señor, el Islam como religión y Muhammad ﷺ como profeta.","3"]
    ]
  },
  {
    id:"evening", name:"Adhkar de la tarde", icon:"🌇",
    items:[
      ["evening-1","أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ","Hemos llegado a la tarde y el dominio pertenece a Allah.","1"],
      ["evening-2","اللَّهُمَّ بِكَ أَمْسَيْنَا وَبِكَ أَصْبَحْنَا","Oh Allah, por Ti anochecemos y por Ti amanecemos.","1"],
      ["evening-3","سُبْحَانَ اللَّهِ وَبِحَمْدِهِ","Glorificado sea Allah y alabado sea.","100"],
      ["evening-4","أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ","Pido perdón a Allah y me arrepiento ante Él.","100"],
      ["evening-5","رَضِيتُ بِاللَّهِ رَبًّا وَبِالإِسْلَامِ دِينًا وَبِمُحَمَّدٍ ﷺ نَبِيًّا","Estoy complacido con Allah como Señor, el Islam como religión y Muhammad ﷺ como profeta.","3"]
    ]
  },
  {
    id:"general", name:"Adhkar generales", icon:"🤲",
    items:[
      ["general-1","سُبْحَانَ اللَّهِ","Glorificado sea Allah.","33"],
      ["general-2","الْحَمْدُ لِلَّهِ","Alabado sea Allah.","33"],
      ["general-3","اللَّهُ أَكْبَرُ","Allah es el más grande.","33"],
      ["general-4","لَا إِلَهَ إِلَّا اللَّهُ","No hay divinidad digna de adoración excepto Allah.","1"],
      ["general-5","أَسْتَغْفِرُ اللَّهَ","Pido perdón a Allah.","100"]
    ]
  },
  {
    id:"after-prayer", name:"Después de la oración", icon:"🕌",
    items:[
      ["after-1","أَسْتَغْفِرُ اللَّهَ","Pido perdón a Allah.","3"],
      ["after-2","اللَّهُمَّ أَنْتَ السَّلَامُ وَمِنْكَ السَّلَامُ تَبَارَكْتَ يَا ذَا الْجَلَالِ وَالإِكْرَامِ","Oh Allah, Tú eres la Paz y de Ti procede la paz. Bendito seas, Poseedor de majestad y generosidad.","1"],
      ["after-3","سُبْحَانَ اللَّهِ","Glorificado sea Allah.","33"],
      ["after-4","الْحَمْدُ لِلَّهِ","Alabado sea Allah.","33"],
      ["after-5","اللَّهُ أَكْبَرُ","Allah es el más grande.","33"],
      ["after-6","لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ","No hay divinidad excepto Allah, Único, sin asociados.","1"]
    ]
  }
];

let currentTab = "morning";
const counts = read("adhkar_counts", {});
const day = today();
const key = id => day + "_" + id;
const esc = s => String(s).replace(/[&<>"']/g, c =>
  ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])
);

function style() {
  if ($("als-integracion-style")) return;
  const s = document.createElement("style");
  s.id = "als-integracion-style";
  s.textContent = `
  #adhkar .als-tabs{display:grid;grid-template-columns:repeat(2,1fr);gap:7px;margin:12px 0}
  #adhkar .als-tab{border:1px solid #dce7dc;background:#fff;color:#14532d;border-radius:11px;padding:11px;font-weight:700}
  #adhkar .als-tab.active{background:#0a4d2c;color:white}
  #adhkar .als-dhikr{border:1px solid #e1e8e2;border-radius:14px;padding:13px;margin:10px 0;background:#fff}
  #adhkar .als-ar{font-family:serif;font-size:27px;line-height:2;text-align:center;direction:rtl;color:#174c32}
  #adhkar .als-translation{font-size:14px;color:#59685d;margin:8px 0}
  #adhkar .als-counter{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:10px}
  #adhkar .als-counter button{border:0;border-radius:10px;padding:10px 15px;background:#0a4d2c;color:white;font-weight:700}
  #adhkar .als-counter .als-reset{background:#f4e9e7;color:#9b342e}
  #adhkar .als-number{font-size:20px;font-weight:850;color:#14532d}
  #adhkar .als-progress{height:7px;background:#e8eee9;border-radius:20px;overflow:hidden;margin-top:9px}
  #adhkar .als-progress i{display:block;height:100%;background:#c9a84e}
  #qibla .als-qibla{font-size:30px;font-weight:800;color:#14532d;text-align:center;padding:18px}
  #qibla .als-qibla small{display:block;font-size:14px;font-weight:400;color:#66736a}
  #settings .als-setting-note{font-size:12px;color:#66736a}
  `;
  document.head.append(s);
}

function renderAdhkar() {
  const section = $("adhkar");
  if (!section) return;
  const group = adhkar.find(x => x.id === currentTab);
  section.innerHTML = `
    <button class="back" data-go="home">← Inicio</button>
    <div class="card">
      <h3>🤲 Adhkar y recuerdos de Allah</h3>
      <p class="muted">Selecciona una categoría y lleva tu contador diario.</p>
      <div class="als-tabs">
        ${adhkar.map(x => `<button class="als-tab ${x.id===currentTab?"active":""}" data-tab="${x.id}">${x.icon} ${esc(x.name)}</button>`).join("")}
      </div>
      <div id="alsAdhkarItems"></div>
      <p class="muted">Los contadores se guardan en este dispositivo y se reinician al cambiar el día.</p>
    </div>`;
  const list = $("alsAdhkarItems");
  group.items.forEach(item => {
    const [id, arabic, translation, goalText] = item;
    const goal = Number(goalText);
    const n = Math.min(goal, Math.max(0, Number(counts[key(id)]) || 0));
    const card = document.createElement("article");
    card.className = "als-dhikr";
    card.innerHTML = `
      <div class="als-ar">${esc(arabic)}</div>
      <div class="als-translation">${esc(translation)}</div>
      <div class="als-counter">
        <button data-count="${esc(id)}">＋ Contar</button>
        <span class="als-number" id="count-${esc(id)}">${n} / ${goal}</span>
        <button class="als-reset" data-reset="${esc(id)}">↻</button>
      </div>
      <div class="als-progress"><i id="progress-${esc(id)}" style="width:${Math.round(n/goal*100)}%"></i></div>`;
    list.append(card);
  });
  section.querySelectorAll("[data-tab]").forEach(b => b.onclick = () => {
    currentTab = b.dataset.tab; renderAdhkar();
  });
  section.querySelectorAll("[data-count]").forEach(b => b.onclick = () => {
    const id = b.dataset.count;
    const item = group.items.find(x => x[0] === id);
    const goal = Number(item[3]);
    counts[key(id)] = Math.min(goal, (Number(counts[key(id)]) || 0) + 1);
    save("adhkar_counts", counts);
    updateCount(id, goal);
  });
  section.querySelectorAll("[data-reset]").forEach(b => b.onclick = () => {
    const id = b.dataset.reset;
    counts[key(id)] = 0;
    save("adhkar_counts", counts);
    updateCount(id, Number(group.items.find(x => x[0] === id)[3]));
  });
}
function updateCount(id, goal) {
  const n = Number(counts[key(id)]) || 0;
  const label = $("count-" + id), bar = $("progress-" + id);
  if (label) label.textContent = n + " / " + goal;
  if (bar) bar.style.width = Math.round(n / goal * 100) + "%";
}

function bearing(lat, lon) {
  const rad = Math.PI / 180;
  const kaabaLat = 21.4225 * rad, kaabaLon = 39.8262 * rad;
  const p = lat * rad, dl = kaabaLon - lon * rad;
  const y = Math.sin(dl);
  const x = Math.cos(p) * Math.tan(kaabaLat) - Math.sin(p) * Math.cos(dl);
  return (Math.atan2(y, x) / rad + 360) % 360;
}
function renderQibla() {
  const section = $("qibla");
  if (!section || $("alsQiblaPanel")) return;
  const box = document.createElement("div");
  box.className = "card"; box.id = "alsQiblaPanel";
  box.innerHTML = `<h3>🧭 Dirección de la Qibla</h3>
    <p class="muted">Obtén tu ubicación para calcular la dirección desde tu posición hacia la Kaaba.</p>
    <button class="btn" id="alsQiblaCalculate">Calcular con GPS</button>
    <div id="alsQiblaResult" class="als-qibla">—<small>Esperando ubicación</small></div>
    <p class="als-setting-note">El cálculo indica el rumbo geográfico desde el norte. La brújula del dispositivo puede necesitar calibración.</p>`;
  section.append(box);
  $("alsQiblaCalculate").onclick = () => {
    const result = $("alsQiblaResult");
    if (!navigator.geolocation) { result.textContent = "GPS no disponible en este dispositivo."; return; }
    result.textContent = "Obteniendo ubicación...";
    navigator.geolocation.getCurrentPosition(pos => {
      const deg = bearing(pos.coords.latitude, pos.coords.longitude);
      result.innerHTML = `${deg.toFixed(1)}°<small>Rumbo desde el norte hacia La Meca</small>`;
      save("qibla_last", {bearing:deg, at:new Date().toISOString()});
    }, err => {
      result.textContent = err.code === 1 ? "Permiso de ubicación denegado." : "No se pudo obtener la ubicación.";
    }, {enableHighAccuracy:true, timeout:15000, maximumAge:60000});
  };
}

function persistSettings() {
  const ids = ["city","lat","lon","method","asr","preAlert","onTimeAlert","voice","language"];
  const settings = read("app_settings", {});
  ids.forEach(id => {
    const el = $(id);
    if (!el) return;
    settings[id] = el.type === "checkbox" ? el.checked : el.value;
    el.addEventListener("change", () => {
      settings[id] = el.type === "checkbox" ? el.checked : el.value;
      save("app_settings", settings);
    });
  });
  Object.entries(settings).forEach(([id,value]) => {
    const el = $(id);
    if (!el || value === undefined) return;
    if (el.type === "checkbox") el.checked = !!value;
    else el.value = value;
  });
  const button = $("saveLocation");
  if (button && !button.dataset.alsBound) {
    button.dataset.alsBound = "1";
    button.addEventListener("click", () => {
      ids.forEach(id => {
        const el = $(id);
        if (el) settings[id] = el.type === "checkbox" ? el.checked : el.value;
      });
      save("app_settings", settings);
    });
  }
}

function init() {
  style();
  renderAdhkar();
  renderQibla();
  persistSettings();
  document.addEventListener("click", e => {
    const go = e.target.closest("[data-go]");
    if (go && go.dataset.go === "adhkar") setTimeout(renderAdhkar, 0);
    if (go && go.dataset.go === "qibla") setTimeout(renderQibla, 0);
  });
  if ("serviceWorker" in navigator && location.protocol === "https:") {
    navigator.serviceWorker.register("./sw.js").catch(err => console.warn("Service worker", err));
  }
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
else init();
})();
