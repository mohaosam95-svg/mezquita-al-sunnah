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

  const isStandalone = () =>
    window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true;

  function removeInstallUi() {
    installButton?.remove();
    installStatus?.remove();
    installButton = null;
    installStatus = null;
  }

  function ensureInstallUi() {
    try { if (localStorage.getItem("als_pwa_installed_v1") === "1") { removeInstallUi(); return; } } catch {}
    if (isStandalone()) {
      try { localStorage.setItem("als_pwa_installed_v1", "1"); } catch {}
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
        installButton.disabled = true;
        deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        deferredPrompt = null;
        if (choice?.outcome === "accepted") {
          try { localStorage.setItem("als_pwa_installed_v1", "1"); } catch {}
          removeInstallUi();
        } else {
          installStatus.textContent = "Puedes instalarla cuando quieras desde este botón.";
          installButton.disabled = false;
        }
        return;
      }

      if (isIOS()) {
        installStatus.textContent =
          "En iPhone: pulsa Compartir en Safari y después «Añadir a pantalla de inicio». Luego pulsa «Añadir». Cuando termines, vuelve aquí y confirma la instalación.";
        installStatus.querySelector("#als-ios-install-confirm")?.remove();
        const confirm = document.createElement("button");
        confirm.type = "button";
        confirm.id = "als-ios-install-confirm";
        confirm.textContent = "Ya la he instalado";
        confirm.style.cssText = "display:block;margin-top:8px;padding:9px 12px;border:1px solid #e6c875;border-radius:9px;background:#f3d98c;color:#38280b;font:700 13px system-ui";
        confirm.addEventListener("click", () => {
          try { localStorage.setItem("als_pwa_installed_v1", "1"); } catch {}
          removeInstallUi();
        });
        installStatus.append(confirm);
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
    try { localStorage.setItem("als_pwa_installed_v1", "1"); } catch {}
    removeInstallUi();
  });

  window.matchMedia("(display-mode: standalone)").addEventListener?.("change", event => {
    if (event.matches) removeInstallUi();
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", ensureInstallUi, { once: true });
  } else {
    ensureInstallUi();
  }
  window.addEventListener("load", ensureInstallUi, { once: true });
})();
