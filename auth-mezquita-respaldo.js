(() => {
  const URL = "https://faqfipofrexhbyhycjfq.supabase.co";
  const KEY = "sb_publishable_ZWcnDolwodCyaJ6hm7EuqQ_Y3HMJcJf";
  const sb = window.supabase.createClient(URL, KEY);
  window.mezquitaSupabase = sb;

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
    #masjid-auth-gate .auth-status {
      font-size:14px;min-height:40px;margin-top:12px;
      overflow-wrap:anywhere;
    }
    #masjid-logout {
      position:fixed;right:12px;top:12px;z-index:99999;
      border:0;border-radius:20px;padding:10px 14px;
      background:#14532d;color:white;
    }
  `;
  document.head.appendChild(style);

  const gate = document.createElement("div");
  gate.id = "masjid-auth-gate";
  gate.innerHTML = `
    <div class="auth-card">
      <div style="font-size:45px">🕌</div>
      <h2>Mezquita Al-Sunnah</h2>
      <p>Bienvenido a nuestra comunidad</p>

      <form id="masjid-login">
        <input id="auth-email" type="email" placeholder="Correo electrónico" required>
        <input id="auth-password" type="password" placeholder="Contraseña" required minlength="6">
        <button type="submit">Iniciar sesión</button>
      </form>

      <form id="masjid-register" hidden>
        <input id="auth-name" placeholder="Nombre completo" required>
        <input id="auth-name-ar" placeholder="الاسم بالعربية">
        <input id="auth-email-register" type="email" placeholder="Correo electrónico" required>
        <input id="auth-password-register" type="password" placeholder="Crear contraseña" required minlength="8">
        <button type="submit">Crear cuenta</button>
      </form>

      <button id="auth-toggle" class="auth-secondary">Crear una cuenta nueva</button>
      <button id="auth-reset" class="auth-secondary">He olvidado mi contraseña</button>
      <p id="auth-status" class="auth-status" role="status"></p>
    </div>
  `;
  document.body.appendChild(gate);

  const $ = id => document.getElementById(id);
  const status = message => $("auth-status").textContent = message;

  $("auth-toggle").onclick = () => {
    const registering = $("masjid-register").hidden;
    $("masjid-register").hidden = !registering;
    $("masjid-login").hidden = registering;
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

    status("Creando tu cuenta...");
    const { data, error } = await sb.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: location.origin + location.pathname,
        data: {
          full_name: name,
          name,
          display_name_ar: arabic
        }
      }
    });

    if (error) {
      status("No se pudo crear la cuenta: " + error.message);
      return;
    }

    if (data.session) {
      await saveProfile(data.user.id, name, arabic);
      status("Cuenta creada correctamente.");
    } else {
      status("Cuenta registrada. Revisa tu correo y confirma la dirección antes de iniciar sesión.");
    }
  };

  async function saveProfile(id, name, arabic) {
    const parts = name.split(/\s+/);
    const { error } = await sb.from("profiles").update({
      first_name: parts[0] || "",
      last_name: parts.slice(1).join(" "),
      display_name: name,
      display_name_ar: arabic || null
    }).eq("id", id);
    if (error) console.error("Perfil:", error.message);
  }

  $("masjid-login").onsubmit = async e => {
    e.preventDefault();
    status("Iniciando sesión...");
    const { error } = await sb.auth.signInWithPassword({
      email: $("auth-email").value.trim(),
      password: $("auth-password").value
    });
    if (error) status("Error: " + error.message);
  };

  $("auth-reset").onclick = async () => {
    const email = $("auth-email").value.trim();
    if (!email) {
      status("Escribe primero tu correo electrónico.");
      return;
    }
    const { error } = await sb.auth.resetPasswordForEmail(email, {
      redirectTo: location.origin + location.pathname
    });
    status(error ? error.message : "Revisa tu correo para restablecer la contraseña.");
  };

  const logout = document.createElement("button");
  logout.id = "masjid-logout";
  logout.textContent = "Cerrar sesión";
  logout.hidden = true;
  document.body.appendChild(logout);
  logout.onclick = async () => {
    await sb.auth.signOut();
    location.reload();
  };

  sb.auth.onAuthStateChange((_event, session) => {
    gate.style.display = session ? "none" : "flex";
    logout.hidden = !session;
  });

  sb.auth.getSession().then(({ data, error }) => {
    if (error) status(error.message);
    gate.style.display = data.session ? "none" : "flex";
    logout.hidden = !data.session;
  });
})();
