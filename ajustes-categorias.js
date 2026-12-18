(() => {
  "use strict";
  if (window.__ALS_SETTINGS_V2__) return;
  window.__ALS_SETTINGS_V2__ = true;

  const start = () => {
    const settings = document.getElementById("settings");
    if (!settings || settings.dataset.alsSettingsV2 === "1") return;
    settings.dataset.alsSettingsV2 = "1";

    // Conserva estos elementos aunque estuvieran dentro de los paneles antiguos.
    const language = document.getElementById("language");
    const logout = document.getElementById("masjid-logout");
    // Recupera las tarjetas de los organizadores antiguos antes de retirarlos.
    const cards = [...settings.querySelectorAll(".card")];
    cards.forEach(card => settings.appendChild(card));
    settings.querySelectorAll("#settingsCategories,#settingsDetail,.als-settings-home,.als-settings-panel")
      .forEach(node => node.remove());

    const back = settings.querySelector(":scope > .back");
    const directCards = [...settings.children].filter(node => node.classList?.contains("card"));
    const prayerCard = directCards.find(card => /horarios|ubicaci|m[eé]todo de c[aá]lculo/i.test(card.innerText || "")) || directCards[0];
    const alertsCard = directCards.find(card => card !== prayerCard && /aviso|notific|adhan|voz preferida/i.test(card.innerText || "")) ||
      directCards.find(card => card !== prayerCard);

    const style = document.createElement("style");
    style.textContent = `
      #settings .als-settings-categories{display:flex;flex-direction:column;gap:9px;margin:14px 0}
      #settings .als-settings-category{display:flex;align-items:center;gap:13px;width:100%;min-height:65px;text-align:left;border:1px solid var(--line,#dfe7df);border-radius:13px;padding:13px 15px;background:var(--card,#fff);color:var(--ink,#17231b);font:inherit;cursor:pointer}
      #settings .als-settings-category .als-icon{font-size:24px;width:32px;text-align:center;flex:none}
      #settings .als-settings-category strong{display:block;font-size:15px}
      #settings .als-settings-category small{display:block;color:var(--muted,#66736a);margin-top:3px}
      #settings .als-settings-detail[hidden],#settings .als-settings-home[hidden],#settings .als-settings-panel[hidden]{display:none!important}
      #settings .als-settings-back{border:0;border-radius:20px;padding:10px 14px;margin:5px 0 13px;background:#e8efe9;color:#14532d;font:inherit;font-weight:650}
      #settingsPanelAdmin{min-width:0}
      #masjid-logout{position:static!important;margin-top:10px;border:0;border-radius:11px;padding:11px 15px;background:#a43b35;color:#fff}
      #settingsPanelIdiomas label,#settingsPanelCuenta label{display:block;margin:10px 0 5px;font-weight:650}
      #settingsPanelIdiomas #language{width:100%;padding:11px;border:1px solid var(--line,#ddd);border-radius:10px;background:#fff}
    `;
    document.head.append(style);

    const home = document.createElement("div");
    home.className = "als-settings-home";
    const categoryList = document.createElement("div");
    categoryList.className = "als-settings-categories";
    categoryList.setAttribute("aria-label", "Apartados de ajustes");
    home.append(categoryList);

    const detail = document.createElement("div");
    detail.className = "als-settings-detail";
    detail.hidden = true;
    const returnButton = document.createElement("button");
    returnButton.type = "button";
    returnButton.className = "als-settings-back";
    returnButton.textContent = "← Todos los ajustes";
    const heading = document.createElement("h3");
    detail.append(returnButton, heading);

    const makePanel = (id) => {
      const panel = document.createElement("div");
      panel.id = id;
      panel.className = "als-settings-panel";
      detail.append(panel);
      return panel;
    };
    const panelHours = makePanel("settingsPanelHorarios");
    const panelPrayerAlerts = makePanel("settingsPanelAvisos");
    const panelLanguages = makePanel("settingsPanelIdiomas");
    const panelAccount = makePanel("settingsPanelCuenta");
    const panelAdmin = makePanel("settingsPanelAdmin");

    if (back) settings.insertBefore(home, back.nextSibling);
    else settings.prepend(home);
    settings.append(detail);

    if (prayerCard) panelHours.append(prayerCard);
    if (alertsCard) panelPrayerAlerts.append(alertsCard);

    if (language) {
      const label = document.createElement("label");
      label.textContent = "Idioma de la aplicación";
      panelLanguages.append(label, language);
      const header = language.closest("header");
      if (header && !header.querySelector(":scope > *")) header.remove();
    } else {
      panelLanguages.append(document.createTextNode("No se encontró el selector de idioma."));
    }

    panelAccount.append(document.createTextNode("Tu sesión y acceso a la comunidad."));
    if (logout) panelAccount.append(logout);
    else panelAccount.append(document.createTextNode("Inicia sesión para ver las opciones de tu cuenta."));

    const categories = [
      ["horarios", "🕌", "Horarios y ubicación", "Ciudad, GPS y método de cálculo", panelHours],
      ["avisos", "🔔", "Notificaciones y Adhan", "Avisos de las cinco oraciones y sonido", panelPrayerAlerts],
      ["idiomas", "🌐", "Idiomas", "Español, English y العربية", panelLanguages],
      ["cuenta", "👤", "Mi cuenta", "Sesión y acceso personal", panelAccount],
      ["admin", "🛠️", "Administración", "Roles, insignias y notificaciones de la comunidad", panelAdmin]
    ];
    const buttons = new Map();
    function showHome() {
      detail.hidden = true;
      home.hidden = false;
      buttons.forEach(button => button.setAttribute("aria-current", "false"));
    }
    function showCategory(id, title) {
      home.hidden = true;
      detail.hidden = false;
      heading.textContent = title;
      detail.querySelectorAll(".als-settings-panel").forEach(panel => {
        panel.hidden = panel.id !== ({
          horarios: "settingsPanelHorarios",
          avisos: "settingsPanelAvisos",
          idiomas: "settingsPanelIdiomas",
          cuenta: "settingsPanelCuenta",
          admin: "settingsPanelAdmin"
        })[id];
      });
      buttons.forEach((button, key) => button.setAttribute("aria-current", key === id ? "page" : "false"));
    }
    categories.forEach(([id, icon, title, description]) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "als-settings-category";
      const iconNode = document.createElement("span");
      iconNode.className = "als-icon";
      iconNode.textContent = icon;
      const text = document.createElement("span");
      const strong = document.createElement("strong");
      strong.textContent = title;
      const small = document.createElement("small");
      small.textContent = description;
      text.append(strong, small);
      button.append(iconNode, text);
      button.addEventListener("click", () => showCategory(id, title));
      categoryList.append(button);
      buttons.set(id, button);
    });
    returnButton.addEventListener("click", showHome);

    const adminButton = buttons.get("admin");
    adminButton.hidden = true;
    async function checkAdmin() {
      try {
        const sb = window.mezquitaSupabase;
        if (!sb) { adminButton.hidden = true; return; }
        const { data: auth } = await sb.auth.getUser();
        if (!auth.user) { adminButton.hidden = true; return; }
        const { data: profile } = await sb.from("profiles").select("role").eq("id", auth.user.id).maybeSingle();
        const role = profile?.role || auth.user.app_metadata?.role;
        adminButton.hidden = !["admin", "superadmin"].includes(role);
      } catch (_) {
        adminButton.hidden = true;
      }
    }
    checkAdmin();

    const observer = new MutationObserver(() => {
      const adminPanel = document.getElementById("settingsPanelAdmin");
      const rolesPanel = document.getElementById("roles-insignias");
      if (adminPanel && rolesPanel && rolesPanel.parentElement !== adminPanel) adminPanel.append(rolesPanel);
    });
    observer.observe(settings, { childList: true, subtree: true });

    document.addEventListener("click", event => {
      if (event.target.closest('[data-go="settings"]')) showHome();
    });
    showHome();
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
})();
