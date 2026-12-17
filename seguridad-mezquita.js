(() => {
  "use strict";

  if (window.__MEZQUITA_SECURITY_LOADED__) return;
  window.__MEZQUITA_SECURITY_LOADED__ = true;

  const MAX_TEXT = 5000;
  const MAX_NAME = 100;
  const MAX_EMAIL = 254;

  // 1. Evitar que la aplicación se cargue en conexiones inseguras.
  const localHost = ["localhost", "127.0.0.1"].includes(location.hostname);
  if (location.protocol !== "https:" && !localHost) {
    document.body.replaceChildren();
    const warning = document.createElement("h2");
    warning.textContent = "Conexión no segura. Abre la aplicación mediante HTTPS.";
    document.body.appendChild(warning);
    return;
  }

  // 2. Política de referencia: no enviar la URL completa a otras webs.
  let referrer = document.querySelector('meta[name="referrer"]');
  if (!referrer) {
    referrer = document.createElement("meta");
    referrer.name = "referrer";
    document.head.appendChild(referrer);
  }
  referrer.content = "strict-origin-when-cross-origin";

  // 3. Herramienta segura para mostrar texto recibido de usuarios.
  window.mezquitaSecurity = Object.freeze({
    text(value, max = MAX_TEXT) {
      return String(value ?? "").slice(0, max);
    },

    validEmail(value) {
      const email = String(value || "").trim();
      return email.length <= MAX_EMAIL &&
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    },

    validImage(file) {
      return !!file &&
        ["image/jpeg", "image/png", "image/webp"].includes(file.type) &&
        file.size > 0 &&
        file.size <= 10 * 1024 * 1024;
    },

    safeUrl(value) {
      try {
        const url = new URL(value, location.origin);
        return ["https:", "http:"].includes(url.protocol) &&
          !["javascript:", "data:", "vbscript:"].includes(url.protocol);
      } catch {
        return false;
      }
    }
  });

  // 4. Limitar campos de texto y formularios.
  function protectElement(element) {
    if (!(element instanceof HTMLElement)) return;

    if (element.matches("input[type='email']")) {
      element.maxLength = MAX_EMAIL;
      element.autocomplete ||= "email";
    }

    if (element.matches("input[type='password']")) {
      element.maxLength = 128;
      element.autocomplete ||= "current-password";
    }

    if (element.matches("input[type='file']")) {
      element.addEventListener("change", () => {
        const file = element.files && element.files[0];
        if (file && !window.mezquitaSecurity.validImage(file) &&
            element.accept.includes("image")) {
          element.value = "";
          alert("Imagen no válida. Usa JPG, PNG o WebP de hasta 10 MB.");
        }
      });
    }

    if (element.matches("input:not([type]), input[type='text']")) {
      element.maxLength = Math.min(element.maxLength > 0 ?
        element.maxLength : MAX_NAME, MAX_NAME);
    }

    if (element.matches("textarea")) {
      element.maxLength = Math.min(element.maxLength > 0 ?
        element.maxLength : MAX_TEXT, MAX_TEXT);
    }
  }

  document.querySelectorAll("input,textarea").forEach(protectElement);

  // 5. Aplicar los límites también a campos creados dinámicamente.
  const observer = new MutationObserver(records => {
    for (const record of records) {
      for (const node of record.addedNodes) {
        if (!(node instanceof HTMLElement)) continue;
        protectElement(node);
        node.querySelectorAll?.("input,textarea").forEach(protectElement);
      }
    }
  });

  observer.observe(document.documentElement, {
    childList: true,
    subtree: true
  });

  // 6. Evitar enlaces externos inseguros.
  function protectLinks(root = document) {
    root.querySelectorAll?.("a[href]").forEach(link => {
      const href = link.getAttribute("href") || "";
      if (/^\s*(javascript|data|vbscript):/i.test(href)) {
        link.removeAttribute("href");
        return;
      }

      try {
        const url = new URL(href, location.origin);
        if (url.origin !== location.origin) {
          link.target = "_blank";
          link.rel = "noopener noreferrer";
        }
      } catch {
        link.removeAttribute("href");
      }
    });
  }

  protectLinks();

  const linkObserver = new MutationObserver(records => {
    for (const record of records) {
      for (const node of record.addedNodes) {
        if (node instanceof HTMLElement) {
          if (node.matches("a[href]")) {
            protectLinks(node.parentElement || document);
          } else {
            protectLinks(node);
          }
        }
      }
    }
  });

  linkObserver.observe(document.documentElement, {
    childList: true,
    subtree: true
  });

  // 7. No almacenar contraseñas en almacenamiento web.
  document.addEventListener("submit", event => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement)) return;

    form.querySelectorAll('input[type="password"]').forEach(input => {
      input.setAttribute("autocomplete",
        input.id.includes("register") ? "new-password" : "current-password");
    });
  }, true);

  // 8. No mostrar detalles técnicos internos al usuario.
  window.addEventListener("unhandledrejection", event => {
    console.error("Error interno de la aplicación:", event.reason);
  });

  // 9. Verificar que la sesión no se haya revocado.
  const db = window.mezquitaSupabase;

  if (db?.auth) {
    db.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT" || event === "USER_DELETED") {
        document.dispatchEvent(
          new CustomEvent("mezquita:session-ended")
        );
      }
    });
  }

  console.info("Protecciones básicas de Mezquita Al-Sunnah activadas.");
})();
