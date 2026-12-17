(() => {
  "use strict";

  if (window.__ALS_SETTINGS_CATEGORIES__) return;
  window.__ALS_SETTINGS_CATEGORIES__ = true;

  const start = () => {
    const section = document.querySelector(
      '#settings, #ajustes, [data-view="settings"], [data-view="ajustes"]'
    );

    if (!section || section.dataset.categoriesReady === "1") return;
    section.dataset.categoriesReady = "1";

    const candidates = [...section.querySelectorAll(
      '.card, .setting-card, [data-setting-card]'
    )].filter(el => !el.querySelector('.card, .setting-card, [data-setting-card]'));

    if (!candidates.length) {
      console.warn("Ajustes: no se encontraron tarjetas para organizar.");
      return;
    }

    const groups = [
      {id:"horarios", title:"Horarios y ubicación", icon:"🕌",
       test:/horario|oraci|salat|ubicaci|ciudad|pa[ií]s|m[eé]todo|c[aá]lculo|gps|adhan/i},
      {id:"avisos", title:"Avisos y Adhan", icon:"🔔",
       test:/aviso|notific|sonido|adhan|az[aá]n|llamada|alerta|recordatorio/i},
      {id:"roles", title:"Roles e insignias", icon:"🏅",
       test:/rol|insignia|permiso|administrador|miembro|rango|badge/i},
      {id:"general", title:"Otros ajustes", icon:"⚙️", test:/.*/}
    ];

    const assigned = new Map(groups.map(g => [g.id, []]));

    for (const card of candidates) {
      const content = (card.innerText || card.textContent || "").trim();
      const group = groups.find(g => g.id !== "general" && g.test.test(content))
        || groups[3];
      assigned.get(group.id).push(card);
    }

    const style = document.createElement("style");
    style.textContent = `
      .als-settings-categories{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:12px;margin:14px 0}
      .als-settings-category{border:1px solid var(--border-color,#ddd);border-radius:14px;padding:16px;background:var(--card-bg,rgba(128,128,128,.08));color:inherit;text-align:start;font:inherit;cursor:pointer}
      .als-settings-category strong{display:block;margin-top:8px}
      .als-settings-category[aria-pressed="true"]{outline:2px solid var(--primary,#0a7b50)}
      .als-settings-back{margin:8px 0 16px;padding:10px 14px;border-radius:10px;border:1px solid var(--border-color,#aaa);background:transparent;color:inherit;cursor:pointer}
      .als-settings-panel[hidden],.als-settings-home[hidden]{display:none!important}
    `;
    document.head.appendChild(style);

    const home = document.createElement("div");
    home.className = "als-settings-home";
    home.innerHTML = '<div class="als-settings-categories" aria-label="Categorías de ajustes"></div>';

    const grid = home.querySelector(".als-settings-categories");

    const panel = document.createElement("div");
    panel.className = "als-settings-panel";
    panel.hidden = true;

    const back = document.createElement("button");
    back.type = "button";
    back.className = "als-settings-back";
    back.textContent = "← Todas las categorías";

    const heading = document.createElement("h3");
    heading.className = "als-settings-heading";
    panel.append(back, heading);

    const originalParent = candidates[0].parentElement;
    originalParent.insertBefore(home, candidates[0]);
    originalParent.insertBefore(panel, candidates[0]);

    const buttons = new Map();

    function showHome() {
      panel.hidden = true;
      home.hidden = false;
      buttons.forEach(b => b.setAttribute("aria-pressed", "false"));
    }

    function showGroup(group) {
      home.hidden = true;
      panel.hidden = false;
      heading.textContent = group.icon + " " + group.title;
      buttons.forEach((b, id) => b.setAttribute("aria-pressed",
        id === group.id ? "true" : "false"));
      for (const g of groups) {
        for (const card of assigned.get(g.id)) {
          card.hidden = g.id !== group.id;
          panel.appendChild(card);
        }
      }
    }

    for (const group of groups) {
      if (!assigned.get(group.id).length) continue;

      const button = document.createElement("button");
      button.type = "button";
      button.className = "als-settings-category";
      button.setAttribute("aria-pressed", "false");

      const icon = document.createElement("span");
      icon.textContent = group.icon;
      icon.style.fontSize = "25px";

      const title = document.createElement("strong");
      title.textContent = group.title;

      const count = document.createElement("small");
      count.textContent = assigned.get(group.id).length +
        (assigned.get(group.id).length === 1 ? " opción" : " opciones");

      button.append(icon, title, count);
      button.addEventListener("click", () => showGroup(group));
      grid.appendChild(button);
      buttons.set(group.id, button);
    }

    back.addEventListener("click", showHome);

    for (const group of groups) {
      for (const card of assigned.get(group.id)) {
        card.hidden = true;
        panel.appendChild(card);
      }
    }

    showHome();
    console.info("Categorías de ajustes preparadas.");
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, {once:true});
  } else {
    start();
  }
})();
