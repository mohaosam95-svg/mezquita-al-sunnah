(() => {
  const URL = "https://faqfipofrexhbyhycjfq.supabase.co";
  const KEY = "sb_publishable_ZWcnDolwodCyaJ6hm7EuqQ_Y3HMJcJf";
  const PUBLIC_APP_URL = "https://mohaosam95-svg.github.io/mezquita-al-sunnah/";
  const oauthRedirect = () => {
    try { return new URL("./", location.href).toString(); }
    catch { return PUBLIC_APP_URL; }
  };
  // Limitar las peticiones de autenticación para que una red bloqueada
  // no deje los botones esperando indefinidamente.
  const authFetch = (input, init = {}) => {
    const controller = new AbortController();
    const originalSignal = init.signal;
    const abortFromOriginal = () => controller.abort(originalSignal?.reason);
    if (originalSignal?.aborted) abortFromOriginal();
    else originalSignal?.addEventListener("abort", abortFromOriginal, { once: true });
    const timeoutId = setTimeout(() => controller.abort(), 15000);
    return window.fetch(input, { ...init, signal: controller.signal }).finally(() => {
      clearTimeout(timeoutId);
      originalSignal?.removeEventListener("abort", abortFromOriginal);
    });
  };
  const fallbackStorage = new Map();
  const safeStorage = {
    getItem(key) { try { return window.localStorage.getItem(key); } catch (_) { return fallbackStorage.get(key) ?? null; } },
    setItem(key, value) { try { window.localStorage.setItem(key, value); } catch (_) { fallbackStorage.set(key, String(value)); } },
    removeItem(key) { try { window.localStorage.removeItem(key); } catch (_) {} fallbackStorage.delete(key); }
  };
  const safeSessionGet = key => { try { return window.sessionStorage.getItem(key); } catch (_) { return null; } };
  const safeSessionSet = (key, value) => { try { window.sessionStorage.setItem(key, value); } catch (_) {} };
  const safeSessionRemove = key => { try { window.sessionStorage.removeItem(key); } catch (_) {} };
  const reportAuthError = message => window.dispatchEvent(new CustomEvent("als:auth-error", { detail: { message: String(message || "Error de autenticación").slice(0, 1800) } }));
  const sb = window.supabase.createClient(URL, KEY, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      storage: safeStorage
    },
    global: { fetch: authFetch }
  });
  window.mezquitaSupabase = sb;
  // Este módulo es el único propietario del renderizado de Comunidad y miembros.
  window.__ALS_AUTH_MEMBER_DIRECTORY__ = true;

  const style = document.createElement("style");
  style.textContent = `
    #masjid-auth-gate {
      position:fixed;inset:0;z-index:999999;background:#f4f1e8;
      display:flex;align-items:center;justify-content:center;
      padding:20px;font-family:system-ui,sans-serif;
    }
    #masjid-auth-gate .auth-card {
      width:100%;max-width:420px;background:white;padding:28px;
      border-radius:22px;box-shadow:0 12px 45px #0002;
      text-align:center;color:#183d2b;
    }
    #masjid-auth-gate h2 {margin:8px 0}
    #masjid-auth-gate .auth-logo{display:block;width:112px;height:112px;object-fit:cover;margin:0 auto 12px;border-radius:24px;background:#fff;box-shadow:0 5px 18px #123b1e18;padding:0;}
    #masjid-auth-gate input {
      box-sizing:border-box;width:100%;padding:14px;margin:7px 0;
      border:1px solid #ddd;border-radius:12px;font-size:16px;
    }
    #masjid-auth-gate button {
      width:100%;padding:14px;margin-top:10px;border:0;
      border-radius:12px;background:#14532d;color:white;
      font-size:16px;font-weight:600;
    }
    #masjid-auth-gate .auth-secondary {
      background:#eee;color:#183d2b;
    }
    #masjid-auth-gate .auth-google {
      display:flex;align-items:center;justify-content:center;gap:12px;
      background:#fff;color:#263238;border:1px solid #d5ddd7;
      box-shadow:0 2px 6px #0000000d;
    }
    #masjid-auth-gate .auth-google .google-g-icon {
      display:block;flex:0 0 22px;
    }
    #masjid-auth-gate .auth-google:disabled {opacity:.65;cursor:wait;}
    #masjid-auth-gate .auth-status {
      font-size:14px;min-height:40px;margin-top:12px;
      overflow-wrap:anywhere;
    }
    #masjid-auth-gate .auth-intro{font-size:14px;line-height:1.55;color:#64756a;margin:8px 0 18px}
    #masjid-auth-gate .auth-divider{font-size:12px;color:#829087;margin:14px 0 2px}
    #als-guest-banner[hidden]{display:none!important}
    #als-guest-banner{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:8px 0 12px;padding:10px 12px;border:1px solid #e6d39a;border-radius:12px;background:#fff8e6;color:#604c1d;font-size:13px}
    #als-guest-banner button{border:0;border-radius:9px;padding:8px 10px;background:#14532d;color:#fff;font-weight:700;white-space:nowrap}
    body.als-guest-mode .account-only{display:none!important}

    .member-profile,.member-list-card {
      display:flex;align-items:center;gap:12px;min-width:0;
      box-sizing:border-box;padding:12px;margin:0;border-radius:14px;
      background:#fff;border:1px solid #e1e9e2;
      box-shadow:0 2px 9px #173c2810;
    }
    .member-directory {
      display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));
      gap:10px;margin-top:10px;
    }
    .member-avatar {
      width:56px;height:56px;min-width:56px;flex:none;
      border-radius:12px;overflow:hidden;
      background:#e9eee9;display:flex;
      align-items:center;justify-content:center;
    }
    .member-avatar img {
      width:100%;height:100%;object-fit:cover;
    }
    .member-avatar svg {
      width:55px;height:55px;fill:#829487;
    }
    .member-info {min-width:0;flex:1}
    .member-info strong {
      display:block;color:#183d2b;font-size:16px;
      overflow-wrap:anywhere;
    }
    .member-info small {
      display:block;color:#718075;margin-top:5px;
    }
    .member-role {
      display:inline-flex;align-items:center;margin:0;padding:5px 9px;
      background:#e8f1e9;color:#245b37;
      border:1px solid #d5e5d7;border-radius:20px;font-size:11px;font-weight:700;
    }
    .member-role-list{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:7px;min-width:0}
    .member-role-list .member-role{flex:0 0 auto;}
    .member-upload {
      margin-top:7px;border:0;border-radius:9px;
      background:#14532d;color:white;padding:7px 10px;
      font-size:11px;font-weight:700;max-width:100%;
    }
    .member-info{min-width:0;flex:1;overflow-wrap:anywhere}
    .member-profile .member-info strong,.member-list-card .member-info strong{display:block;color:#183d2b;font-size:15px;overflow-wrap:anywhere}
    .member-list-card:not(.member-profile){position:relative;cursor:pointer}.member-list-card:not(.member-profile):hover,.member-list-card:not(.member-profile):focus,.member-list-card:not(.member-profile).show-member-summary{z-index:90}
    .member-hover-summary{display:none;position:absolute;left:8px;right:8px;top:calc(100% + 6px);z-index:80;padding:12px;border:1px solid #d9e5dc;border-radius:12px;background:#fff;color:#294333;box-shadow:0 12px 30px #102e1d30;white-space:normal;font-size:13px;line-height:1.45;pointer-events:auto}
    .member-hover-summary strong{font-size:13px!important;color:#14532d!important}
    .member-list-card:not(.member-profile):hover .member-hover-summary,.member-list-card:not(.member-profile):focus .member-hover-summary,.member-list-card:not(.member-profile).show-member-summary .member-hover-summary{display:block}
    .member-edit-toggle{display:block;margin-top:10px;border:0;border-radius:9px;padding:8px 11px;background:#14532d;color:#fff;font-weight:700}
    .member-edit-form:not([hidden]){display:grid;gap:5px;width:100%;margin-top:10px;padding-top:10px;border-top:1px solid #e1e9e2}
    .member-edit-form label{font-size:12px;color:#52675a}
    .member-edit-form input,.member-edit-form textarea{box-sizing:border-box;width:100%;padding:9px;border:1px solid #d7e1d8;border-radius:9px;background:#fbfdfb;color:#183d2b;font:inherit;font-size:14px}
    .member-edit-form textarea{min-height:76px;resize:vertical}
    .member-edit-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:5px}
    .member-edit-actions button{border:0;border-radius:9px;padding:9px 12px;background:#14532d;color:white;font-weight:700}
    .member-edit-actions button.secondary{background:#e8efe9;color:#14532d}
    .member-edit-status{font-size:12px;color:#64756a;min-height:16px}
    @media(hover:none){.member-hover-summary{position:static;margin-top:8px;box-shadow:none;pointer-events:auto}.member-list-card:not(.member-profile).show-member-summary .member-hover-summary{display:block}}
    .member-directory-search{margin:8px 0 10px;width:100%;box-sizing:border-box}
    @media(max-width:420px){.member-profile,.member-list-card{padding:10px;gap:10px}.member-directory{grid-template-columns:1fr}}
    .member-list-title {
      margin:22px 0 8px;color:#183d2b;
    }
    .member-list-card .member-avatar {
      width:56px;height:56px;min-width:56px;border-radius:12px;
    }
    .member-list-card .member-avatar svg {
      width:36px;height:36px;
    }
    .member-status {
      font-size:13px;color:#64756a;margin:10px 0;
    }
  `;
  document.head.appendChild(style);

  const gate = document.createElement("div");
  gate.id = "masjid-auth-gate";
  gate.innerHTML = `
    <div class="auth-card">
      <img class="auth-logo" src="logo-alsunnah.jpg" alt="Logotipo de Masjid Al-Sunnah" width="112" height="112">
      <h2>Masjid Al-Sunnah</h2>
      <p class="auth-welcome">Bienvenido a nuestra comunidad</p>
      <p class="auth-intro">Un espacio para la oración, el Corán, los adhkar y la vida de nuestra comunidad en Valdepeñas.</p>

      <form id="masjid-login">
        <input id="auth-email" type="email"
          placeholder="Correo electrónico" required>
        <input id="auth-password" type="password"
          placeholder="Contraseña" required minlength="6">
        <button type="submit">Iniciar sesión</button>
      </form>
      <button type="button" id="auth-google" class="auth-google">
        <svg class="google-g-icon" viewBox="0 0 48 48" width="22" height="22" aria-hidden="true" focusable="false">
          <path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11c-.5 2.5-1.9 4.6-4.1 6v5h6.6c3.9-3.6 6.1-8.8 6.1-14.7z"/>
          <path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.8l-6.6-5c-1.8 1.2-4.1 2-6.9 2-5.3 0-9.8-3.6-11.4-8.4H5.8v5.2C9.2 39.5 16 44 24 44z"/>
          <path fill="#FBBC05" d="M12.6 27.8a12 12 0 0 1 0-7.6V15H5.8a20 20 0 0 0 0 18z"/>
          <path fill="#EA4335" d="M24 11.8c3 0 5.7 1 7.8 3.1l5.8-5.8C34.1 5.8 29.5 4 24 4 16 4 9.2 8.5 5.8 15l6.8 5.2c1.6-4.8 6.1-8.4 11.4-8.4z"/>
        </svg> Continuar con Google
      </button>

      <form id="masjid-register" hidden>
        <input id="auth-name" placeholder="Nombre completo" required>
        <input id="auth-name-ar" placeholder="الاسم بالعربية">
        <label for="auth-gender-register" style="display:block;text-align:left;font-size:13px;color:#526357;margin-top:8px">Sexo para organizar el directorio (dato privado)</label>
        <select id="auth-gender-register" required style="width:100%;padding:14px;margin:7px 0;border:1px solid #ddd;border-radius:12px;font:inherit">
          <option value="unspecified">Prefiero no indicarlo</option><option value="male">Hombre</option><option value="female">Mujer</option>
        </select>
        <input id="auth-email-register" type="email"
          placeholder="Correo electrónico" required>
        <input id="auth-password-register" type="password"
          placeholder="Crear contraseña" required minlength="8">
        <button type="submit">Crear cuenta</button>
      </form>

      <button id="auth-toggle" class="auth-secondary">
        Crear una cuenta nueva
      </button>
      <button id="auth-reset" class="auth-secondary">
        He olvidado mi contraseña
      </button>
      <div class="auth-divider">O también puedes</div>
      <button type="button" id="auth-guest" class="auth-secondary">Entrar como invitado · Solo lectura</button>
      <p id="auth-status" class="auth-status" role="status"></p>
    </div>
  `;
  document.body.appendChild(gate);

  const $ = id => document.getElementById(id);
  const status = message => $("auth-status").textContent = message;
  let guestMode = safeSessionGet("als_guest_mode") === "1";
  window.ALS_GUEST_MODE = guestMode;
  const guestBanner = document.createElement("div");
  guestBanner.id = "als-guest-banner";
  guestBanner.hidden = true;
  guestBanner.innerHTML = '<span>👁️ Modo invitado · Solo lectura</span><button type="button" id="als-guest-exit">Iniciar sesión</button>';
  document.querySelector(".app")?.prepend(guestBanner);
  $("als-guest-exit").onclick = () => {
    safeSessionRemove("als_guest_mode");
    guestMode = false;
    window.ALS_GUEST_MODE = false;
    guestBanner.hidden = true;
    gate.style.display = "flex";
  };
  $("auth-guest").onclick = () => {
    safeSessionSet("als_guest_mode", "1");
    guestMode = true;
    window.ALS_GUEST_MODE = true;
    refreshSession(null);
  };
  document.addEventListener("click", event => {
    if (!window.ALS_GUEST_MODE) return;
    const target = event.target;
    const navigation = target.closest("[data-go]");
    if (navigation) {
      if (["home","quran","adhkar"].includes(navigation.dataset.go)) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      window.ALS_GUEST_NOTICE?.();
      return;
    }
    if (target.closest("#als-guest-exit,#language")) return;
    if (target.closest("button,a,input,select,textarea,[role=button]")) {
      event.preventDefault();
      event.stopImmediatePropagation();
      window.ALS_GUEST_NOTICE?.();
    }
  }, true);
  document.addEventListener("submit", event => {
    if (!window.ALS_GUEST_MODE) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    window.ALS_GUEST_NOTICE?.();
  }, true);
  document.addEventListener("touchend", event => {
    if (window.ALS_GUEST_MODE && event.target.closest("#adhkar,#als-mushaf-root,.mushaf-reader")) {
      event.stopImmediatePropagation();
    }
  }, true);
  function applyGuestReadOnly() {
    document.querySelectorAll("[data-als-guest-disabled]").forEach(control => {
      if (window.ALS_GUEST_MODE) return;
      if ("disabled" in control) control.disabled = control.dataset.alsGuestWasDisabled === "1";
      if (control.dataset.alsGuestHadAriaDisabled !== undefined) control.setAttribute("aria-disabled", control.dataset.alsGuestHadAriaDisabled);
      else control.removeAttribute("aria-disabled");
      delete control.dataset.alsGuestDisabled;
      delete control.dataset.alsGuestWasDisabled;
      delete control.dataset.alsGuestHadAriaDisabled;
    });
    if (!window.ALS_GUEST_MODE) return;
    document.querySelectorAll("input,textarea,select,button,a,[role=button]").forEach(control => {
      if (control.matches("[data-go],#als-guest-exit,#language")) return;
      if (control.closest("#masjid-auth-gate")) return;
      if (control.dataset.alsGuestDisabled === "1") return;
      control.dataset.alsGuestWasDisabled = "disabled" in control && control.disabled ? "1" : "0";
      if (control.hasAttribute("aria-disabled")) control.dataset.alsGuestHadAriaDisabled = control.getAttribute("aria-disabled");
      if ("disabled" in control) control.disabled = true;
      else control.setAttribute("aria-disabled", "true");
      control.dataset.alsGuestDisabled = "1";
    });
  }
  const guestObserver = new MutationObserver(applyGuestReadOnly);
  guestObserver.observe(document.body, { childList: true, subtree: true });
  window.ALS_GUEST_NOTICE = () => {
    const message = window.alsTranslateText
      ? window.alsTranslateText("El modo invitado es solo de lectura. Inicia sesión para utilizar esta función.")
      : "El modo invitado es solo de lectura. Inicia sesión para utilizar esta función.";
    const bannerText = guestBanner.querySelector("span");
    if (bannerText) bannerText.textContent = message;
    window.setTimeout(() => {
      if (bannerText) bannerText.textContent = window.alsTranslateText
        ? window.alsTranslateText("👁️ Modo invitado · Solo lectura")
        : "👁️ Modo invitado · Solo lectura";
    }, 3500);
  };

  // Supabase devuelve los errores OAuth en el fragmento de la URL.
  // Los mostramos para que el usuario vea la causa real y no un fallo genérico.
  const oauthParams = new URLSearchParams(location.hash.startsWith("#")
    ? location.hash.slice(1)
    : "");
  const oauthError = oauthParams.get("error_description") || oauthParams.get("error");
  if (oauthError) {
    status("Google no pudo completar la conexión: " + oauthError.replace(/\+/g, " "));
  }

  $("auth-toggle").onclick = () => {
    const registering = $("masjid-register").hidden;
    $("masjid-register").hidden = !registering;
    $("masjid-login").hidden = registering;
    $("auth-google").hidden = registering;
    $("auth-reset").hidden = registering;
    $("auth-toggle").textContent = registering
      ? "Ya tengo una cuenta"
      : "Crear una cuenta nueva";
    status("");
  };

  $("masjid-register").onsubmit = async e => {
    e.preventDefault();

    const name = $("auth-name").value.trim();
    const arabic = $("auth-name-ar").value.trim();
    const email = $("auth-email-register").value.trim();
    const password = $("auth-password-register").value;
    const gender = $("auth-gender-register").value;

    status("Creando tu cuenta...");

    const { data, error } = await sb.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: oauthRedirect(),
        data: {
          full_name: name,
          name,
          display_name_ar: arabic,
          gender
        }
      }
    });

    if (error) {
      status("No se pudo crear la cuenta: " + error.message);
      return;
    }

    if (data.session) {
      await saveProfile(data.user.id, name, arabic, gender);
      status("Cuenta creada correctamente.");
      return;
    }

    const card = gate.querySelector(".auth-card");
    card.innerHTML = `
      <div style="font-size:55px">✉️</div>
      <h2>¡Ya casi estás dentro!</h2>
      <p>Hemos registrado tu cuenta.</p>
      <p>Revisa tu correo electrónico y pulsa el enlace de confirmación para activar tu cuenta.</p>
      <p style="font-weight:bold;overflow-wrap:anywhere"></p>
      <p style="font-size:13px;color:#718075">
        Si no aparece, revisa también la carpeta de spam.
      </p>
      <button id="auth-back">Volver al inicio de sesión</button>
    `;
    card.querySelector("p:nth-of-type(3)").textContent = email;
    $("auth-back").onclick = () => location.reload();
  };

  async function saveProfile(id, name, arabic, gender = "unspecified") {
    const parts = name.split(/\s+/);
    const { error } = await sb.from("profiles").update({
      first_name: parts[0] || "",
      last_name: parts.slice(1).join(" "),
      display_name: name,
      display_name_ar: arabic || null
    }).eq("id", id);
    if (error) console.error("Perfil:", error.message);
    const preference = await sb.from("member_private_preferences").upsert({
      user_id: id, gender, updated_at: new Date().toISOString()
    }, { onConflict: "user_id" });
    if (preference.error) console.error("Preferencias privadas:", preference.error.message);
  }

  let googleProfileSetupPromise = null;
  let googleProfileSetupUserId = null;

  function isGoogleUser(user) {
    return user?.app_metadata?.provider === "google" ||
      (Array.isArray(user?.identities) && user.identities.some(identity => identity.provider === "google"));
  }

  async function completeGoogleProfileIfNeeded(user) {
    if (!isGoogleUser(user) || user.user_metadata?.als_profile_completed === true) return true;
    if (googleProfileSetupPromise && googleProfileSetupUserId === user.id) return googleProfileSetupPromise;
    googleProfileSetupUserId = user.id;
    googleProfileSetupPromise = (async () => {
      const { data: profile, error } = await sb.from("profiles")
        .select("id,first_name,last_name,display_name,display_name_ar,bio")
        .eq("id", user.id).maybeSingle();
      if (error) throw error;
      if (profile?.first_name?.trim() && profile?.display_name?.trim()) return true;

      const metadataName = user.user_metadata?.full_name || user.user_metadata?.name || "";
      const nameParts = metadataName.trim().split(/\s+/).filter(Boolean);
      const overlay = document.createElement("div");
      overlay.id = "als-google-profile-setup";
      overlay.style.cssText = "position:fixed;inset:0;z-index:1000001;display:flex;align-items:center;justify-content:center;overflow:auto;padding:20px;background:#f4f1e8;font-family:system-ui,sans-serif";
      const panel = document.createElement("form");
      panel.style.cssText = "width:min(520px,100%);max-height:calc(100dvh - 40px);overflow:auto;box-sizing:border-box;padding:24px;border-radius:22px;background:#fff;box-shadow:0 14px 50px #0002";
      const heading = document.createElement("h2");
      heading.textContent = "Completa tu perfil";
      heading.style.cssText = "margin:0 0 8px;color:#14532d";
      const intro = document.createElement("p");
      intro.textContent = "Antes de entrar en la comunidad, dinos cómo quieres aparecer en Masjid Al-Sunnah.";
      intro.style.cssText = "color:#607166;line-height:1.5;margin:0 0 18px";
      const field = (labelText, value, required = false, multiline = false) => {
        const label = document.createElement("label");
        label.textContent = labelText;
        label.style.cssText = "display:block;margin:12px 0 5px;color:#304d3a;font-size:13px;font-weight:700";
        const input = document.createElement(multiline ? "textarea" : "input");
        if (!multiline) input.type = "text";
        input.value = value || "";
        input.required = required;
        input.maxLength = multiline ? 500 : 80;
        input.style.cssText = "box-sizing:border-box;width:100%;padding:12px;border:1px solid #d8e2d9;border-radius:10px;background:#fbfdfb;font:inherit";
        if (multiline) { input.rows = 4; input.style.resize = "vertical"; }
        panel.append(label, input);
        return input;
      };
      panel.append(heading, intro);
      const first = field("Nombre", profile?.first_name || nameParts[0] || "", true);
      const last = field("Apellidos", profile?.last_name || nameParts.slice(1).join(" "));
      const arabic = field("Nombre en árabe (opcional)", profile?.display_name_ar || user.user_metadata?.display_name_ar || "");
      const bio = field("Sobre mí (opcional)", profile?.bio || "", false, true);
      const statusText = document.createElement("p");
      statusText.setAttribute("role", "status");
      statusText.style.cssText = "min-height:20px;color:#64756a;font-size:13px";
      const submit = document.createElement("button");
      submit.type = "submit";
      submit.textContent = "Guardar y entrar";
      submit.style.cssText = "width:100%;border:0;border-radius:11px;padding:13px;background:#14532d;color:white;font-weight:800;font-size:15px";
      panel.append(statusText, submit);
      overlay.appendChild(panel);
      document.body.appendChild(overlay);
      return await new Promise((resolve, reject) => {
        panel.addEventListener("submit", async event => {
          event.preventDefault();
          const firstName = first.value.trim();
          const lastName = last.value.trim();
          if (!firstName) { statusText.textContent = "Escribe tu nombre para continuar."; first.focus(); return; }
          submit.disabled = true;
          submit.textContent = "Guardando…";
          statusText.textContent = "Guardando tu perfil…";
          try {
            const values = {
              first_name: firstName,
              last_name: lastName,
              display_name: [firstName, lastName].filter(Boolean).join(" "),
              display_name_ar: arabic.value.trim() || null,
              bio: bio.value.trim() || null,
              updated_at: new Date().toISOString()
            };
            let saved = await sb.from("profiles").update(values).eq("id", user.id).select("id").maybeSingle();
            if (saved.error) throw saved.error;
            if (!saved.data) {
              const inserted = await sb.from("profiles").insert({ id: user.id, ...values });
              if (inserted.error) throw inserted.error;
            }
            const { error: metadataError } = await sb.auth.updateUser({ data: { als_profile_completed: true } });
            if (metadataError) throw metadataError;
            overlay.remove();
            resolve(true);
          } catch (error) {
            statusText.textContent = "No se pudo guardar: " + (error?.message || "Error desconocido.");
            submit.disabled = false;
            submit.textContent = "Guardar y entrar";
          }
        });
      });
    })().finally(() => {
      googleProfileSetupPromise = null;
      googleProfileSetupUserId = null;
    });
    return googleProfileSetupPromise;
  }

  async function ensureMemberPreferences(user) {
    const { data, error } = await sb.from("member_private_preferences")
      .select("gender").eq("user_id", user.id).maybeSingle();
    if (error) throw error;
    if (data) return data.gender;
    const gender = ["male","female","unspecified"].includes(user.user_metadata?.gender)
      ? user.user_metadata.gender : "unspecified";
    const { error: insertError } = await sb.from("member_private_preferences")
      .insert({ user_id: user.id, gender });
    if (insertError && insertError.code !== "23505") throw insertError;
    return gender;
  }

  $("auth-google").onclick = async () => {
    const button = $("auth-google");
    button.disabled = true;
    status("Conectando con Google...");
    try {
      const { error } = await sb.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: oauthRedirect()
        }
      });
      if (error) { reportAuthError("Acceso con Google: " + error.message); status("No se pudo iniciar sesión con Google: " + error.message); }
    } catch (error) {
      const detail = error?.name === "AbortError"
        ? "La conexión con Google ha tardado demasiado. Comprueba tu conexión e inténtalo de nuevo."
        : (error?.message || "Error inesperado.");
      reportAuthError("Acceso con Google: " + detail);
      status("No se pudo iniciar sesión con Google: " + detail);
    } finally {
      button.disabled = false;
    }
  };

  $("masjid-login").onsubmit = async e => {
    e.preventDefault();
    const form = $("masjid-login");
    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    status("Iniciando sesión...");
    try {
      const { error } = await sb.auth.signInWithPassword({
        email: $("auth-email").value.trim(),
        password: $("auth-password").value
      });
      if (error) { reportAuthError("Inicio de sesión: " + error.message); status("No se pudo iniciar sesión: " + (error.message === "Invalid login credentials" ? "El correo o la contraseña no son correctos." : error.message)); }
    } catch (error) {
      const detail = error?.name === "AbortError"
        ? "La conexión con el servicio de acceso ha tardado demasiado. Comprueba tu conexión e inténtalo de nuevo."
        : (error?.message === "Invalid login credentials" ? "El correo o la contraseña no son correctos." : (error?.message || "Error de conexión inesperado."));
      reportAuthError("Inicio de sesión: " + detail);
      status("No se pudo iniciar sesión: " + detail);
    } finally {
      button.disabled = false;
    }
  };

  $("auth-reset").onclick = async () => {
    const email = $("auth-email").value.trim();
    if (!email) {
      status("Escribe primero tu correo electrónico.");
      return;
    }

    const { error } = await sb.auth.resetPasswordForEmail(email, {
      redirectTo: oauthRedirect()
    });

    status(error
      ? error.message
      : "Revisa tu correo para restablecer la contraseña.");
  };

  const logout = document.createElement("button");
  logout.id = "masjid-logout";
  logout.textContent = "Cerrar sesión";
  logout.hidden = true;
  logout.className = "btn danger";
  logout.style.marginTop = "12px";
  logout.style.width = "100%";
  const accountActions = document.getElementById("settingsAccountActions");
  (accountActions || document.body).appendChild(logout);

  logout.onclick = async () => {
    if (!confirm("¿Quieres cerrar sesión en este dispositivo?")) return;
    if (logout.disabled) return;

    logout.disabled = true;
    logout.textContent = "Cerrando sesión...";

    try {
      // La limpieza de Push es secundaria: nunca debe impedir cerrar la sesión.
      if (typeof window.disableAlsPushForCurrentUser === "function") {
        await Promise.race([
          Promise.resolve().then(() => window.disableAlsPushForCurrentUser()).catch(error => {
            console.warn("Limpieza Push durante el cierre:", error);
          }),
          new Promise(resolve => setTimeout(resolve, 1800))
        ]);
      }

      safeSessionRemove("als_guest_mode");
      guestMode = false;
      window.ALS_GUEST_MODE = false;

      const { error } = await sb.auth.signOut({ scope: "local" });
      if (error) throw error;

      // Verifica que el token local ya no esté disponible antes de recargar.
      const { data: remainingSession, error: sessionError } = await sb.auth.getSession();
      if (sessionError) throw sessionError;
      if (remainingSession?.session) {
        throw new Error("La sesión sigue activa en este dispositivo. Inténtalo de nuevo.");
      }

      location.replace(PUBLIC_APP_URL + "?signed_out=" + Date.now());
    } catch (error) {
      console.error("Error al cerrar sesión:", error);
      alert("No se pudo cerrar la sesión: " + (error?.message || "Error inesperado."));
      logout.disabled = false;
      logout.textContent = "Cerrar sesión";
    }
  };

  function renderAccountSettings(session) {
    const host = $("settingsAccountActions");
    if (!host) return;

    if (!host.dataset.accountSettingsReady) {
      host.dataset.accountSettingsReady = "1";

      const email = document.createElement("p");
      email.id = "als-account-email";
      email.className = "muted";
      host.insertBefore(email, logout);

      const linkGoogleButton = document.createElement("button");
      linkGoogleButton.type = "button";
      linkGoogleButton.id = "als-account-link-google";
      linkGoogleButton.className = "btn";
      linkGoogleButton.textContent = "Vincular cuenta de Google";
      host.insertBefore(linkGoogleButton, logout);

      const identityStatus = document.createElement("p");
      identityStatus.id = "als-account-google-status";
      identityStatus.className = "muted";
      identityStatus.setAttribute("aria-live", "polite");
      host.insertBefore(identityStatus, logout);

      linkGoogleButton.onclick = async () => {
        linkGoogleButton.disabled = true;
        identityStatus.textContent = "Preparando la vinculación segura con Google...";
        try {
          const { data: current, error: userError } = await sb.auth.getUser();
          if (userError || !current?.user) {
            throw new Error("Tu sesión no está activa. Inicia sesión primero con tu cuenta actual.");
          }
          const hasGoogle = (current.user.identities || []).some(
            identity => identity.provider === "google"
          );
          if (hasGoogle) {
            identityStatus.textContent = "Google ya está vinculado a esta cuenta.";
            return;
          }
          const { error } = await sb.auth.linkIdentity({
            provider: "google",
            options: {
              redirectTo: oauthRedirect()
            }
          });
          if (error) throw error;
          identityStatus.textContent = "Continúa en la ventana de Google para autorizar la vinculación.";
        } catch (error) {
          identityStatus.textContent = "No se pudo vincular Google: " + (error?.message || "Error inesperado.");
        } finally {
          linkGoogleButton.disabled = false;
        }
      };

      const changeButton = document.createElement("button");
      changeButton.type = "button";
      changeButton.id = "als-account-change-password";
      changeButton.className = "btn";
      changeButton.textContent = "Cambiar contraseña";
      host.insertBefore(changeButton, logout);

      const resetButton = document.createElement("button");
      resetButton.type = "button";
      resetButton.id = "als-account-reset-password";
      resetButton.className = "btn";
      resetButton.textContent = "Enviar enlace de recuperación";
      host.insertBefore(resetButton, logout);

      const form = document.createElement("form");
      form.id = "als-account-password-form";
      form.hidden = true;
      form.style.cssText = "display:none;gap:10px;margin:12px 0;padding:12px;border:1px solid #dfe7df;border-radius:12px";
      form.innerHTML = `
        <label>Nueva contraseña
          <input id="als-new-password" type="password" minlength="8" autocomplete="new-password" required>
        </label>
        <label>Repite la nueva contraseña
          <input id="als-confirm-password" type="password" minlength="8" autocomplete="new-password" required>
        </label>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="submit" class="btn">Guardar contraseña</button>
          <button type="button" id="als-cancel-password" class="btn">Cancelar</button>
        </div>
      `;
      host.insertBefore(form, logout);

      const formStatus = document.createElement("p");
      formStatus.id = "als-account-password-status";
      formStatus.className = "muted";
      formStatus.setAttribute("aria-live", "polite");
      host.insertBefore(formStatus, logout);

      changeButton.onclick = () => {
        form.hidden = !form.hidden;
        form.style.display = form.hidden ? "none" : "grid";
        if (!form.hidden) $("als-new-password")?.focus();
      };
      $("als-cancel-password").onclick = () => {
        form.reset();
        form.hidden = true;
        form.style.display = "none";
        formStatus.textContent = "";
      };

      resetButton.onclick = async () => {
        const { data, error: userError } = await sb.auth.getUser();
        if (userError || !data?.user?.email) {
          formStatus.textContent = "No se pudo identificar tu correo.";
          return;
        }
        const { error } = await sb.auth.resetPasswordForEmail(data.user.email, {
          redirectTo: oauthRedirect()
        });
        formStatus.textContent = error
          ? "No se pudo enviar el enlace: " + error.message
          : "Te hemos enviado un enlace para cambiar la contraseña.";
      };

      form.onsubmit = async event => {
        event.preventDefault();
        const password = $("als-new-password").value;
        const confirmation = $("als-confirm-password").value;
        if (password.length < 8) {
          formStatus.textContent = "La contraseña debe tener al menos 8 caracteres.";
          return;
        }
        if (password !== confirmation) {
          formStatus.textContent = "Las contraseñas no coinciden.";
          return;
        }

        const submit = form.querySelector('button[type="submit"]');
        submit.disabled = true;
        formStatus.textContent = "Actualizando contraseña...";
        try {
          const { error } = await sb.auth.updateUser({ password });
          if (error) throw error;
          form.reset();
          form.hidden = true;
          form.style.display = "none";
          formStatus.textContent = "Contraseña actualizada correctamente.";
        } catch (error) {
          formStatus.textContent = "No se pudo actualizar la contraseña: " + error.message;
        } finally {
          submit.disabled = false;
        }
      };
    }

    const emailLabel = $("als-account-email");
    emailLabel.replaceChildren();
    if (session?.user?.email) {
      const label = document.createElement("span");
      label.textContent = "Sesión iniciada como:";
      const value = document.createElement("strong");
      value.textContent = session.user.email;
      emailLabel.append(label, document.createTextNode(" "), value);
    }
    $("als-account-change-password").hidden = !session;
    $("als-account-reset-password").hidden = !session;
    $("als-account-link-google").hidden = !session;
    $("als-account-google-status").textContent = "";
    if (session?.user) {
      const linked = (session.user.identities || []).some(
        identity => identity.provider === "google"
      );
      $("als-account-link-google").textContent = linked
        ? "Cuenta de Google vinculada"
        : "Vincular cuenta de Google";
      $("als-account-link-google").disabled = linked;
      $("als-account-google-status").textContent = linked
        ? "Google ya está vinculado a tu perfil."
        : "Vincula Google a este perfil sin crear otra cuenta.";
    } else {
      $("als-account-link-google").disabled = false;
    }
    if (!session) {
      $("als-account-password-form").hidden = true;
      $("als-account-password-form").style.display = "none";
      $("als-account-password-status").textContent = "";
    }
  }

  function avatar(url, name) {
    const box = document.createElement("div");
    box.className = "member-avatar";

    if (url) {
      const img = document.createElement("img");
      img.src = url;
      img.alt = "Foto de " + name;
      img.onerror = () => {
        box.innerHTML = personIcon;
      };
      box.appendChild(img);
    } else {
      box.innerHTML = personIcon;
    }

    return box;
  }

  const personIcon = `
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="21" r="13"></circle>
      <path d="M7 60c0-15 10-24 25-24s25 9 25 24z"></path>
    </svg>
  `;

  function roleName(role, isSuperadmin) {
    if (isSuperadmin) return "Administrador principal";
    const roles = {
      admin: "Administrador",
      member: "Miembro",
      reciter: "Recitador",
      recitador: "Recitador",
      imam: "Imam",
      teacher: "Profesor",
      volunteer: "Voluntario"
    };
    return roles[role] || "Miembro";
  }

  function memberRoleLabels(profile, superadmin = false) {
    const labels = [];
    const map = {
      admin:"Administrador", superadmin:"Administrador principal", member:"Miembro",
      imam:"Imam", teacher:"Profesor", recitador:"Recitador", reciter:"Recitador",
      volunteer:"Voluntario"
    };
    if (superadmin || profile.role === "superadmin") labels.push("Administrador principal");
    else if (profile.role === "admin") labels.push("Administrador");
    for (const raw of (Array.isArray(profile.communityRoles) ? profile.communityRoles : [])) {
      const key = raw === "reciter" ? "recitador" : String(raw || "").toLowerCase();
      const label = map[key] || key.replace(/[-_]+/g, " ").replace(/\b\p{L}/gu, c => c.toUpperCase());
      if (label && !labels.includes(label) && key !== "member") labels.push(label);
    }
    if (!labels.length) labels.push("Miembro");
    return labels;
  }

  let badgeDetailModal = null;
  function showBadgeDetail(badge) {
    if (!badgeDetailModal) {
      const style = document.createElement("style");
      style.textContent = `
        .als-badge-detail-backdrop{position:fixed;inset:0;z-index:1000003;display:none;align-items:center;justify-content:center;padding:18px;background:#04150fcf;backdrop-filter:blur(8px)}
        .als-badge-detail-backdrop.open{display:flex}
        .als-badge-detail-card{width:min(430px,100%);max-height:88dvh;overflow:auto;background:#fffdf6;color:#17231b;border:1px solid #e8dfbd;border-radius:22px;padding:20px;text-align:center;box-shadow:0 24px 80px #0007}
        .als-badge-detail-card img{display:block;width:min( min(68vw,260px),100%);height:260px;max-width:100%;object-fit:contain;margin:8px auto 16px}
        .als-badge-detail-card h3{margin:0 0 9px;color:#174c32;font-size:21px}
        .als-badge-detail-card p{margin:0;white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.6;color:#405047}
        .als-badge-detail-close{display:block;margin:16px auto 0;border:0;border-radius:12px;padding:10px 18px;background:#e7efe8;color:#164b30;font-weight:800}
      `;
      document.head.append(style);
      badgeDetailModal=document.createElement("div");
      badgeDetailModal.className="als-badge-detail-backdrop";
      badgeDetailModal.setAttribute("role","dialog");
      badgeDetailModal.setAttribute("aria-modal","true");
      badgeDetailModal.addEventListener("click",event=>{if(event.target===badgeDetailModal)badgeDetailModal.classList.remove("open")});
      document.body.append(badgeDetailModal);
    }
    const card=document.createElement("div");card.className="als-badge-detail-card";
    if(badge.image_url){const image=document.createElement("img");image.src=badge.image_url;image.alt=badge.name||"Insignia";image.loading="eager";card.append(image)}
    const title=document.createElement("h3");title.textContent=badge.name||"Insignia";
    const description=document.createElement("p");description.textContent=badge.description||"Esta insignia no tiene descripción.";
    const close=document.createElement("button");close.type="button";close.className="als-badge-detail-close";close.textContent="Cerrar";close.onclick=()=>badgeDetailModal.classList.remove("open");
    card.append(title,description,close);badgeDetailModal.replaceChildren(card);badgeDetailModal.classList.add("open");
  }

  function showMemberDetail(profile) {
    let modal = document.getElementById("alsMemberDetailModal");
    if (!modal) {
      const style = document.createElement("style");
      style.textContent = `
        .als-member-detail-backdrop{position:fixed;inset:0;z-index:1000001;display:none;align-items:center;justify-content:center;padding:14px;background:#06180fbd;backdrop-filter:blur(7px)}
        .als-member-detail-backdrop.open{display:flex}
        .als-member-detail{width:min(560px,100%);max-height:min(90dvh,820px);overflow:auto;border-radius:22px;background:#fbfdfb;color:#17231b;padding:20px;box-shadow:0 24px 80px #0005}
        .als-member-detail-head{display:flex;align-items:center;justify-content:space-between;gap:12px}
        .als-member-detail-head h3{margin:0;color:#0a4d2c}
        .als-member-detail-close{border:0;border-radius:12px;padding:9px 13px;background:#e7efe8;color:#164b30;font-weight:800}
        .als-member-detail-identity{display:flex;align-items:center;gap:16px;margin:18px 0}
        .als-member-detail-avatar{width:94px;height:94px;flex:none;border-radius:50%;object-fit:cover;border:3px solid #d8c17b;background:#e8efe9}
        .als-member-detail-name{font-size:21px;font-weight:850;overflow-wrap:anywhere}
        .als-member-detail-roles,.als-member-detail-badges{display:flex;flex-wrap:wrap;gap:8px;margin-top:9px}
        .als-member-detail-chip{padding:6px 10px;border-radius:99px;background:#e7efe8;color:#14532d;font-size:12px;font-weight:750}
        .als-member-detail-badge{display:flex;align-items:center;gap:8px;padding:7px 10px;border:1px solid #e8dfbd;border-radius:13px;background:#fffaf0;max-width:100%;cursor:pointer;text-align:left;color:inherit;font:inherit}.als-member-detail-badge:focus-visible{outline:3px solid #b9953d;outline-offset:2px}
        .als-member-detail-badge img{width:42px;height:42px;object-fit:contain}
        .als-member-detail-section{border-top:1px solid #e3eae4;padding-top:13px;margin-top:14px}
        .als-member-detail-section h4{margin:0 0 7px;color:#174c32}
        .als-member-detail-section p{margin:0;white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.55}
        @media(max-width:420px){.als-member-detail{padding:15px}.als-member-detail-avatar{width:76px;height:76px}}
      `;
      document.head.append(style);
      modal=document.createElement("div");modal.id="alsMemberDetailModal";modal.className="als-member-detail-backdrop";modal.setAttribute("role","dialog");modal.setAttribute("aria-modal","true");
      modal.addEventListener("click",event=>{if(event.target===modal)modal.classList.remove("open")});
      document.addEventListener("keydown",event=>{if(event.key==="Escape")modal.classList.remove("open")});
      document.body.append(modal);
    }
    const panel=document.createElement("div");panel.className="als-member-detail";
    const head=document.createElement("div");head.className="als-member-detail-head";
    const heading=document.createElement("h3");heading.textContent="Perfil del miembro";
    const close=document.createElement("button");close.type="button";close.className="als-member-detail-close";close.textContent="× Cerrar";close.onclick=()=>modal.classList.remove("open");
    head.append(heading,close);panel.append(head);
    const identity=document.createElement("div");identity.className="als-member-detail-identity";
    if(profile.avatar_url){const avatar=document.createElement("img");avatar.className="als-member-detail-avatar";avatar.src=profile.avatar_url;avatar.alt="Fotografía de "+(profile.display_name||"miembro");identity.append(avatar)}
    else{const avatar=document.createElement("div");avatar.className="als-member-detail-avatar";avatar.style.cssText="display:grid;place-items:center;font-size:38px";avatar.textContent="👤";identity.append(avatar)}
    const identityText=document.createElement("div");const name=document.createElement("div");name.className="als-member-detail-name";name.textContent=[profile.first_name,profile.last_name].filter(Boolean).join(" ")||profile.display_name||"Miembro";identityText.append(name);
    if(profile.display_name_ar){const ar=document.createElement("div");ar.className="arabic-text";ar.dir="rtl";ar.textContent=profile.display_name_ar;identityText.append(ar)}
    const roleWrap=document.createElement("div");roleWrap.className="als-member-detail-roles";
    const labels=memberRoleLabels(profile);
    labels.forEach(label=>{const chip=document.createElement("span");chip.className="als-member-detail-chip";chip.textContent=label;roleWrap.append(chip)});
    identityText.append(roleWrap);identity.append(identityText);panel.append(identity);
    const section=(title,value)=>{const box=document.createElement("section");box.className="als-member-detail-section";const h=document.createElement("h4");h.textContent=title;const p=document.createElement("p");p.textContent=value||"Todavía no se ha añadido información.";box.append(h,p);panel.append(box)};
    section("Sobre mí",profile.bio);
    const badges=document.createElement("section");badges.className="als-member-detail-section";const bh=document.createElement("h4");bh.textContent="🏅 Insignias conseguidas";badges.append(bh);
    const badgeWrap=document.createElement("div");badgeWrap.className="als-member-detail-badges";
    (profile.badges||[]).forEach(b=>{const item=document.createElement("button");item.type="button";item.className="als-member-detail-badge";item.setAttribute("aria-label","Ver insignia "+(b.name||""));if(b.image_url){const img=document.createElement("img");img.src=b.image_url;img.alt=b.name||"Insignia";item.append(img)}const text=document.createElement("span");text.textContent=b.name||"Insignia";item.append(text);item.addEventListener("click",()=>showBadgeDetail(b));badgeWrap.append(item)});
    if(!(profile.badges||[]).length){const empty=document.createElement("p");empty.textContent="Todavía no tiene insignias asignadas.";badgeWrap.append(empty)}
    badges.append(badgeWrap);panel.append(badges);
    if(profile.created_at)section("Miembro desde",new Date(profile.created_at).toLocaleDateString("es-ES"));
    modal.replaceChildren(panel);modal.classList.add("open");
  }

  function makeMemberCard(profile, own = false, superadmin = false) {
    const baseName = [
      profile.first_name,
      profile.last_name
    ].filter(Boolean).join(" ") ||
      profile.display_name ||
      "Miembro";
    const memberRoles = new Set([
      ...(Array.isArray(profile.communityRoles) ? profile.communityRoles : []),
      profile.role
    ]);
    const hasImamTitle = memberRoles.has("imam");
    const hasTeacherTitle = memberRoles.has("teacher");
    const name = (hasImamTitle || hasTeacherTitle ? "Sr. " : "") + baseName;

    const card = document.createElement("div");
    card.className = own ? "member-list-card member-profile" : "member-list-card";
    card.dataset.memberId = profile.id;
    if (!own) {
      card.tabIndex = 0;
      card.setAttribute("aria-label", "Ver resumen de " + name);
    }

    card.appendChild(avatar(profile.avatar_url, name));

    const info = document.createElement("div");
    info.className = "member-info";

    const strong = document.createElement("strong");
    strong.textContent = name;

    const roleWrap = document.createElement("div");
    roleWrap.className = "member-role-list";
    roleWrap.style.cssText = "display:flex;flex-wrap:wrap;gap:5px;margin-top:5px";
    memberRoleLabels(profile, superadmin).forEach(label => {
      const chip = document.createElement("span");
      chip.className = "member-role";
      chip.textContent = label;
      roleWrap.append(chip);
    });

    info.append(strong, roleWrap);

    if (profile.display_name_ar || hasImamTitle || hasTeacherTitle) {
      const arabic = document.createElement("small");
      arabic.className = "arabic-text";
      const arabicTitle = hasImamTitle ? "الإمام " : hasTeacherTitle ? "الأستاذ " : "";
      arabic.textContent = arabicTitle + (profile.display_name_ar || "");
      info.appendChild(arabic);
    }

    if (own) {
      const editToggle = document.createElement("button");
      editToggle.type = "button";
      editToggle.className = "member-edit-toggle";
      editToggle.textContent = "✏️ Editar mi perfil";
      const editForm = document.createElement("form");
      editForm.className = "member-edit-form";
      editForm.hidden = true;
      const addField = (labelText, value, type = "input", placeholder = "") => {
        const label = document.createElement("label");
        label.textContent = labelText;
        const field = document.createElement(type === "textarea" ? "textarea" : "input");
        if (type !== "textarea") field.type = "text";
        field.value = value || "";
        field.placeholder = placeholder;
        field.maxLength = type === "textarea" ? 500 : 80;
        editForm.append(label, field);
        return field;
      };
      const firstNameField = addField("Nombre", profile.first_name || "");
      const lastNameField = addField("Apellidos", profile.last_name || "");
      const arabicField = addField("Nombre en árabe (opcional)", profile.display_name_ar || "");
      const bioField = addField("Sobre mí (opcional)", profile.bio || "", "textarea", "Cuéntale algo a la comunidad sobre ti…");
      const editActions = document.createElement("div");
      editActions.className = "member-edit-actions";
      const saveEdit = document.createElement("button");
      saveEdit.type = "submit";
      saveEdit.textContent = "Guardar cambios";
      const cancelEdit = document.createElement("button");
      cancelEdit.type = "button";
      cancelEdit.className = "secondary";
      cancelEdit.textContent = "Cancelar";
      const editStatus = document.createElement("small");
      editStatus.className = "member-edit-status";
      editStatus.setAttribute("role", "status");
      editActions.append(saveEdit, cancelEdit);
      editForm.append(editActions, editStatus);
      editToggle.onclick = () => { editForm.hidden = !editForm.hidden; editToggle.textContent = editForm.hidden ? "✏️ Editar mi perfil" : "Cerrar edición"; };
      cancelEdit.onclick = () => { editForm.hidden = true; editToggle.textContent = "✏️ Editar mi perfil"; };
      editForm.onsubmit = async event => {
        event.preventDefault();
        const firstName = firstNameField.value.trim();
        const lastName = lastNameField.value.trim();
        if (!firstName) { editStatus.textContent = "Escribe al menos tu nombre."; firstNameField.focus(); return; }
        saveEdit.disabled = true;
        editStatus.textContent = "Guardando tu perfil…";
        try {
          const displayName = [firstName, lastName].filter(Boolean).join(" ");
          const { error: saveError } = await sb.from("profiles").update({
            first_name: firstName,
            last_name: lastName,
            display_name: displayName,
            display_name_ar: arabicField.value.trim() || null,
            bio: bioField.value.trim() || null,
            updated_at: new Date().toISOString()
          }).eq("id", profile.id);
          if (saveError) throw saveError;
          editStatus.textContent = "Perfil actualizado correctamente.";
          await loadCommunity();
      void showPendingBadgeCelebrations(session.user);
        } catch (error) {
          editStatus.textContent = "No se pudo guardar: " + (error?.message || "Error desconocido.");
        } finally { saveEdit.disabled = false; }
      };
      info.append(editToggle, editForm);
      if (profile.gender === "unspecified") {
      const genderLabel=document.createElement("label");
      genderLabel.textContent="Sexo (dato privado; solo organiza el directorio)";
      genderLabel.style.cssText="display:block;margin-top:12px;font-size:12px;color:#64756a";
      const genderSelect=document.createElement("select");
      genderSelect.className="member-upload";
      genderSelect.style.cssText="display:block;background:#f4f7f4;color:#183d2b;width:100%;max-width:230px";
      [["unspecified","Prefiero no indicarlo"],["male","Hombre"],["female","Mujer"]].forEach(([value,label])=>{
        const option=document.createElement("option");option.value=value;option.textContent=label;genderSelect.append(option);
      });
      genderSelect.value=["male","female","unspecified"].includes(profile.gender)?profile.gender:"unspecified";
      const genderStatus=document.createElement("small");genderStatus.className="member-status";genderStatus.setAttribute("role","status");
      const saveGender=document.createElement("button");saveGender.type="button";saveGender.className="member-upload";saveGender.textContent="Guardar";
      saveGender.onclick=async()=>{
        saveGender.disabled=true;genderStatus.textContent="Guardando...";
        try{
          const {error}=await sb.from("member_private_preferences").upsert({user_id:profile.id,gender:genderSelect.value,updated_at:new Date().toISOString()},{onConflict:"user_id"});
          if(error)throw error;
          genderStatus.textContent="Preferencia guardada.";await loadCommunity();
        }catch(error){genderStatus.textContent="No se pudo guardar: "+error.message}
        finally{saveGender.disabled=false}
      };
      info.append(genderLabel,genderSelect,saveGender,genderStatus);
      }
      if (profile.gender === "male" || profile.gender === "female") {
        const genderSymbol = document.createElement("span");
        genderSymbol.textContent = profile.gender === "male" ? " ♂" : " ♀";
        genderSymbol.style.cssText = "color:" + (profile.gender === "male" ? "#2876c7" : "#d45b91") + ";font-weight:800";
        strong.append(genderSymbol);
      }
      if(profile.gender==="female"){
        const note=document.createElement("small");note.className="member-status";note.textContent="La fotografía de perfil está desactivada para este perfil.";info.append(note);
      }else{
        const upload=document.createElement("button");upload.className="member-upload";upload.textContent=profile.avatar_url?"Cambiar fotografía":"＋ Subir mi fotografía";
        const input=document.createElement("input");input.type="file";input.accept="image/jpeg,image/png,image/webp";input.hidden=true;
        upload.onclick=()=>input.click();
        input.onchange=async()=>{
          const file=input.files[0];if(!file)return;
          if(!["image/jpeg","image/png","image/webp"].includes(file.type)){alert("Elige una imagen JPG, PNG o WebP.");return}
          if(file.size>10*1024*1024){alert("La fotografía no puede superar los 10 MB.");return}
          upload.disabled=true;upload.textContent="Subiendo fotografía...";
          try{
            const ext=file.type==="image/png"?"png":file.type==="image/webp"?"webp":"jpg";
            const path=`${profile.id}/avatar.${ext}`;
            const {error:uploadError}=await sb.storage.from("avatars").upload(path,file,{upsert:true,contentType:file.type,cacheControl:"3600"});
            if(uploadError)throw uploadError;
            const {data}=sb.storage.from("avatars").getPublicUrl(path);
            const {error:profileError}=await sb.from("profiles").update({avatar_url:data.publicUrl}).eq("id",profile.id);
            if(profileError)throw profileError;
            alert("¡Fotografía actualizada!");await loadCommunity();
          }catch(error){console.error(error);alert("No se pudo subir la fotografía: "+error.message);upload.disabled=false;upload.textContent="＋ Subir mi fotografía"}
        };
        info.append(upload,input);
      }
      if (profile.avatar_url) {
        const removePhoto = document.createElement("button");
        removePhoto.type = "button";
        removePhoto.className = "member-upload";
        removePhoto.style.cssText = "display:block;background:#f8e9e7;color:#9b302b;margin-top:6px";
        removePhoto.textContent = "Quitar fotografía";
        removePhoto.setAttribute("aria-label", "Quitar mi fotografía de perfil");
        removePhoto.onclick = async () => {
          if (!confirm("¿Quieres quitar tu fotografía y dejar tu perfil sin imagen?")) return;
          removePhoto.disabled = true;
          removePhoto.textContent = "Quitando fotografía…";
          try {
            const previousUrl = profile.avatar_url;
            const { error: clearError } = await sb.from("profiles")
              .update({ avatar_url: null, updated_at: new Date().toISOString() })
              .eq("id", profile.id);
            if (clearError) throw clearError;
            // La eliminación del archivo es secundaria: aunque el objeto antiguo
            // no pueda borrarse por permisos, el perfil queda sin imagen.
            try {
              const parsed = new URL(previousUrl);
              const marker = "/storage/v1/object/public/avatars/";
              const markerIndex = parsed.pathname.indexOf(marker);
              if (markerIndex >= 0) {
                const objectPath = decodeURIComponent(parsed.pathname.slice(markerIndex + marker.length));
                if (objectPath.startsWith(profile.id + "/")) {
                  const { error: storageError } = await sb.storage.from("avatars").remove([objectPath]);
                  if (storageError) console.warn("La foto se quitó del perfil, pero no se pudo borrar el archivo antiguo:", storageError.message);
                }
              }
            } catch (cleanupError) {
              console.warn("Limpieza de la fotografía anterior:", cleanupError?.message || cleanupError);
            }
            profile.avatar_url = null;
            editStatus.textContent = "Fotografía eliminada. Tu perfil queda sin imagen.";
            await loadCommunity();
          } catch (error) {
            console.error(error);
            editStatus.textContent = "No se pudo quitar la fotografía: " + (error?.message || "Error desconocido.");
            removePhoto.disabled = false;
            removePhoto.textContent = "Quitar fotografía";
          }
        };
        info.append(removePhoto);
      }
    }
    card.classList.add("als-member-card-interactive");
    card.tabIndex = 0;
    card.setAttribute("role","button");
    card.setAttribute("aria-label", own ? "Previsualizar mi perfil" : "Abrir perfil de "+name);
    card.addEventListener("click",event=>{if(event.target.closest("button,a,input,select,textarea,form"))return;showMemberDetail(profile)});
    card.addEventListener("keydown",event=>{if(event.target===card&&(event.key==="Enter"||event.key===" ")){event.preventDefault();showMemberDetail(profile)}});

    card.appendChild(info);
    return card;
  }

  async function renderCommunity() {
    const section = document.getElementById("community");
    if (!section) return;

    const back = section.querySelector(".back");
    section.innerHTML = "";
    if (back) section.appendChild(back);

    const title = document.createElement("h3");
    title.textContent = "👥 Comunidad y miembros";
    section.appendChild(title);

    const { data: userData } = await sb.auth.getUser();
    const user = userData.user;
    if (!user) return;

    const { data: profile, error } = await sb
      .from("profiles")
      .select("id,first_name,last_name,display_name,display_name_ar,bio,role,avatar_url,member_sort_group")
      .eq("id", user.id)
      .single();

    if (error || !profile) {
      const msg = document.createElement("p");
      msg.className = "member-status";
      msg.textContent = "No se pudo cargar tu perfil.";
      section.appendChild(msg);
      console.error(error);
      return;
    }

    const { data: ownRoleRows, error: ownRoleError } = await sb
      .from("community_member_roles").select("role_slug").eq("user_id", user.id);
    if (ownRoleError) console.warn("No se pudieron cargar tus roles comunitarios:", ownRoleError.message);
    profile.communityRoles = (ownRoleRows || []).map(row => row.role_slug);
    profile.gender = await ensureMemberPreferences(user);
    const ownBadgesResult = await sb.from("member_badges").select("community_badges(name,description,image_url)").eq("member_id",user.id);
    profile.badges = ownBadgesResult.error ? [] : (ownBadgesResult.data||[]).map(row=>row.community_badges).filter(Boolean);
    const isSuperadmin = user.app_metadata?.role === "superadmin";
    const myTitle = document.createElement("h4");
    myTitle.className = "member-list-title";
    myTitle.textContent = "Mi tarjeta de miembro";
    section.appendChild(myTitle);
    section.appendChild(makeMemberCard(profile, true, isSuperadmin));

    const listTitle = document.createElement("h4");
    listTitle.className = "member-list-title";
    listTitle.textContent = "Miembros de la comunidad";
    section.appendChild(listTitle);

    const search = document.createElement("input");
    search.id = "alsMemberDirectorySearch";
    search.type = "search";
    search.autocomplete = "off";
    search.className = "field member-directory-search";
    search.placeholder = "Buscar miembros por nombre o rol…";
    search.setAttribute("aria-label", search.placeholder);
    section.appendChild(search);

    const list = document.createElement("div");
    list.className = "member-directory";
    list.setAttribute("aria-live", "polite");
    section.appendChild(list);

    const { data: members, error: membersError } = await sb
      .from("profiles")
      .select("id,first_name,last_name,display_name,display_name_ar,bio,role,avatar_url,member_sort_group")
      .order("member_sort_group", { ascending: true })
      .order("first_name", { ascending: true });

    if (membersError) {
      const msg = document.createElement("p");
      msg.className = "member-status";
      msg.textContent = "No se pudo cargar el directorio de miembros.";
      list.appendChild(msg);
      console.error(membersError);
      return;
    }

    const memberIds = (members || []).map(member => member.id);
    if (memberIds.length) {
      const { data: roleRows, error: roleRowsError } = await sb
        .from("community_member_roles").select("user_id,role_slug").in("user_id", memberIds);
      if (roleRowsError) console.warn("No se pudieron cargar los roles de los miembros:", roleRowsError.message);
      const rolesByMember = new Map();
      (roleRows || []).forEach(row => {
        if (!rolesByMember.has(row.user_id)) rolesByMember.set(row.user_id, []);
        rolesByMember.get(row.user_id).push(row.role_slug);
      });
      (members || []).forEach(member => { member.communityRoles = rolesByMember.get(member.id) || []; });
    }

    const badgeResult = await sb.from("member_badges").select("member_id,community_badges(name,description,image_url)").in("member_id",memberIds);
    const badgesByMember = new Map();
    if (!badgeResult.error) (badgeResult.data||[]).forEach(row=>{if(!row.community_badges)return;if(!badgesByMember.has(row.member_id))badgesByMember.set(row.member_id,[]);badgesByMember.get(row.member_id).push(row.community_badges)});
    (members||[]).forEach(member=>{member.badges=badgesByMember.get(member.id)||[]});
    // La tarjeta propia ya aparece arriba: no repetirla en el directorio.
    const otherMembers = (members || []).filter(member => member.id !== user.id);
    const drawMembers = () => {
      const query = search.value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
      list.replaceChildren();
      const filtered = otherMembers.filter(member => {
        const name = [member.first_name, member.last_name, member.display_name, member.display_name_ar].filter(Boolean).join(" ");
        const roles = (member.communityRoles || []).join(" ");
        return !query || (name + " " + roles + " " + roleName(member.role, false))
          .normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().includes(query);
      });
      if (!filtered.length) {
        const empty = document.createElement("p");
        empty.className = "member-status";
        empty.textContent = "No se encontraron otros miembros.";
        list.appendChild(empty);
        return;
      }
      filtered.forEach(member => list.appendChild(makeMemberCard(member, false, false)));
    };
    search.addEventListener("input", drawMembers);
    drawMembers();
    if (window.showCommunityBadges) await window.showCommunityBadges();
  }

  // Evita que varias actualizaciones de sesión dibujen la comunidad a la vez.
  let communityLoadPromise = null;

  async function loadCommunity() {
    if (communityLoadPromise) return communityLoadPromise;

    communityLoadPromise = renderCommunity();

    try {
      await communityLoadPromise;
    } finally {
      communityLoadPromise = null;
    }
  }

  // La administración asigna insignias sin recargar la sesión. El directorio
  // principal vive en este módulo, por lo que debe volver a consultar todas
  // las asignaciones cuando se emite el evento (community-members.js puede
  // estar desactivado porque este directorio ya está activo).
  document.addEventListener("als:member-badges-changed", () => {
    void loadCommunity().catch(error => console.error("No se pudieron actualizar las insignias:", error));
  });
  document.addEventListener("als:member-roles-changed", () => {
    void loadCommunity().catch(error => console.error("No se pudieron actualizar los roles:", error));
  });


  let flushingClientErrors = false;
  async function flushClientErrorReports(user) {
    if (!user?.id || flushingClientErrors) return;
    flushingClientErrors = true;
    try {
      const queueKey = "als_client_error_queue_v1";
      let queue = [];
      try { queue = JSON.parse(window.localStorage.getItem(queueKey) || "[]"); } catch (_) { return; }
      if (!Array.isArray(queue) || !queue.length) return;
      const batch = queue.slice(-20).map(item => ({
        user_id: user.id,
        event_type: ["javascript_error","unhandled_rejection","auth_error"].includes(item.type) ? item.type : "javascript_error",
        message: String(item.message || "Error").slice(0,1800),
        source_file: String(item.source || "").slice(0,500),
        line_number: Number(item.line) || null,
        column_number: Number(item.column) || null,
        stack: String(item.stack || "").slice(0,5000),
        user_agent: String(navigator.userAgent || "").slice(0,500)
      }));
      const { error } = await sb.from("client_error_reports").insert(batch);
      if (!error) {
        const sent = new Set(queue.slice(-20).map(item => item.id));
        try { window.localStorage.setItem(queueKey, JSON.stringify(queue.filter(item => !sent.has(item.id)).slice(-30))); } catch (_) {}
      } else {
        console.warn("No se pudieron sincronizar los informes técnicos del navegador:", error.message);
      }
    } catch (error) {
      console.warn("Diagnóstico del navegador:", error?.message || error);
    } finally {
      flushingClientErrors = false;
    }
  }
  const accessLogSessionKey = "als_access_log_session_v1";
  async function recordMemberAccess(session, eventType = "app_open") {
    if (!session?.user?.id) return;
    try {
      const key = session.user.id + ":" + new Date().toISOString().slice(0, 10);
      if (eventType === "app_open" && safeSessionGet(accessLogSessionKey) === key) return;
      const { error } = await sb.from("member_access_logs").insert({
        user_id: session.user.id,
        event_type: eventType,
        page_path: (location.pathname || "/").slice(0, 300),
        session_key: safeSessionGet("als_access_session") || null
      });
      if (!error && eventType === "app_open") safeSessionSet(accessLogSessionKey, key);
      if (error) console.warn("No se pudo registrar el acceso de la aplicación:", error.message);
    } catch (error) {
      console.warn("Registro de acceso:", error?.message || error);
    }
  }
  let badgeCelebrationRunning = false;
  async function showPendingBadgeCelebrations(user) {
    if(!user?.id || !window.mezquitaSupabase || badgeCelebrationRunning) return;
    badgeCelebrationRunning = true;
    const sb=window.mezquitaSupabase;
    const {data:items,error}=await sb.from("member_badge_celebrations")
      .select("id,message,community_badges(name,image_url,description)")
      .eq("member_id",user.id).is("seen_at",null).order("created_at",{ascending:true}).limit(10);
    if(error){console.warn("Reconocimientos de insignias:",error.message);badgeCelebrationRunning=false;return}
    if(!items?.length){badgeCelebrationRunning=false;return}
    const style=document.createElement("style");
    style.textContent=`
      .als-badge-celebration{position:fixed;inset:0;z-index:1000002;display:flex;align-items:center;justify-content:center;padding:18px;background:radial-gradient(circle at 50% 35%,#1d7044eF,#071b11f5 72%);color:#fff;overflow:auto}
      .als-badge-celebration-card{width:min(460px,100%);text-align:center;padding:26px 20px;border:1px solid #d8c17b88;border-radius:26px;background:linear-gradient(160deg,#174b31,#092719);box-shadow:0 22px 80px #0008;animation:alsBadgeEnter .65s cubic-bezier(.2,.8,.2,1) both}
      .als-badge-celebration img{width:min(190px,52vw);height:min(190px,52vw);object-fit:contain;filter:drop-shadow(0 0 22px #f4d77c99);animation:alsBadgeGlow 2.4s ease-in-out infinite}
      .als-badge-celebration h2{margin:14px 0 8px;color:#ffe8a6;font-size:25px}
      .als-badge-celebration p{line-height:1.65;white-space:pre-wrap}
      .als-badge-celebration button{margin-top:14px;border:0;border-radius:14px;padding:13px 22px;background:#f1d98c;color:#183b28;font-weight:850;font-size:15px}
      @keyframes alsBadgeEnter{from{opacity:0;transform:translateY(22px) scale(.94)}to{opacity:1;transform:none}}
      @keyframes alsBadgeGlow{0%,100%{transform:scale(1);filter:drop-shadow(0 0 12px #f4d77c77)}50%{transform:scale(1.045);filter:drop-shadow(0 0 26px #f4d77cdd)}}
      .als-badge-sparkle{position:absolute;color:#ffe8a6;font-size:20px;animation:alsBadgeFloat 3s ease-in-out infinite}
      @keyframes alsBadgeFloat{0%,100%{transform:translateY(8px) rotate(0);opacity:.25}50%{transform:translateY(-18px) rotate(25deg);opacity:1}}
    `;
    document.head.append(style);
    for(const item of items){
      const badge=item.community_badges||{};
      const overlay=document.createElement("div");overlay.className="als-badge-celebration";
      ["✦","✧","✦","✧","✦","✧"].forEach((symbol,i)=>{const star=document.createElement("span");star.className="als-badge-sparkle";star.textContent=symbol;star.style.left=(8+i*16)+"%";star.style.top=(12+(i%3)*23)+"%";star.style.animationDelay=(i*.22)+"s";overlay.append(star)});
      const card=document.createElement("div");card.className="als-badge-celebration-card";
      if(badge.image_url){const img=document.createElement("img");img.src=badge.image_url;img.alt=badge.name||"Insignia conseguida";card.append(img)}
      const title=document.createElement("h2");title.textContent="¡Enhorabuena! Has conseguido una insignia";
      const name=document.createElement("h3");name.textContent=badge.name||"Nueva insignia";name.style.color="#fff";
      const message=document.createElement("p");message.textContent=item.message||("Tu esfuerzo y constancia han sido reconocidos con la insignia "+(badge.name||"nueva insignia")+". Sigue así. ¡Que Allah te mantenga firme!");
      const button=document.createElement("button");button.type="button";button.textContent="Continuar";
      card.append(title,name,message,button);overlay.append(card);document.body.append(overlay);
      await new Promise(resolve=>{button.addEventListener("click",async()=>{button.disabled=true;const {error:updateError}=await sb.from("member_badge_celebrations").update({seen_at:new Date().toISOString()}).eq("id",item.id).eq("member_id",user.id);if(updateError){button.disabled=false;message.textContent+="\nNo se pudo guardar la confirmación. Inténtalo otra vez.";return}overlay.remove();resolve()})});
    }
    style.remove();
    badgeCelebrationRunning = false;
  }

  async function refreshSession(session) {
    if (session) {
      guestMode = false;
      safeSessionRemove("als_guest_mode");
    }
    window.ALS_GUEST_MODE = !session && guestMode;
    gate.style.display = session || guestMode ? "none" : "flex";
    guestBanner.hidden = !guestMode || !!session;
    document.body.classList.toggle("als-guest-mode", guestMode && !session);
    document.documentElement.classList.remove("als-auth-pending");
    applyGuestReadOnly();
    logout.hidden = !session;
    renderAccountSettings(session);
    if (session) {
      void flushClientErrorReports(session.user).catch(error => console.warn("Diagnóstico del navegador:", error));
      void recordMemberAccess(session, "app_open");
    }

    if (guestMode && !session) {
      const community = document.getElementById("community");
      if (community) {
        const back = community.querySelector(".back");
        community.innerHTML = "";
        if (back) community.append(back);
        const card = document.createElement("div");
        card.className = "card";
        card.innerHTML = "<h3>Comunidad y miembros</h3><p>El directorio, el foro, los avisos y los eventos están reservados a miembros registrados.</p><p class='muted'>Inicia sesión para acceder a las funciones de la comunidad.</p>";
        community.append(card);
      }
      return;
    }

    if (session) {
      try {
        const profileReady = await completeGoogleProfileIfNeeded(session.user);
        if (!profileReady) return;
      } catch (error) {
        console.error("Creación del perfil:", error);
        status("No se pudo comprobar tu perfil. Recarga la página para volver a intentarlo.");
        return;
      }
      try { await ensureMemberPreferences(session.user); }
      catch (error) { console.error("Preferencias de miembro:", error); }
      await loadCommunity();
    }
  }

  sb.auth.onAuthStateChange((event, session) => {
    setTimeout(() => {
      if (event === "SIGNED_IN") void recordMemberAccess(session, "login");
      refreshSession(session);
    }, 0);
  });

  // No bloquear toda la aplicación si la lectura inicial de sesión se queda pendiente.
  // Si Supabase responde más tarde, la sesión real sustituirá este acceso provisional.
  let initialSessionResolved = false;
  const initialSessionFallback = setTimeout(() => {
    if (!initialSessionResolved) {
      status("La comprobación de sesión está tardando. Puedes continuar iniciando sesión.");
      refreshSession(null);
    }
  }, 8000);

  sb.auth.getSession().then(({ data, error }) => {
    initialSessionResolved = true;
    clearTimeout(initialSessionFallback);
    if (error) { reportAuthError("Recuperación de sesión: " + error.message); status("No se pudo recuperar la sesión: " + error.message); }
    return refreshSession(data?.session || null);
  }).catch(error => {
    initialSessionResolved = true;
    clearTimeout(initialSessionFallback);
    reportAuthError("Comprobación de sesión: " + (error?.message || "Error de conexión."));
    status("No se pudo comprobar la sesión: " + (error?.message || "Error de conexión."));
    refreshSession(null);
  });
})();
