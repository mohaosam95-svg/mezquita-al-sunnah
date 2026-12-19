(() => {
  "use strict";

  if (window.__ALS_SETTINGS_V3__) return;
  window.__ALS_SETTINGS_V3__ = true;

  const $ = id => document.getElementById(id);

  const categories = [
    {
      id: "location",
      icon: "📍",
      title: "Horarios y ubicación",
      description: "Ciudad, localización GPS y cálculo de los horarios."
    },
    {
      id: "alerts",
      icon: "🔔",
      title: "Notificaciones y Adhan",
      description: "Avisos de oración, notificaciones y preferencias de sonido."
    },
    {
      id: "language",
      icon: "🌐",
      title: "Idiomas",
      description: "Idioma de la aplicación y preferencias lingüísticas."
    },
    {
      id: "account",
      icon: "👤",
      title: "Mi cuenta",
      description: "Perfil personal, correo electrónico y seguridad."
    },
    {
      id: "admin",
      icon: "🛡️",
      title: "Administración",
      description: "Miembros, roles, insignias, cuentas y notificaciones."
    },
    {
      id: "quran",
      icon: "📖",
      title: "Corán y Mushaf",
      description: "Preferencias de lectura, traducción, recitación y tafsir."
    },
    {
      id: "adhkar",
      icon: "🤲",
      title: "Adhkar",
      description: "Preferencias de adhkar, contadores y progreso."
    }
  ];

  function create(tag, text, className) {
    const element = document.createElement(tag);
    if (text !== undefined) element.textContent = text;
    if (className) element.className = className;
    return element;
  }

  function identifyCategory(card) {
    if (card.dataset.alsCategory) return card.dataset.alsCategory;

    const id = (card.id || "").toLowerCase();
    const text = (card.innerText || "").toLowerCase();

    if (/quran|mushaf|recitador/.test(id)) return "quran";
    if (/adhkar|dhikr/.test(id)) return "adhkar";
    if (/adhan|notification|push|alert/.test(id)) return "alerts";
    if (/prayer|horario|location|gps/.test(id)) return "location";
    if (/profile|account|auth|cuenta/.test(id)) return "account";

    if (id === "alslanguagesettings" ||
        /idioma|language|español|english|العربية/.test(text)) {
      return "language";
    }

    if (id === "roles-insignias" ||
        id === "als-admin-tools" ||
        /administración|gestión de miembros|crear rol|insignia|administrador/.test(text)) {
      return "admin";
    }

    if (/adhan|notificaci|aviso de oración|sonido|alerta/.test(text)) {
      return "alerts";
    }

    if (/horarios|ubicación|ciudad|gps|método de cálculo/.test(text)) {
      return "location";
    }

    if (/corán|quran|mushaf|recitador|tafsir|traducción/.test(text)) {
      return "quran";
    }

    if (/adhkar|súplicas|recuerdos islámicos/.test(text)) {
      return "adhkar";
    }

    if (/cuenta|perfil|correo electrónico|contraseña|seguridad/.test(text)) {
      return "account";
    }

    return "account";
  }

  function openModule(id) {
    const target = $(id);
    if (!target) {
      alert("Esta sección todavía no está disponible.");
      return;
    }

    if (typeof window.go === "function") {
      window.go(id);
      return;
    }

    const button = document.querySelector(`[data-go="${id}"]`);
    if (button) button.click();
  }

  function addModuleLink(container, module, label) {
    const button = create("button", label, "btn secondary");
    button.type = "button";
    button.addEventListener("click", () => openModule(module));
    container.append(button);
  }

  function init() {
    const settings = $("settings");

    if (!settings || settings.dataset.alsCategoriesReady === "1") {
      return;
    }

    const cards = [...settings.children].filter(element =>
      element.classList?.contains("card") ||
      element.classList?.contains("als-admin-panel") ||
      element.id === "roles-insignias" ||
      element.id === "als-admin-tools"
    );

    const grouped = Object.fromEntries(
      categories.map(category => [category.id, []])
    );

    cards.forEach(card => {
      const category = identifyCategory(card);
      if (grouped[category]) {
        grouped[category].push(card);
      } else {
        grouped.account.push(card);
      }
    });

    const style = create("style");
    style.textContent = `
      #als-settings-categories {
        margin-top: 16px;
      }

      #als-settings-categories .als-settings-nav {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
        gap: 12px;
      }

      #als-settings-categories .als-category {
        display: block;
        width: 100%;
        min-height: 92px;
        padding: 16px;
        text-align: left;
        border: 1px solid #dce5dd;
        border-radius: 14px;
        background: var(--card, #fff);
        color: var(--text, #183d2b);
        cursor: pointer;
        transition: transform .15s ease, border-color .15s ease;
      }

      #als-settings-categories .als-category:active {
        transform: scale(.98);
      }

      #als-settings-categories .als-category strong {
        display: block;
        font-size: 16px;
        margin-bottom: 7px;
      }

      #als-settings-categories .als-category small {
        display: block;
        line-height: 1.45;
        opacity: .75;
      }

      #als-settings-categories .als-detail {
        display: none;
      }

      #als-settings-categories .als-detail.active {
        display: block;
      }

      #als-settings-categories .als-detail-title {
        margin: 12px 0;
      }

      #als-settings-categories .als-detail-description {
        opacity: .75;
        margin-bottom: 16px;
      }

      #als-settings-categories .als-empty {
        padding: 16px;
        border: 1px solid #dce5dd;
        border-radius: 12px;
        margin: 12px 0;
      }

      #als-settings-categories .als-empty p {
        line-height: 1.55;
      }

      #als-settings-categories .als-back {
        margin-bottom: 12px;
      }

      #als-settings-categories .als-detail > .card {
        margin: 12px 0;
      }

      /* Cada categoría se abre como una pantalla independiente, sin obligar
         al usuario a buscar el contenido más abajo en la página de ajustes. */
      #als-settings-categories .als-settings-detail {
        display: none;
      }

      #als-settings-categories .als-settings-detail.active {
        display: block;
        position: fixed;
        inset: 0;
        z-index: 10000;
        display: block;
        overflow-y: auto;
        overscroll-behavior: contain;
        -webkit-overflow-scrolling: touch;
        background: var(--bg, #f3f6f3);
        padding: max(14px, env(safe-area-inset-top)) 14px
          calc(24px + env(safe-area-inset-bottom));
      }

      #als-settings-categories .als-back {
        position: sticky;
        top: 0;
        z-index: 2;
        display: inline-flex;
        align-items: center;
        gap: 8px;
        min-height: 46px;
        padding: 10px 15px;
        margin: 0 0 12px;
        border: 1px solid var(--line, #dce5dd);
        border-radius: 12px;
        background: var(--card, #fff);
        color: var(--green, #0a4d2c);
        box-shadow: 0 2px 8px #123b1e12;
      }

      body.als-settings-open {
        overflow: hidden;
      }

      #als-settings-categories .als-detail-title {
        font-size: 21px;
        margin: 8px 0 6px;
      }

      @media (max-width: 480px) {
        #als-settings-categories .als-settings-nav {
          grid-template-columns: 1fr;
        }
      }
    `;
    document.head.append(style);

    const shell = create("div");
    shell.id = "als-settings-categories";

    const nav = create("div");
    nav.className = "als-settings-nav";

    const detail = create("div");
    detail.className = "als-settings-detail";

    const back = create("button", "← Atrás", "btn secondary als-back");
    back.type = "button";
    detail.append(back);

    const panels = {};

    function showHome() {
      detail.classList.remove("active");
      document.body.classList.remove("als-settings-open");
      nav.hidden = false;

      Object.values(panels).forEach(panel => {
        panel.classList.remove("active");
      });

      window.scrollTo({ top: 0, behavior: "smooth" });
    }

    async function refreshAdminVisibility() {
      let allowed = false;
      try {
        const client = window.mezquitaSupabase;
        if (client?.auth) {
          const { data, error } = await client.auth.getUser();
          if (!error && data.user) {
            const { data: profile, error: profileError } = await client
              .from("profiles")
              .select("role")
              .eq("id", data.user.id)
              .maybeSingle();
            if (!profileError) {
              allowed = ["admin", "superadmin"].includes(profile?.role) ||
                data.user.app_metadata?.role === "superadmin";
            }
          }
        }
      } catch (error) {
        console.warn("No se pudo verificar el acceso a Administración:", error);
      }

      const adminButton = nav.querySelector('[data-category="admin"]');
      if (adminButton) adminButton.hidden = !allowed;
      if (!allowed && panels.admin?.classList.contains("active")) showHome();
    }

    function showCategory(category) {
      if (category.id === "admin" &&
          nav.querySelector('[data-category="admin"]')?.hidden) return;
      const panel = panels[category.id];
      if (!panel) return;

      nav.hidden = true;
      document.body.classList.add("als-settings-open");

      Object.values(panels).forEach(item => {
        item.classList.remove("active");
      });

      panel.classList.add("active");
      detail.classList.add("active");

      window.scrollTo({ top: 0, behavior: "smooth" });
    }

    categories.forEach(category => {
      const button = create("button", undefined, "als-category");
      button.type = "button";
      button.dataset.category = category.id;
      if (category.id === "admin") button.hidden = true;

      const title = create(
        "strong",
        `${category.icon} ${category.title}`
      );

      const description = create("small", category.description);

      button.append(title, description);
      button.addEventListener("click", () => showCategory(category));

      nav.append(button);

      const panel = create("div");
      panel.className = "als-detail";
      panel.dataset.category = category.id;

      const heading = create(
        "h3",
        `${category.icon} ${category.title}`,
        "als-detail-title"
      );

      const intro = create(
        "p",
        category.description,
        "als-detail-description"
      );

      panel.append(heading, intro);

      grouped[category.id].forEach(card => {
        card.hidden = false;
        panel.append(card);
      });

      if (grouped[category.id].length === 0) {
        const empty = create("div", undefined, "als-empty");

        const messages = {
          account: "Aquí se agruparán los ajustes del perfil, correo electrónico y seguridad de la cuenta.",
          quran: "Aquí se agruparán los ajustes del lector del Corán y del Mushaf.",
          adhkar: "Aquí se agruparán los ajustes de los adhkar, sus contadores y el progreso.",
          admin: "Las herramientas administrativas aparecerán aquí cuando estén disponibles para tu cuenta.",
          language: "Aquí se mostrarán las preferencias de idioma disponibles."
        };

        empty.append(create("p", messages[category.id] ||
          "Todavía no hay controles configurados en este apartado."));

        if (category.id === "account") {
          addModuleLink(empty, "community", "Abrir comunidad y miembros");
        }

        panel.append(empty);
      }

      if (category.id === "quran") {
        addModuleLink(panel, "quran", "Abrir el Corán y sus ajustes");
      } else if (category.id === "adhkar") {
        addModuleLink(panel, "adhkar", "Abrir Adhkar");
      }

      panels[category.id] = panel;
      detail.append(panel);
    });

    back.addEventListener("click", showHome);

    // Las tarjetas ya están dentro de su panel correspondiente.
    // No establecer hidden=true aquí: eso ocultaría también los controles
    // de la categoría seleccionada. La visibilidad la gestiona .als-detail.

    shell.append(nav, detail);
    settings.append(shell);

    // Reubicar también los módulos que se crean después del inicio de sesión.
    const settingsObserver = new MutationObserver(records => {
      for (const record of records) {
        for (const node of record.addedNodes) {
          if (!(node instanceof HTMLElement)) continue;
          if (!node.matches(".card, .als-admin-panel, #roles-insignias, #als-admin-tools")) continue;
          if (node.closest("#als-settings-categories")) continue;

          const categoryId = identifyCategory(node);
          const target = detail.querySelector(
            `.als-detail[data-category="${categoryId}"]`
          );
          if (!target || target.contains(node)) continue;

          node.hidden = false;
          target.append(node);
        }
      }
    });
    settingsObserver.observe(settings, { childList: true });

    settings.dataset.alsCategoriesReady = "1";
    showHome();
    void refreshAdminVisibility();

    // Recalcular la visibilidad al iniciar/cerrar sesión o cambiar de cuenta.
    const auth = window.mezquitaSupabase?.auth;
    if (auth?.onAuthStateChange && !settings.dataset.alsAdminVisibilityListener) {
      settings.dataset.alsAdminVisibilityListener = "1";
      auth.onAuthStateChange(() => {
        setTimeout(() => void refreshAdminVisibility(), 0);
      });
    }
  }

  function start() {
    setTimeout(init, 1800);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }

  window.addEventListener("load", start, { once: true });

  document.addEventListener("click", event => {
    if (event.target.closest('[data-go="settings"]')) {
      setTimeout(init, 500);
    }
  });
})();
