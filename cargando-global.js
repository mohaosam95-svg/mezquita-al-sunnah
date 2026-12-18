(() => {
  if (window.__alsLoaderInstalled) return;
  window.__alsLoaderInstalled = true;

  const install = () => {
    if (!document.body || document.getElementById('als-mini-loader')) return;

    const style = document.createElement('style');
    style.textContent = `
      #als-mini-loader {
        position:fixed; z-index:999999; left:50%; top:50%;
        width:27px; height:27px; margin:-14px 0 0 -14px;
        border:3px solid rgba(10,77,44,.18);
        border-top-color:#0a4d2c;
        border-right-color:#c5a044;
        border-radius:50%;
        animation:als-spin .7s linear infinite;
        pointer-events:none; display:none;
      }
      @keyframes als-spin { to { transform:rotate(360deg); } }
      @media(prefers-reduced-motion:reduce) {
        #als-mini-loader { animation-duration:1.8s; }
      }
    `;
    document.head.appendChild(style);

    const spinner = document.createElement('div');
    spinner.id = 'als-mini-loader';
    spinner.setAttribute('aria-label', 'Cargando');
    document.body.appendChild(spinner);

    let active = 0;
    let showTimer = null;
    let hideTimer = null;
    let watchdogTimer = null;

    function show() {
      active++;
      clearTimeout(hideTimer);
      if (active === 1) {
        showTimer = setTimeout(() => {
          if (active > 0) spinner.style.display = 'block';
        }, 180);
        // Una petición colgada no debe dejar el indicador visible para siempre.
        watchdogTimer = setTimeout(() => {
          spinner.style.display = 'none';
          active = 0;
          clearTimeout(showTimer);
        }, 15000);
      }
    }

    function hide() {
      active = Math.max(0, active - 1);
      if (active === 0) {
        clearTimeout(showTimer);
        clearTimeout(watchdogTimer);
        hideTimer = setTimeout(() => {
          if (active === 0) spinner.style.display = 'none';
        }, 180);
      }
    }

    window.alsShowLoading = show;
    window.alsHideLoading = hide;

    const originalFetch = window.fetch.bind(window);
    window.fetch = (...args) => {
      show();
      return originalFetch(...args).finally(hide);
    };

    // Mostrar solo durante la carga o el búfer del audio.
    document.addEventListener('waiting', e => {
      if (e.target instanceof HTMLAudioElement) show();
    }, true);
    document.addEventListener('playing', e => {
      if (e.target instanceof HTMLAudioElement) hide();
    }, true);
    document.addEventListener('canplay', e => {
      if (e.target instanceof HTMLAudioElement) hide();
    }, true);
    document.addEventListener('error', e => {
      if (e.target instanceof HTMLAudioElement) hide();
    }, true);
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', install, { once:true });
  } else install();
})();
