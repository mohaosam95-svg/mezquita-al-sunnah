(() => {
  'use strict';

  if (!window.ALS_QVP?.loadPage) {
    console.error('Falta el motor vectorial QVP');
    return;
  }

  window.__ALS_MUSHAF_STARTED__ = true;

  document.getElementById('als-golden-reader')?.remove();
  document.getElementById('als-golden-style')?.remove();

  const TOTAL = 604;
  const BASE = 'https://cdn.quran.ws/qvp/v0.8.0/';
  const state = {
    page: 1,
    cache: new Map(),
    busy: false,
    timer: null,
    theme: localStorage.getItem('als_mushaf_theme') === 'dark' ? 'dark' : 'light'
  };

  const style = document.createElement('style');
  style.id = 'als-golden-style';
  style.textContent = `
#als-golden-reader {
      position:fixed!important;
      inset:0!important;
      width:100vw!important;
      height:100dvh!important;
      z-index:2147483647!important;
      overflow:hidden!important;
      background:var(--als-mushaf-bg,#fffdf5)!important;
      margin:0!important;
      padding:0!important;
      touch-action:pan-y!important;
    }

    #als-golden-reader * {
      box-sizing:border-box!important;
    }

    #als-golden-stage {
      position:absolute!important;
      inset:0!important;
      width:100%!important;
      height:100%!important;
      overflow-x:hidden!important;
      overflow-y:auto!important;
      display:block!important;
      -webkit-overflow-scrolling:touch!important;
      overscroll-behavior:contain!important;
      touch-action:pan-y!important;
      background:var(--als-mushaf-bg,#fffdf5)!important;
    }

    #als-golden-page {
      position:relative!important;
      width:100%!important;
      min-height:100%!important;
      height:auto!important;
      display:block!important;
      margin:0!important;
      padding:0!important;
      background:var(--als-mushaf-bg,#fffdf5)!important;
    }

    #als-golden-page canvas {
      display:block!important;
      width:auto!important;
      max-width:100%!important;
      height:auto!important;
      max-height:none!important;
      margin:0!important;
      padding:0!important;
      object-fit:fill!important;
      touch-action:pan-y!important;
      user-select:none!important;
      -webkit-user-select:none!important;
    }

    #als-golden-controls {
      position:absolute!important;
      inset:0!important;
      pointer-events:none!important;
      opacity:0!important;
      visibility:hidden!important;
      transition:opacity .2s ease;
    }

    #als-golden-controls.visible {
      opacity:1!important;
      visibility:visible!important;
    }

    .als-golden-button {
      position:absolute!important;
      top:50%!important;
      transform:translateY(-50%)!important;
      width:42px!important;
      height:42px!important;
      border:0!important;
      border-radius:50%!important;
      padding:0!important;
      margin:0!important;
      background:rgba(10,65,39,.88)!important;
      color:#e5c46b!important;
      font-size:30px!important;
      line-height:1!important;
      box-shadow:0 3px 14px #0006!important;
      pointer-events:auto!important;
      -webkit-tap-highlight-color:transparent;
    }

    #als-golden-prev {
      right:12px!important;
      left:auto!important;
    }

    #als-golden-next {
      left:12px!important;
      right:auto!important;
    }

    #als-golden-loading {
      position:absolute!important;
      inset:0!important;
      z-index:5!important;
      display:grid;
      place-items:center;
      color:#e5c46b;
      background:#171717;
    }
  `;
  document.head.appendChild(style);

  const root = document.createElement('div');
  root.id = 'als-golden-reader';
  root.innerHTML = `
    <div id="als-golden-stage">
      <div id="als-golden-page"></div>
    </div>
    <div id="als-golden-loading"></div>
    <div id="als-golden-controls">
      <button id="als-golden-prev" class="als-golden-button"
        aria-label="Página anterior">›</button>
      <button id="als-golden-next" class="als-golden-button"
        aria-label="Página siguiente">‹</button>
    </div>
  `;
  document.body.appendChild(root);
  root.style.setProperty('--als-mushaf-bg',
    state.theme === 'dark' ? '#171717' : '#fffdf5');

  const stage = root.querySelector('#als-golden-stage');
  const pageBox = root.querySelector('#als-golden-page');
  const loading = root.querySelector('#als-golden-loading');
  const controls = root.querySelector('#als-golden-controls');

  function hideButtons() {
    clearTimeout(state.timer);
    controls.classList.remove('visible');
  }
  function showButtons() {
    controls.classList.add('visible');
    clearTimeout(state.timer);
    state.timer = setTimeout(hideButtons, 2000);
  }
  function toggleButtons() {
    if (controls.classList.contains('visible')) hideButtons();
    else showButtons();
  }

  controls.addEventListener('pointerdown', () => clearTimeout(state.timer), true);
  controls.addEventListener('pointerup', showButtons, true);
  controls.addEventListener('pointercancel', showButtons, true);
  controls.addEventListener('focusin', () => clearTimeout(state.timer), true);
  controls.addEventListener('focusout', showButtons, true);

  async function getPage(n) {
    if (state.cache.has(n)) return state.cache.get(n);

    const url = BASE + String(n).padStart(3, '0') + '.qvp';
    const vector = await window.ALS_QVP.loadPage(url);

    state.cache.set(n, vector);

    while (state.cache.size > 5) {
      state.cache.delete(state.cache.keys().next().value);
    }
    return vector;
  }

  async function drawPage(n, direction = 0) {
    if (n < 1 || n > TOTAL || state.busy) return;

    state.busy = true;
    loading.style.display = 'grid';

    try {
      const vector = await getPage(n);
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);

      // Vertical: página completa. Horizontal: ancho completo y scroll vertical.
      const portrait = vh >= vw;
      const scale = portrait
        ? Math.min(vw / vector.width, vh / vector.height)
        : vw / vector.width;
      const pageWidth = vector.width * scale;
      const pageHeight = vector.height * scale;
      pageBox.style.height = (portrait ? vh : pageHeight) + 'px';
      pageBox.style.display = portrait ? 'flex' : 'block';
      pageBox.style.alignItems = portrait ? 'center' : '';
      pageBox.style.justifyContent = portrait ? 'center' : '';
      pageBox.style.overflow = 'hidden';

      const canvas = document.createElement('canvas');
      canvas.width = Math.round(pageWidth * dpr);
      canvas.height = Math.round(pageHeight * dpr);
      canvas.style.width = pageWidth + 'px';
      canvas.style.height = pageHeight + 'px';

      const ctx = canvas.getContext('2d');
      ctx.fillStyle = state.theme === 'dark' ? '#171717' : '#fffdf5';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      vector.draw(ctx, {
        scale: canvas.width / vector.width,
        x: 0,
        y: 0,
        ink: state.theme === 'dark' ? '#f5f0df' : '#17130f'
      });


      const oldCanvas = pageBox.querySelector('canvas');

      if (direction === 0 || !oldCanvas) {
        pageBox.replaceChildren(canvas);
        canvas.style.transform = 'translateX(0)';
      } else {
        const incoming = canvas;
        incoming.style.position = 'absolute';
        incoming.style.left = '0';
        incoming.style.top = '0';
        incoming.style.transform =
          direction < 0 ? 'translateX(100%)' : 'translateX(-100%)';

        oldCanvas.style.position = 'absolute';
        oldCanvas.style.left = '0';
        oldCanvas.style.top = '0';
        oldCanvas.style.transform = 'translateX(0)';

        pageBox.appendChild(incoming);

        await new Promise(resolve => requestAnimationFrame(() => {
          incoming.style.transition = 'transform 260ms ease';
          oldCanvas.style.transition = 'transform 260ms ease';

          incoming.style.transform = 'translateX(0)';
          oldCanvas.style.transform =
            direction < 0 ? 'translateX(-100%)' : 'translateX(100%)';

          setTimeout(resolve, 280);
        }));

        pageBox.replaceChildren(incoming);
        incoming.style.position = '';
        incoming.style.left = '';
        incoming.style.top = '';
        incoming.style.transition = '';
        incoming.style.transform = '';
      }

      state.page = n;
      root.dataset.page = String(n);
      stage.scrollTop = 0;
      window.dispatchEvent(new CustomEvent('als:mushaf-page-ready', {
        detail: { page: n, vector, canvas: pageBox.querySelector('canvas') }
      }));
      showButtons();

    } catch (error) {
      console.error('Error del Mushaf:', error);
      loading.textContent = 'No se pudo cargar la página';
    } finally {
      loading.style.display = 'none';
      state.busy = false;
    }
  }

  function next() {
    if (state.page < TOTAL) drawPage(state.page + 1, -1);
    else showButtons();
  }

  function previous() {
    if (state.page > 1) drawPage(state.page - 1, 1);
    else showButtons();
  }


  let startX = 0;
  let startY = 0;

  stage.addEventListener('touchstart', e => {
    const t = e.changedTouches[0];
    startX = t.clientX;
    startY = t.clientY;
  }, {passive:true});

  stage.addEventListener('touchend', e => {
    const t = e.changedTouches[0];
    const dx = t.clientX - startX;
    const dy = t.clientY - startY;

    if (
      Math.abs(dx) > 55 &&
      Math.abs(dx) > Math.abs(dy) * 1.2
    ) {
      if (dx > 0) next();
      else previous();
    } else if (Math.abs(dx) < 15 && Math.abs(dy) < 15) {
      toggleButtons();
    }
  }, {passive:true});

  stage.addEventListener('click', e => {
    if (e.pointerType === 'mouse' && (e.target === stage || e.target.closest('canvas'))) toggleButtons();
  });

  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => drawPage(state.page), 200);
  });

  window.ALS_MUSHAF = {
    open: n => {
      root.style.setProperty('display', 'flex', 'important');
      drawPage(n || state.page);
    },
    setTheme(theme) {
      state.theme = theme === 'dark' ? 'dark' : 'light';
      localStorage.setItem('als_mushaf_theme', state.theme);
      root.style.setProperty('--als-mushaf-bg',
        state.theme === 'dark' ? '#171717' : '#fffdf5');
      drawPage(state.page);
    },
    next,
    previous,
    close() {
      clearTimeout(state.timer);
      root.style.setProperty('display', 'none', 'important');
    }
  };

  root.style.setProperty('display', 'none', 'important');

  document.addEventListener('click', e => {
    const trigger = e.target.closest('[data-go]');
    if (!trigger) return;

    if (trigger.dataset.go === 'quran') {
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      window.ALS_MUSHAF.open();
    } else {
      window.ALS_MUSHAF.close();
    }
  }, true);
})();
