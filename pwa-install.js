(() => {
  "use strict";
  if (window.__ALS_PWA_INSTALL__) return;
  window.__ALS_PWA_INSTALL__ = true;

  let deferredPrompt = null;
  let installButton = null;
  let installStatus = null;

  const isIOS = () =>
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

  const isStandalone = () => {
    try {
      return window.matchMedia("(display-mode: standalone)").matches ||
        window.navigator.standalone === true;
    } catch {
      return window.navigator.standalone === true;
    }
  };

  function removeInstallUi() {
    installButton?.remove();
    installStatus?.remove();
    installButton = null;
    installStatus = null;
  }

  function ensureInstallUi() {
    // Solo se oculta cuando el navegador confirma que esta ventana es la PWA instalada.
    // Una confirmación manual o un dato de localStorage no demuestran que esté instalada.
    if (isStandalone()) {
      removeInstallUi();
      return;
    }

    const hero = document.querySelector("#home .hero");
    if (!hero || installButton?.isConnected) return;

    installButton = document.createElement("button");
    installButton.type = "button";
    installButton.id = "als-install-app";
    installButton.textContent = "📲 Instalar aplicación";
    installButton.style.cssText =
      "display:block;width:100%;margin-top:14px;padding:13px 16px;border:1px solid #e6c875;border-radius:12px;background:#f3d98c;color:#38280b;font:700 15px system-ui;cursor:pointer";

    installStatus = document.createElement("p");
    installStatus.id = "als-install-status";
    installStatus.setAttribute("role", "status");
    installStatus.style.cssText = "margin:8px 0 0;color:#e0eee4;font-size:12px;line-height:1.5";

    installButton.addEventListener("click", async () => {
      if (isStandalone()) {
        removeInstallUi();
        return;
      }

      if (deferredPrompt) {
        const promptEvent = deferredPrompt;
        deferredPrompt = null;
        installButton.disabled = true;
        try {
          promptEvent.prompt();
          const choice = await promptEvent.userChoice;
          if (choice?.outcome === "accepted") {
            if (installStatus?.isConnected) {
              installStatus.textContent =
                "Has aceptado la instalación. El botón desaparecerá cuando el navegador confirme que está instalada.";
            }
          } else if (installStatus?.isConnected) {
            installStatus.textContent = "No se ha instalado. Puedes volver a intentarlo cuando quieras.";
          }
        } catch {
          if (installStatus?.isConnected) {
            installStatus.textContent = "No se pudo abrir la instalación. Prueba desde el menú del navegador.";
          }
        } finally {
          if (installButton?.isConnected) installButton.disabled = false;
          ensureInstallUi();
        }
        return;
      }

      if (isIOS()) {
        installStatus.textContent =
          "Para instalarla en iPhone o iPad: abre esta página en Safari, pulsa Compartir y elige «Añadir a pantalla de inicio». Después pulsa «Añadir». Al abrir la aplicación desde el nuevo icono, este botón ya no aparecerá.";
        return;
      }

      installStatus.textContent =
        "Si no aparece la ventana de instalación, abre el menú del navegador y elige «Instalar aplicación» o «Añadir a pantalla de inicio».";
    });

    hero.append(installButton, installStatus);
  }

  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    deferredPrompt = event;
    ensureInstallUi();
  });

  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    removeInstallUi();
  });

  const displayMode = window.matchMedia?.("(display-mode: standalone)");
  if (displayMode?.addEventListener) {
    displayMode.addEventListener("change", event => {
      if (event.matches) removeInstallUi();
      else ensureInstallUi();
    });
  } else if (displayMode?.addListener) {
    displayMode.addListener(event => {
      if (event.matches) removeInstallUi();
      else ensureInstallUi();
    });
  }

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) ensureInstallUi();
  });
  window.addEventListener("pageshow", ensureInstallUi);
  window.addEventListener("focus", ensureInstallUi);

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", ensureInstallUi, { once: true });
  } else {
    ensureInstallUi();
  }
  window.addEventListener("load", ensureInstallUi, { once: true });
})();
