(() => {
  'use strict';
  if (window.__ALS_MUSHAF_READER_ENHANCEMENTS__) return;
  window.__ALS_MUSHAF_READER_ENHANCEMENTS__ = true;

  const API = 'https://api.alquran.cloud/v1';
  const STORE = 'als_mushaf_marcadores';
  const $ = id => document.getElementById(id);
  let pageNow = 1;
  let activeVector = null;
  let longPressTimer = null;
  let activeCanvas = null;
  let metaPromise = null;

  function markers() {
    try {
      const value = JSON.parse(localStorage.getItem(STORE) || '{}');
      return {
        paginas: Array.isArray(value.paginas) ? value.paginas : [],
        aleyas: Array.isArray(value.aleyas) ? value.aleyas : []
      };
    } catch {
      return { paginas: [], aleyas: [] };
    }
  }
  function saveMarkers(value) {
    localStorage.setItem(STORE, JSON.stringify(value));
  }
  async function getJson(url) {
    const response = await fetch(url);
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const json = await response.json();
    if (json.code && json.code !== 200) throw new Error(json.status || 'API error');
    return json.data;
  }
  function make(tag, text, cls) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  }
  function openPage(page) {
    const n = Number(page);
    if (!Number.isInteger(n) || n < 1 || n > 604) return;
    closeSettings();
    window.ALS_MUSHAF?.open(n);
  }
  function closeSettings() {
    $('als-mushaf-settings-overlay')?.remove();
  }
  function highlightAyah(surah, ayah, canvas = activeCanvas) {
    const page = $('als-golden-page');
    if (!page || !canvas || !activeVector?.words) return;
    $('als-ayah-highlight-live')?.remove();
    const words = activeVector.words.filter(w =>
      Number(w.surah) === Number(surah) &&
      Number(w.ayah) === Number(ayah) &&
      Array.isArray(w.box)
    );
    if (!words.length) return;

    const sx = canvas.getBoundingClientRect().width / activeVector.width;
    const sy = canvas.getBoundingClientRect().height / activeVector.height;
    const overlay = make('div', undefined);
    overlay.id = 'als-ayah-highlight-live';
    Object.assign(overlay.style, {
      position: 'absolute', inset: '0', zIndex: '5', pointerEvents: 'none'
    });
    const x0 = Math.min(...words.map(w => w.box[0]));
    const y0 = Math.min(...words.map(w => w.box[1]));
    const x1 = Math.max(...words.map(w => w.box[2]));
    const y1 = Math.max(...words.map(w => w.box[3]));
    const rect = make('div');
    Object.assign(rect.style, {
      position: 'absolute',
      left: (canvas.offsetLeft + x0 * sx - 3) + 'px',
      top: (canvas.offsetTop + y0 * sy - 3) + 'px',
      width: ((x1 - x0) * sx + 6) + 'px',
      height: ((y1 - y0) * sy + 6) + 'px',
      border: '1.5px solid rgba(17,105,66,.72)',
      borderRadius: '9px',
      background: 'rgba(220,184,76,.18)',
      boxShadow: '0 0 0 1px rgba(255,255,255,.18) inset'
    });
    const label = make('span', 'Sura ' + surah + ' · Aleya ' + ayah);
    Object.assign(label.style, {
      position: 'absolute', right: '0', top: '-22px',
      padding: '2px 7px', borderRadius: '6px 6px 0 0',
      background: 'rgba(17,105,66,.78)', color: '#fff',
      font: '600 11px system-ui', whiteSpace: 'nowrap'
    });
    rect.appendChild(label);
    overlay.appendChild(rect);
    page.appendChild(overlay);
  }

  function showLocation(detail) {
    const root = $('als-golden-reader');
    if (!root) return;
    let badge = $('als-golden-location');
    const controls = $('als-golden-controls');
    if (!badge) {
      badge = make('div');
      badge.id = 'als-golden-location';
    }
    if (controls && badge.parentElement !== controls) controls.appendChild(badge);
    const words = detail.vector?.words || [];
    const first = words[0];
    const last = words[words.length - 1];
    let label = first
      ? 'Página ' + detail.page + ' · Sura ' + first.surah + ' · Aleya ' + first.ayah +
        (last && last.ayah !== first.ayah ? '–' + last.ayah : '')
      : 'Página ' + detail.page + ' de 604';
    badge.textContent = label;
    if (first?.surah && first?.ayah) {
      getJson(API + '/ayah/' + first.surah + ':' + first.ayah).then(data => {
        if (badge.isConnected && pageNow === Number(detail.page) && data?.juz) {
          badge.textContent = 'Juz ' + data.juz + ' · ' + label;
        }
      }).catch(() => {});
    }
  }

  async function getMeta() {
    if (!metaPromise) metaPromise = getJson(API + '/meta');
    return metaPromise;
  }
  async function pageForAyah(surah, ayah) {
    const data = await getJson(API + '/ayah/' + surah + ':' + ayah);
    return Number(data?.page) || null;
  }
  async function pageForJuz(juz) {
    const data = await getJson(API + '/juz/' + juz + '/quran-uthmani');
    return Number(data?.ayahs?.[0]?.page) || null;
  }

  function actionButton(text, action) {
    const button = make('button', text, 'als-mushaf-action');
    button.type = 'button';
    button.addEventListener('click', action);
    return button;
  }
  function addSelect(parent, labelText, options) {
    parent.appendChild(make('label', labelText, 'als-mushaf-label'));
    const select = make('select', undefined, 'als-mushaf-select');
    options.forEach(([value, label]) => {
      const option = make('option', label);
      option.value = value;
      select.appendChild(option);
    });
    parent.appendChild(select);
    return select;
  }

  async function buildSettings(panel) {
    const appearance = addSelect(panel, 'Modo de lectura', [
      ['light', 'Claro'], ['dark', 'Oscuro']
    ]);
    appearance.value = localStorage.getItem('als_mushaf_theme') || 'light';
    appearance.addEventListener('change', () => {
      const theme = appearance.value;
      localStorage.setItem('als_mushaf_theme', theme);
      window.ALS_MUSHAF?.setTheme(theme);
      $('als-mushaf-settings-overlay')?.classList.toggle('dark', theme === 'dark');
    });

    const language = addSelect(panel, 'Idioma de traducción', [
      ['es', 'Español'], ['en', 'English'], ['ar', 'العربية']
    ]);
    language.value = localStorage.getItem('als_mushaf_language') || 'es';
    language.addEventListener('change', () => {
      localStorage.setItem('als_mushaf_language', language.value);
      const selector = $('language');
      if (selector) selector.value = language.value;
    });

    const reciter = addSelect(panel, 'Recitador', [
      ['ar.alafasy', 'Mishary Alafasy'],
      ['ar.abdurrahmaansudais', 'Abdul Rahman Al-Sudais'],
      ['ar.husary', 'Mahmoud Al-Husary'],
      ['ar.minshawi', 'Mohamed Al-Minshawi']
    ]);
    reciter.value = localStorage.getItem('als_mushaf_reciter') || 'ar.alafasy';
    reciter.addEventListener('change', () => {
      window.ALS_MUSHAF_AUDIO?.setReciter(reciter.value);
    });

    const stopAudio = make('button', '■ Detener reproducción', 'als-mushaf-action');
    stopAudio.type = 'button';
    stopAudio.addEventListener('click', () => window.ALS_MUSHAF_AUDIO?.stop());
    panel.appendChild(stopAudio);

    const nav = make('section', undefined, 'als-mushaf-section');
    nav.appendChild(make('h3', 'Navegar por el Mushaf'));
    const status = make('p', 'Cargando suras…', 'als-mushaf-muted');
    nav.appendChild(status);
    panel.appendChild(nav);
    try {
      const meta = await getMeta();
      const suras = meta?.surahs?.references || [];
      status.remove();
      const sura = addSelect(nav, 'Sura', suras.map(s => [
        String(s.number), s.number + '. ' + s.name + ' · ' + s.englishName
      ]));
      const ayahLabel = make('label', 'Aleya', 'als-mushaf-label');
      const ayah = make('input', undefined, 'als-mushaf-select');
      ayah.type = 'number'; ayah.min = '1'; ayah.max = String(suras[0]?.numberOfAyahs || 286); ayah.value = '1';
      sura.addEventListener('change', () => {
        ayah.max = String(suras.find(s => s.number === Number(sura.value))?.numberOfAyahs || 286);
        ayah.value = '1';
      });
      nav.append(ayahLabel, ayah);
      nav.appendChild(actionButton('Ir a la sura y aleya', async () => {
        const s = Number(sura.value), a = Number(ayah.value);
        if (!s || !a || a < 1 || a > Number(ayah.max)) return alert('Introduce una aleya válida.');
        try {
          const page = await pageForAyah(s, a);
          if (page) {
            window.__ALS_MUSHAF_PENDING_AYAH__ = { surah: s, ayah: a };
            openPage(page);
          }
        } catch { alert('No se pudo localizar esa aleya. Comprueba la conexión.'); }
      }));
    } catch {
      status.textContent = 'No se pudo cargar la lista de suras.';
    }

    const juz = addSelect(nav, 'Juz', Array.from({length: 30}, (_, i) => [
      String(i + 1), 'Juz ' + (i + 1)
    ]));
    nav.appendChild(actionButton('Ir al juz', async () => {
      try {
        const page = await pageForJuz(Number(juz.value));
        if (page) openPage(page);
      } catch { alert('No se pudo localizar ese juz. Comprueba la conexión.'); }
    }));

    const pageInput = make('input', undefined, 'als-mushaf-select');
    pageInput.type = 'number'; pageInput.min = '1'; pageInput.max = '604'; pageInput.value = String(pageNow);
    nav.appendChild(make('label', 'Página (1–604)', 'als-mushaf-label'));
    nav.appendChild(pageInput);
    nav.appendChild(actionButton('Ir a la página', () => openPage(pageInput.value)));

    const bookmarks = markers();
    const saved = make('section', undefined, 'als-mushaf-section');
    saved.appendChild(make('h3', 'Marcadores guardados'));
    saved.appendChild(actionButton(
      bookmarks.paginas.includes(pageNow) ? '★ Quitar marcador de esta página' : '☆ Guardar esta página',
      () => {
        const data = markers();
        const index = data.paginas.indexOf(pageNow);
        if (index >= 0) data.paginas.splice(index, 1);
        else data.paginas.push(pageNow);
        saveMarkers(data);
        closeSettings();
      }
    ));
    saved.appendChild(make('h4', 'Páginas'));
    if (!bookmarks.paginas.length) saved.appendChild(make('p', 'No hay páginas guardadas.', 'als-mushaf-muted'));
    bookmarks.paginas.slice().sort((a, b) => a - b).forEach(n => {
      saved.appendChild(actionButton('Abrir página ' + n + ' · Quitar', () => {
        const data = markers();
        data.paginas = data.paginas.filter(x => x !== n);
        saveMarkers(data);
        openPage(n);
      }));
    });
    saved.appendChild(make('h4', 'Aleyas'));
    if (!bookmarks.aleyas.length) saved.appendChild(make('p', 'No hay aleyas guardadas.', 'als-mushaf-muted'));
    bookmarks.aleyas.forEach(key => {
      const [s, a] = key.split(':').map(Number);
      saved.appendChild(actionButton('Sura ' + s + ' · Aleya ' + a, async () => {
        try {
          const page = await pageForAyah(s, a);
          if (page) {
            window.__ALS_MUSHAF_PENDING_AYAH__ = { surah: s, ayah: a };
            openPage(page);
          }
        } catch {}
      }));
    });
    panel.appendChild(saved);
    panel.appendChild(make('p', 'Página actual: ' + pageNow + ' de 604', 'als-mushaf-muted'));
  }

  function openSettings() {
    closeSettings();
    const overlay = make('div', undefined, 'als-mushaf-overlay');
    overlay.id = 'als-mushaf-settings-overlay';
    if ((localStorage.getItem('als_mushaf_theme') || 'light') === 'dark') overlay.classList.add('dark');
    const panel = make('section', undefined, 'als-mushaf-settings-panel');
    const header = make('header', undefined, 'als-mushaf-settings-header');
    header.appendChild(make('h2', 'Ajustes del Mushaf'));
    const close = make('button', '✕', 'als-mushaf-close');
    close.type = 'button';
    close.setAttribute('aria-label', 'Cerrar ajustes');
    close.addEventListener('click', closeSettings);
    header.appendChild(close);
    panel.appendChild(header);
    overlay.appendChild(panel);
    const reader = $('als-golden-reader');
    (reader || document.body).appendChild(overlay);
    overlay.addEventListener('click', event => {
      if (event.target === overlay) closeSettings();
    });
    buildSettings(panel).catch(error => console.error('Ajustes del Mushaf:', error));
  }

  function installStyles() {
    if ($('als-mushaf-enhancements-css')) return;
    const style = make('style');
    style.id = 'als-mushaf-enhancements-css';
    style.textContent = `
      #als-golden-controls { z-index:10!important; }
      #als-golden-location {
        position:absolute!important; bottom:21px!important; left:50%!important;
        transform:translateX(-50%)!important; z-index:21!important;
        max-width:calc(100% - 150px)!important; padding:6px 10px!important;
        border:1px solid rgba(226,202,133,.48)!important; border-radius:9px!important;
        background:rgba(20,45,31,.78)!important; color:#fff!important;
        font:600 11px/1.35 system-ui,sans-serif!important; text-align:center!important;
        pointer-events:none!important; backdrop-filter:blur(3px);
      }
      .als-mushaf-overlay {
        position:absolute; inset:0; z-index:100; display:flex;
        align-items:center; justify-content:center; padding:14px;
        background:rgba(0,0,0,.52); backdrop-filter:blur(2px);
      }
      .als-mushaf-settings-panel {
        width:min(520px,100%); max-height:88dvh; overflow:auto;
        display:grid; gap:9px; padding:17px; border:1px solid rgba(205,179,105,.55);
        border-radius:18px; background:#faf7ed; color:#183c28;
        box-shadow:0 18px 55px rgba(0,0,0,.32);
      }
      .als-mushaf-overlay.dark .als-mushaf-settings-panel { background:#202522; color:#f2f0e9; }
      .als-mushaf-settings-header { display:flex; align-items:center; justify-content:space-between; gap:10px; }
      .als-mushaf-settings-header h2 { margin:0; font-size:20px; }
      .als-mushaf-close { border:0; border-radius:50%; width:38px; height:38px; padding:0; font-size:20px; background:#14532d; color:#fff; }
      .als-mushaf-label { display:block; font-weight:650; margin-top:5px; }
      .als-mushaf-select { display:block; width:100%; min-height:42px; margin:4px 0 8px; padding:9px 11px; border:1px solid #c9b77d; border-radius:10px; background:#fff; color:#183c28; font:inherit; }
      .als-mushaf-overlay.dark .als-mushaf-select { background:#171d19; color:#f2f0e9; border-color:#66745e; }
      .als-mushaf-section { border-top:1px solid rgba(120,120,120,.25); padding-top:8px; }
      .als-mushaf-section h3 { margin:5px 0 10px; }
      .als-mushaf-section h4 { margin:10px 0 5px; }
      .als-mushaf-action { display:block; width:100%; text-align:left; margin:4px 0; border:1px solid #c9b77d; border-radius:10px; padding:10px 12px; background:#14532d; color:#fff; }
      .als-mushaf-muted { color:#6e776f; font-size:13px; }
    `;
    document.head.appendChild(style);
  }

  function install() {
    installStyles();
    $('als-mushaf-marcador-pagina')?.remove();
    $('als-mushaf-lista-marcadores')?.remove();
    const settingsButton = $('als-mushaf-settings');
    if (settingsButton) {
      settingsButton.onclick = event => {
        event.stopPropagation();
        openSettings();
      };
    }
  }

  window.addEventListener('als:mushaf-page-ready', event => {
    const detail = event.detail || {};
    pageNow = Number(detail.page) || 1;
    activeVector = detail.vector || null;
    activeCanvas = detail.canvas || null;
    $('als-ayah-highlight-live')?.remove();
    showLocation(detail);
    const pending = window.__ALS_MUSHAF_PENDING_AYAH__;
    if (pending) {
      window.__ALS_MUSHAF_PENDING_AYAH__ = null;
      requestAnimationFrame(() => highlightAyah(pending.surah, pending.ayah, activeCanvas));
    }
    if (activeCanvas && activeCanvas.dataset.alsHighlightGesture !== '1') {
      activeCanvas.dataset.alsHighlightGesture = '1';
      activeCanvas.addEventListener('pointerdown', event => {
        if (event.pointerType === 'mouse' && event.button !== 0) return;
        clearTimeout(longPressTimer);
        const x = event.clientX, y = event.clientY;
        longPressTimer = setTimeout(() => {
          const rect = activeCanvas.getBoundingClientRect();
          const word = activeVector?.hitTest?.(
            (x - rect.left) / (rect.width / activeVector.width),
            (y - rect.top) / (rect.height / activeVector.height)
          );
          if (word?.surah && word?.ayah) highlightAyah(word.surah, word.ayah, activeCanvas);
        }, 1850);
      });
      ['pointerup', 'pointercancel', 'pointerleave'].forEach(type =>
        activeCanvas.addEventListener(type, () => clearTimeout(longPressTimer))
      );
      activeCanvas.addEventListener('pointermove', event => {
        if (Math.abs(event.movementX || 0) > 10 || Math.abs(event.movementY || 0) > 10) {
          clearTimeout(longPressTimer);
        }
      });
    }
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', install, { once: true });
  } else {
    install();
  }
  const observer = new MutationObserver(install);
  observer.observe(document.documentElement, { childList: true, subtree: true });
})();
