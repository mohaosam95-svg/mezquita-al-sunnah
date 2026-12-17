(() => {
  if (window.__alsMushafInstalled) return;
  window.__alsMushafInstalled = true;

  const API = 'https://api.alquran.cloud/v1';
  const TOTAL_PAGES = 604;
  const translations = {
    es: 'es.cortes',
    en: 'en.asad',
    fr: 'fr.hamidullah'
  };

  let page = 1;
  let language = localStorage.getItem('als_mushaf_language') || 'es';
  let theme = localStorage.getItem('als_mushaf_theme') || 'light';
  let reciter = localStorage.getItem('als_mushaf_reciter') || 'ar.alafasy';
  let controlsTimer = null;
  let controlsVisible = false;
  let currentAyah = null;
  let pageAyahs = [];
  let audio = new Audio();
  let opened = false;

  const css = `
  #als-mushaf {
    position:fixed; inset:0; z-index:99990;
    display:none; flex-direction:column;
    background:var(--qm-bg); color:var(--qm-text);
    font-family:Arial,sans-serif;
  }
  #als-mushaf.light { --qm-bg:#fff; --qm-text:#171717; --qm-muted:#777; --qm-paper:#fff; }
  #als-mushaf.dark { --qm-bg:#101010; --qm-text:#f2f0e9; --qm-muted:#aaa; --qm-paper:#101010; }
  #als-mushaf .qm-page {
    flex:1; overflow-y:auto; overscroll-behavior:contain;
    padding:24px 20px 90px; background:var(--qm-paper);
  }
  #als-mushaf .qm-page-head {
    text-align:center; color:var(--qm-muted); font-size:12px;
    padding:5px 0 18px; border-bottom:1px solid currentColor;
    margin-bottom:18px;
  }
  #als-mushaf .qm-arabic {
    direction:rtl; text-align:justify; text-align-last:center;
    font-family:"Amiri","Noto Naskh Arabic",serif;
    font-size:29px; line-height:2.15; word-spacing:3px;
  }
  #als-mushaf .qm-ayah {
    display:inline; cursor:pointer; border-radius:5px;
  }
  #als-mushaf .qm-ayah.selected { background:rgba(197,160,68,.22); }
  #als-mushaf .qm-end {
    color:#b18b36; font-size:.75em; white-space:nowrap;
    padding:0 3px;
  }
  #als-mushaf .qm-page-foot {
    text-align:center; color:var(--qm-muted);
    font-size:12px; margin-top:25px;
  }
  #als-mushaf .qm-controls {
    position:absolute; bottom:0; left:0; right:0;
    display:flex; justify-content:space-around; align-items:center;
    padding:12px 18px calc(12px + env(safe-area-inset-bottom));
    background:rgba(20,20,20,.88);
    opacity:0; pointer-events:none; transition:opacity .2s;
  }
  #als-mushaf.controls-visible .qm-controls {
    opacity:1; pointer-events:auto;
  }
  #als-mushaf .qm-controls button {
    border:0; background:transparent; color:#fff;
    font-size:23px; padding:7px 18px; cursor:pointer;
  }
  #als-mushaf .qm-panel {
    display:none; position:absolute; z-index:3; left:12px; right:12px;
    bottom:75px; max-height:65%; overflow:auto;
    padding:18px; border-radius:14px;
    background:var(--qm-bg); color:var(--qm-text);
    box-shadow:0 3px 22px #0005; border:1px solid #b18b36;
  }
  #als-mushaf .qm-panel.open { display:block; }
  #als-mushaf .qm-panel button,
  #als-mushaf .qm-panel select,
  #als-mushaf .qm-panel input {
    margin:5px; padding:9px; border-radius:8px;
    border:1px solid #aaa; background:var(--qm-bg);
    color:var(--qm-text);
  }
  #als-mushaf .qm-panel p { line-height:1.7; }
  #als-mushaf .qm-panel .qm-panel-ar {
    direction:rtl; font-size:24px; line-height:1.9;
  }
  #als-mushaf .qm-loading {
    text-align:center; padding:30px; color:var(--qm-muted);
  }
  #als-mushaf .qm-error { color:#b33; text-align:center; padding:20px; }
  @media(max-width:500px) {
    #als-mushaf .qm-page { padding:18px 15px 85px; }
    #als-mushaf .qm-arabic { font-size:26px; line-height:2.05; }
  }`;

  function installStyle() {
    if (document.getElementById('als-mushaf-style')) return;
    const s = document.createElement('style');
    s.id = 'als-mushaf-style';
    s.textContent = css;
    document.head.appendChild(s);
  }

  function build() {
    if (document.getElementById('als-mushaf')) return;

    const root = document.createElement('section');
    root.id = 'als-mushaf';
    root.className = theme;
    root.innerHTML = `
      <main class="qm-page" id="als-mushaf-page">
        <div class="qm-page-head" id="als-page-heading">MUSHAF · PÁGINA 1</div>
        <div class="qm-arabic" id="als-page-text"></div>
        <div class="qm-page-foot" id="als-page-foot"></div>
      </main>
      <div class="qm-panel" id="als-settings">
        <h3>⚙ Ajustes del Mushaf</h3>
        <p>Tema</p>
        <select id="als-theme">
          <option value="light">Claro</option>
          <option value="dark">Oscuro</option>
        </select>
        <p>Idioma de traducción</p>
        <select id="als-language">
          <option value="es">Español</option>
          <option value="en">English</option>
          <option value="fr">Français</option>
        </select>
        <p>Recitador</p>
        <select id="als-reciter">
          <option value="ar.alafasy">Mishary Alafasy</option>
          <option value="ar.abdurrahmaansudais">Abdurrahman Al-Sudais</option>
          <option value="ar.mahermuaiqly">Maher Al Muaiqly</option>
        </select>
        <p>Número de página</p>
        <input id="als-goto-page" type="number" min="1" max="604" value="1">
        <button id="als-goto">Ir a página</button>
        <button id="als-close-settings">Cerrar</button>
      </div>
      <div class="qm-panel" id="als-ayah-panel">
        <h3 id="als-ayah-title">Aleya</h3>
        <p class="qm-panel-ar" id="als-ayah-ar"></p>
        <p id="als-ayah-translation"></p>
        <hr>
        <h4>Tafsir</h4>
        <p id="als-ayah-tafsir">Cargando tafsir…</p>
        <button id="als-play-ayah">▶ Reproducir aleya</button>
        <button id="als-stop-ayah">■ Detener</button>
        <button id="als-close-ayah">Cerrar</button>
      </div>
      <nav class="qm-controls" id="als-controls">
        <button id="als-home" aria-label="Inicio">⌂</button>
        <button id="als-prev" aria-label="Página anterior">‹</button>
        <span id="als-page-number" style="color:white;font-size:13px">1 / 604</span>
        <button id="als-next" aria-label="Página siguiente">›</button>
        <button id="als-settings-button" aria-label="Ajustes">⚙</button>
      </nav>`;
    document.body.appendChild(root);

    root.querySelector('#als-theme').value = theme;
    root.querySelector('#als-language').value = language;
    root.querySelector('#als-reciter').value = reciter;

    root.querySelector('#als-theme').addEventListener('change', e => {
      theme = e.target.value;
      localStorage.setItem('als_mushaf_theme', theme);
      root.className = theme;
    });
    root.querySelector('#als-language').addEventListener('change', e => {
      language = e.target.value;
      localStorage.setItem('als_mushaf_language', language);
      loadPage(page);
    });
    root.querySelector('#als-reciter').addEventListener('change', e => {
      reciter = e.target.value;
      localStorage.setItem('als_mushaf_reciter', reciter);
    });
    root.querySelector('#als-goto').addEventListener('click', () => {
      const n = Number(root.querySelector('#als-goto-page').value);
      if (n >= 1 && n <= TOTAL_PAGES) {
        closePanels();
        loadPage(n);
      }
    });
    root.querySelector('#als-close-settings').addEventListener('click', closePanels);
    root.querySelector('#als-close-ayah').addEventListener('click', closePanels);
    root.querySelector('#als-settings-button').addEventListener('click', () => {
      togglePanel('als-settings');
    });
    root.querySelector('#als-prev').addEventListener('click', () => {
      if (page > 1) loadPage(page - 1);
    });
    root.querySelector('#als-next').addEventListener('click', () => {
      if (page < TOTAL_PAGES) loadPage(page + 1);
    });
    root.querySelector('#als-home').addEventListener('click', goHome);
    root.querySelector('#als-play-ayah').addEventListener('click', playSelected);
    root.querySelector('#als-stop-ayah').addEventListener('click', () => {
      audio.pause(); audio.currentTime = 0;
    });

    root.addEventListener('click', e => {
      if (e.target.closest('button,select,input,.qm-panel')) return;
      if (e.target.closest('.qm-ayah')) return;
      toggleControls();
    });

    root.querySelector('#als-page-text').addEventListener('click', e => {
      const ayah = e.target.closest('.qm-ayah');
      if (ayah) openAyah(Number(ayah.dataset.number));
    });
  }

  function closePanels() {
    document.querySelectorAll('#als-mushaf .qm-panel').forEach(p => p.classList.remove('open'));
  }

  function togglePanel(id) {
    const panel = document.getElementById(id);
    const wasOpen = panel.classList.contains('open');
    closePanels();
    if (!wasOpen) panel.classList.add('open');
    showControls();
  }

  function showControls() {
    const root = document.getElementById('als-mushaf');
    if (!root) return;
    controlsVisible = true;
    root.classList.add('controls-visible');
    clearTimeout(controlsTimer);
    controlsTimer = setTimeout(() => {
      controlsVisible = false;
      root.classList.remove('controls-visible');
    }, 5000);
  }

  function toggleControls() {
    const root = document.getElementById('als-mushaf');
    if (!root) return;
    if (controlsVisible) {
      controlsVisible = false;
      clearTimeout(controlsTimer);
      root.classList.remove('controls-visible');
    } else showControls();
  }

  async function getJson(url) {
    const response = await fetch(url);
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const json = await response.json();
    if (json.code && json.code !== 200) throw new Error(json.status || 'Error de API');
    return json.data;
  }

  async function loadPage(number) {
    page = Math.max(1, Math.min(TOTAL_PAGES, number));
    const text = document.getElementById('als-page-text');
    const heading = document.getElementById('als-page-heading');
    const footer = document.getElementById('als-page-foot');
    if (!text) return;

    document.getElementById('als-page-number').textContent = `${page} / 604`;
    document.getElementById('als-goto-page').value = page;
    heading.textContent = `MUSHAF · PÁGINA ${page}`;
    footer.textContent = `Página ${page} de 604`;
    text.innerHTML = '<div class="qm-loading">Cargando página…</div>';
    document.getElementById('als-mushaf-page').scrollTop = 0;
    closePanels();

    try {
      const edition = translations[language] || translations.es;
      const [arabic, translated] = await Promise.all([
        getJson(`${API}/page/${page}/quran-uthmani`),
        getJson(`${API}/page/${page}/${edition}`)
      ]);

      const translationsByNumber = new Map(
        translated.ayahs.map(a => [a.number, a.text])
      );
      pageAyahs = arabic.ayahs;

      text.innerHTML = '';
      for (const ayah of arabic.ayahs) {
        const span = document.createElement('span');
        span.className = 'qm-ayah';
        span.dataset.number = ayah.number;
        span.textContent = ayah.text + ' ';
        const end = document.createElement('span');
        end.className = 'qm-end';
        end.textContent = `۞${ayah.numberInSurah} `;
        span.appendChild(end);
        text.appendChild(span);
      }

      heading.textContent =
        `القرآن الكريم · ${arabic.ayahs[0]?.surah?.name || ''} · ${page}`;
      footer.textContent = `Página ${page} · ${arabic.ayahs.length} aleyas`;
      window.__alsTranslations = translationsByNumber;
    } catch (error) {
      text.innerHTML = '<div class="qm-error">No se pudo cargar esta página. Comprueba tu conexión y vuelve a intentarlo.</div>';
      console.error('Error Mushaf:', error);
    }
  }

  async function openAyah(number) {
    currentAyah = pageAyahs.find(a => a.number === number);
    if (!currentAyah) return;

    document.querySelectorAll('#als-page-text .qm-ayah').forEach(el => {
      el.classList.toggle('selected', Number(el.dataset.number) === number);
    });

    const panel = document.getElementById('als-ayah-panel');
    closePanels();
    panel.classList.add('open');
    document.getElementById('als-ayah-title').textContent =
      `Sura ${currentAyah.surah.name} · Aleya ${currentAyah.numberInSurah}`;
    document.getElementById('als-ayah-ar').textContent = currentAyah.text;
    document.getElementById('als-ayah-translation').textContent =
      window.__alsTranslations?.get(number) || 'Traducción no disponible.';
    document.getElementById('als-ayah-tafsir').textContent = 'Cargando tafsir…';

    try {
      const tafsir = await getJson(`${API}/ayah/${number}/ar.muyassar`);
      document.getElementById('als-ayah-tafsir').textContent =
        tafsir.text || 'Tafsir no disponible.';
    } catch {
      document.getElementById('als-ayah-tafsir').textContent =
        'No se ha podido cargar el tafsir. Inténtalo de nuevo más tarde.';
    }
    showControls();
  }

  function playSelected() {
    if (!currentAyah) return;
    audio.pause();
    audio.src = `https://cdn.islamic.network/quran/audio/128/${encodeURIComponent(reciter)}/${currentAyah.number}.mp3`;
    audio.play().catch(err => console.warn('No se pudo reproducir el audio:', err));
  }

  async function goHome() {
    audio.pause();
    audio.currentTime = 0;
    const count = confirm('¿Quieres contar las aleyas que has leído?');
    if (count && pageAyahs.length) {
      const client = window.mezquitaSupabase || window.supabaseClient;
      if (client?.rpc) {
        for (const a of pageAyahs) {
          try {
            await client.rpc('record_quran_ayah', {
              p_ayah_number: a.number,
              p_surah_number: a.surah.number,
              p_ayah_in_surah: a.numberInSurah
            });
          } catch (e) {
            console.warn('No se pudo guardar la lectura:', e);
          }
        }
      }
    }
    closeReader();
    const home = document.querySelector('[data-go="home"]');
    if (home) home.click();
  }

  function closeReader() {
    const root = document.getElementById('als-mushaf');
    if (root) root.style.display = 'none';
    document.body.style.overflow = '';
    opened = false;
    audio.pause();
  }

  function openReader() {
    installStyle();
    build();
    const root = document.getElementById('als-mushaf');
    root.className = theme;
    root.style.display = 'flex';
    document.body.style.overflow = 'hidden';
    opened = true;
    controlsVisible = false;
    root.classList.remove('controls-visible');
    loadPage(page);
  }

  // Captura la navegación al Corán antes de que la gestione el lector antiguo.
  document.addEventListener('click', e => {
    const trigger = e.target.closest('[data-go="quran"]');
    if (!trigger) return;
    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();
    openReader();
  }, true);

  // Al salir por otra sección, cerrar el lector y liberar la pantalla.
  document.addEventListener('click', e => {
    if (!opened) return;
    const trigger = e.target.closest('[data-go]');
    if (trigger && trigger.dataset.go !== 'quran') closeReader();
  }, false);

  window.addEventListener('keydown', e => {
    if (!opened) return;
    if (e.key === 'Escape') goHome();
    if (e.key === 'ArrowLeft' && page < TOTAL_PAGES) loadPage(page + 1);
    if (e.key === 'ArrowRight' && page > 1) loadPage(page - 1);
  });
})();
