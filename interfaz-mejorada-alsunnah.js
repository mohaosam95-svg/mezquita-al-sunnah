(() => {
  "use strict";
  if (window.__ALS_UI_MEJORADA__) return;
  window.__ALS_UI_MEJORADA__ = true;

  const $ = id => document.getElementById(id);
  const css = document.createElement("style");

  css.textContent = `
    /* RANKINGS */
    #podiums .rank-open {
      display:flex;width:100%;align-items:center;justify-content:space-between;
      gap:12px;padding:15px;border:1px solid #e6c875;border-radius:15px;
      background:linear-gradient(110deg,#fff9e7,#fff);
      color:#174c32;text-align:left;font-weight:800;
    }
    #podiums .rank-open .rank-crown {color:#b58a25;font-size:23px}
    #podiums .rank-details {padding-top:13px}
    #podiums .rank-details[hidden] {display:none}
    #podiums .rank-stairs {
      display:flex;align-items:flex-end;justify-content:center;gap:8px;
      padding:18px 4px 12px;min-height:180px;
    }
    #podiums .rank-step {
      flex:1;min-width:0;text-align:center;border-radius:13px 13px 5px 5px;
      padding:12px 5px 9px;overflow-wrap:anywhere;
      border:1px solid #ddd;background:#f3f4f4;
    }
    #podiums .rank-step.gold {height:150px;background:linear-gradient(#fff4c9,#f2d783);border-color:#d4ad45;order:2}
    #podiums .rank-step.silver {height:118px;background:linear-gradient(#f7f8fa,#dce1e6);border-color:#b9c1c8;order:1}
    #podiums .rank-step.bronze {height:96px;background:linear-gradient(#fff0e4,#dfb18e);border-color:#c58d62;order:3}
    #podiums .rank-step .medal {font-size:27px;display:block;margin-bottom:7px}
    #podiums .rank-step strong {display:block;font-size:12px;line-height:1.35}
    #podiums .rank-step small {display:block;margin-top:5px;font-weight:800}
    #podiums .rank-all-title {font-weight:800;color:#174c32;margin:14px 0 8px}
    #podiums .rank-row {margin-bottom:6px}
    #podiums .rank-row.first {border-color:#d5b04e}
    #podiums .rank-row.second {border-color:#b9c1c8}
    #podiums .rank-row.third {border-color:#c58d62}

    /* AJUSTES POR SECCIONES */
    #settings .settings-sections {
      display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;margin:12px 0;
    }
    #settings .settings-tab {
      padding:13px 9px;border:1px solid #dfe7df;border-radius:13px;
      background:#fff;color:#174c32;font-weight:750;text-align:left;
    }
    #settings .settings-tab.active {background:#0a4d2c;color:white;border-color:#0a4d2c}
    #settings .settings-panel[hidden] {display:none!important}
    #settings .settings-panel > h3 {margin-top:0}

    /* NAVEGACIÓN */
    .bottom button[data-go="quran"].selected {color:#0a4d2c;font-weight:800}
    .back {position:relative;z-index:2;min-height:38px;cursor:pointer}
    .bottom {z-index:20}

    /* CORÁN */
    #quran .qm-reading-controls {
      display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:12px 0;
      padding:12px;background:#fff;border:1px solid #e4dfcf;border-radius:12px;
    }
    #quran .qm-reading-controls label {font-size:13px}
    #quran .qm-reading-controls select {
      width:100%;padding:10px;border:1px solid #d9dfd5;border-radius:9px;background:#fff;
    }
    #quran .qm-reading-controls button {
      border:0;border-radius:9px;padding:10px;background:#14532d;color:#fff;font-weight:700;
    }
    #quran .qm-reading-controls button:disabled {opacity:.4}
    #quran .qm-sura-controls {
      display:grid;grid-template-columns:1fr auto auto;gap:7px;margin:9px 0;
    }
    #quran .qm-sura-controls select {
      min-width:0;width:100%;padding:10px;border:1px solid #d9dfd5;border-radius:9px;
    }
    #quran .qm-sura-controls button {
      border:0;border-radius:9px;padding:10px 12px;background:#14532d;color:white;font-weight:750;
    }
    #quran .qm-sura-controls .stop {background:#8c302b}
    #quran .qm-reading-controls .mode-active {background:#d6b65c;color:#352707}
    @media(max-width:390px) {
      #quran .qm-sura-controls {grid-template-columns:1fr 1fr}
      #quran .qm-sura-controls select {grid-column:1/-1}
    }
  `;
  document.head.append(css);

  /* BOTÓN DE INICIO */
  document.addEventListener("click", event => {
    const back = event.target.closest('.back[data-go="home"]');
    if (!back) return;
    setTimeout(() => {
      document.querySelectorAll(".view").forEach(v =>
        v.classList.toggle("show", v.id === "home")
      );
      window.scrollTo({top:0,behavior:"smooth"});
    }, 30);
  });

  /* RANKINGS: TARJETAS, PODIO Y LISTA */
  function prepareRankings() {
    const root = $("podiums");
    if (!root) return;

    root.querySelectorAll(".podium-card").forEach((card, index) => {
      const list = card.querySelector(".rank-list");
      const heading = card.querySelector("h3");
      if (!list || !heading) return;

      if (!card.dataset.uiPrepared) {
        card.dataset.uiPrepared = "1";
        const title = heading.textContent.trim();
        const intro = card.querySelector(".podium-intro");

        const open = document.createElement("button");
        open.className = "rank-open";
        open.type = "button";
        open.innerHTML = '<span></span><span class="rank-crown">👑</span>';
        open.querySelector("span").textContent = title.replace(/^🏆|^🕌|^📿|^📖/,"").trim();

        const details = document.createElement("div");
        details.className = "rank-details";
        details.hidden = true;
        const stairs = document.createElement("div");
        stairs.className = "rank-stairs";
        stairs.dataset.stairs = "1";
        const allTitle = document.createElement("div");
        allTitle.className = "rank-all-title";
        allTitle.textContent = "Todos los miembros";
        details.append(stairs,allTitle,list);

        heading.hidden = true;
        if (intro) intro.hidden = true;
        card.insertBefore(open,heading);
        card.append(details);

        open.addEventListener("click",() => {
          details.hidden = !details.hidden;
          open.querySelector(".rank-crown").textContent =
            details.hidden ? "👑" : "⌃";
        });
      }

      const stairs = card.querySelector("[data-stairs]");
      const rows = [...list.querySelectorAll(".rank-row")];
      const signature = rows.slice(0,3).map(x => x.innerText).join("|");
      if (stairs.dataset.signature === signature) return;
      stairs.dataset.signature = signature;
      stairs.replaceChildren();

      const positions = [
        {index:1,medal:"🥈",cls:"silver"},
        {index:0,medal:"🥇",cls:"gold"},
        {index:2,medal:"🥉",cls:"bronze"}
      ];

      positions.forEach(pos => {
        const row = rows[pos.index];
        const step = document.createElement("div");
        step.className = "rank-step " + pos.cls;
        step.innerHTML = '<span class="medal">'+pos.medal+'</span><strong></strong><small></small>';
        if (row) {
          step.querySelector("strong").textContent =
            row.querySelector(".rank-person strong")?.textContent ||
            row.innerText.split("\n")[0];
          step.querySelector("small").textContent =
            row.querySelector(".rank-score")?.textContent || "";
        } else {
          step.querySelector("strong").textContent = "Sin datos";
        }
        stairs.append(step);
      });
    });
  }

  /* AJUSTES: UN APARTADO CADA VEZ */
  function prepareSettings() {
    const root = $("settings");
    if (!root) return;

    const cards = [...root.querySelectorAll(":scope > .card")];
    if (!cards.length) return;

    let nav = root.querySelector(".settings-sections");
    if (!nav) {
      nav = document.createElement("div");
      nav.className = "settings-sections";
      const back = root.querySelector(".back");
      if (back) back.after(nav);
      else root.prepend(nav);
    }

    cards.forEach((card,index) => {
      if (!card.dataset.settingsId) {
        card.dataset.settingsId = "settings-" + index;
        card.classList.add("settings-panel");
      }
      const heading = card.querySelector("h3");
      const title = heading?.textContent.trim() || ("Ajustes " + (index+1));
      let button = nav.querySelector('[data-settings-target="'+card.dataset.settingsId+'"]');
      if (!button) {
        button = document.createElement("button");
        button.type = "button";
        button.className = "settings-tab";
        button.dataset.settingsTarget = card.dataset.settingsId;
        button.textContent = title;
        nav.append(button);
        button.addEventListener("click",() => showSettings(card.dataset.settingsId));
      }
    });

    if (!root.dataset.settingsStarted) {
      root.dataset.settingsStarted = "1";
      const first = cards.find(c => !c.hidden) || cards[0];
      showSettings(first.dataset.settingsId);
    }
  }

  function showSettings(id) {
    const root = $("settings");
    if (!root) return;
    root.querySelectorAll(".settings-panel").forEach(card => {
      card.hidden = card.dataset.settingsId !== id;
    });
    root.querySelectorAll(".settings-tab").forEach(button => {
      button.classList.toggle("active",button.dataset.settingsTarget === id);
    });
  }

  /* CORÁN: PÁGINA, ALEYA Y SURAH COMPLETA */
  let readingMode = "page";
  let ayahIndex = 0;
  let currentPageKey = "";
  let surahQueue = [];
  let surahPosition = 0;
  let surahPlaying = false;
  let quranObserver = null;

  function quranControls() {
    const root = $("quran");
    const content = $("qmContent");
    const audio = $("qmAudio");
    if (!root || !content || !audio) return;

    let controls = root.querySelector(".qm-reading-controls");
    if (!controls) {
      controls = document.createElement("div");
      controls.className = "qm-reading-controls";
      controls.innerHTML = `
        <label>Modo de lectura
          <select id="alsReadMode">
            <option value="page">Mushaf · Página completa</option>
            <option value="ayah">Aleya a aleya</option>
          </select>
        </label>
        <div style="display:flex;align-items:end;gap:6px">
          <button type="button" id="alsPrevAyah">← Anterior</button>
          <button type="button" id="alsNextAyah">Siguiente →</button>
        </div>`;
      const tools = root.querySelector(".qm-tools");
      if (tools) tools.after(controls);
      else content.before(controls);

      $("alsReadMode").onchange = e => {
        readingMode = e.target.value;
        ayahIndex = 0;
        updateAyahView();
      };
      $("alsPrevAyah").onclick = () => moveAyah(-1);
      $("alsNextAyah").onclick = () => moveAyah(1);
    }

    let suraControls = root.querySelector(".qm-sura-controls");
    if (!suraControls) {
      suraControls = document.createElement("div");
      suraControls.className = "qm-sura-controls";
      suraControls.innerHTML = `
        <select id="alsSurah"><option value="">Cargando suras...</option></select>
        <button type="button" id="alsPlaySurah">▶ Sura completa</button>
        <button type="button" class="stop" id="alsStopSurah">■ Stop</button>`;
      controls.after(suraControls);
      $("alsPlaySurah").onclick = playSurah;
      $("alsStopSurah").onclick = stopSurah;
      loadSurahList();
    }

    updateAyahView();
  }

  function getAyahCards() {
    return [...($("qmContent")?.querySelectorAll(".qm-ayah") || [])];
  }

  function updateAyahView() {
    const cards = getAyahCards();
    if (!cards.length) return;

    const page = $("qmPage")?.value || "1";
    if (page !== currentPageKey) {
      currentPageKey = page;
      ayahIndex = 0;
    }
    ayahIndex = Math.max(0,Math.min(ayahIndex,cards.length-1));

    cards.forEach((card,i) => {
      card.hidden = readingMode === "ayah" && i !== ayahIndex;
    });

    const prev = $("alsPrevAyah");
    const next = $("alsNextAyah");
    if (prev) prev.disabled = readingMode !== "ayah" || (ayahIndex === 0 && page === "1");
    if (next) next.disabled = readingMode !== "ayah" || ayahIndex === cards.length-1;

    const mode = $("alsReadMode");
    if (mode) mode.value = readingMode;
  }

  function moveAyah(delta) {
    const cards = getAyahCards();
    if (!cards.length) return;

    const next = ayahIndex + delta;
    if (next >= 0 && next < cards.length) {
      ayahIndex = next;
      updateAyahView();
      cards[ayahIndex].scrollIntoView({behavior:"smooth",block:"start"});
      return;
    }

    const pageButton = delta > 0 ? $("qmNext") : $("qmPrev");
    if (!pageButton || pageButton.disabled) return;
    pageButton.click();
    setTimeout(() => {
      ayahIndex = delta > 0 ? 0 : getAyahCards().length-1;
      updateAyahView();
      const current = getAyahCards()[ayahIndex];
      current?.scrollIntoView({behavior:"smooth",block:"start"});
    },650);
  }

  async function loadSurahList() {
    const select = $("alsSurah");
    if (!select) return;
    try {
      const response = await fetch("https://api.alquran.cloud/v1/surah");
      const json = await response.json();
      if (!json.data) throw new Error("No se pudo cargar el índice");
      select.replaceChildren();
      json.data.forEach(s => {
        const option = document.createElement("option");
        option.value = s.number;
        option.textContent = s.number + ". " + s.name + " — " + s.englishName;
        select.append(option);
      });
    } catch (error) {
      select.innerHTML = '<option value="">No se pudo cargar el índice</option>';
      console.error(error);
    }
  }

  async function playSurah() {
    const number = $("alsSurah")?.value;
    const reciter = $("qmReciter")?.value || "ar.alafasy";
    const audio = $("qmAudio");
    if (!number || !audio) return;

    stopSurah();
    $("qmStatus").textContent = "Preparando la sura completa...";
    try {
      const response = await fetch(
        "https://api.alquran.cloud/v1/surah/"+number+"/"+encodeURIComponent(reciter)
      );
      const json = await response.json();
      if (!json.data?.ayahs?.length) throw new Error("Audio no disponible");

      surahQueue = json.data.ayahs.map(a => a.audio).filter(Boolean);
      if (!surahQueue.length) throw new Error("No hay audios disponibles");

      surahPosition = 0;
      surahPlaying = true;
      await playSurahPart();
    } catch (error) {
      surahPlaying = false;
      $("qmStatus").textContent = "No se pudo iniciar la sura completa.";
      console.error(error);
    }
  }

  async function playSurahPart() {
    if (!surahPlaying || surahPosition >= surahQueue.length) {
      stopSurah(false);
      if ($("qmStatus")) $("qmStatus").textContent = "Sura completada.";
      return;
    }

    const audio = $("qmAudio");
    audio.src = surahQueue[surahPosition];
    $("qmStatus").textContent =
      "Sura completa · Aleya "+(surahPosition+1)+" de "+surahQueue.length;
    try {
      await audio.play();
    } catch (error) {
      surahPlaying = false;
      $("qmStatus").textContent = "Pulsa reproducir en el audio para continuar.";
      console.error(error);
    }
  }

  function stopSurah(reset = true) {
    surahPlaying = false;
    surahQueue = [];
    surahPosition = 0;
    const audio = $("qmAudio");
    if (audio) {
      audio.pause();
      if (reset) audio.currentTime = 0;
    }
    if ($("qmStatus") && reset) $("qmStatus").textContent = "Reproducción detenida.";
  }

  function installQuranAudio() {
    const audio = $("qmAudio");
    if (!audio || audio.dataset.surahHandler) return;
    audio.dataset.surahHandler = "1";
    audio.addEventListener("ended",() => {
      if (!surahPlaying) return;
      surahPosition++;
      playSurahPart();
    });
    audio.addEventListener("play",() => {
      if (surahPlaying) return;
    });
  }

  /* NAVEGACIÓN INFERIOR: CORÁN EN LUGAR DE REZOS */
  function updateBottomNav() {
    document.querySelectorAll(".bottom [data-go='prayers']").forEach(button => {
      button.dataset.go = "quran";
      button.innerHTML = '<span>📖</span>Corán';
      button.setAttribute("aria-label","Abrir el Corán");
    });
  }

  function refresh() {
    prepareRankings();
    prepareSettings();
    updateBottomNav();
    if ($("qmContent")) {
      quranControls();
      installQuranAudio();
    }
  }

  document.addEventListener("click",event => {
    const target = event.target.closest("[data-go]");
    if (target?.dataset.go === "podiums") setTimeout(prepareRankings,250);
    if (target?.dataset.go === "settings") setTimeout(prepareSettings,200);
    if (target?.dataset.go === "quran") {
      setTimeout(() => {
        refresh();
        quranObserver?.disconnect();
        const content = $("qmContent");
        if (content) {
          quranObserver = new MutationObserver(() => {
            quranControls();
            installQuranAudio();
          });
          quranObserver.observe(content,{childList:true});
        }
      },350);
      setTimeout(refresh,850);
    }
  });

  document.addEventListener("DOMContentLoaded",refresh);
  setTimeout(refresh,500);
  setTimeout(refresh,1500);
})();
