(() => {
  "use strict";
  if (window.__ALS_ADHKAR_PREFS__) return;
  window.__ALS_ADHKAR_PREFS__ = true;

  const KEY = "als_adhkar_preferences";
  const USER_KEY = "als_adhkar_preferences_user_id";
  const DEFAULTS = {
    show_arabic: true,
    show_transliteration: true,
    show_translation: true,
    show_benefit: true,
    show_references: true,
    arabic_size: 30
  };
  const $ = id => document.getElementById(id);
  let card;

  const layoutStyle = document.createElement("style");
  layoutStyle.textContent = `
    #als-adhkar-preferences .als-adhkar-group { margin: 16px 0; padding: 13px; border: 1px solid var(--line); border-radius: 13px; background: #f8faf8; }
    #als-adhkar-preferences .als-adhkar-group h4 { margin: 0 0 8px; font-size: 14px; color: var(--green); }
    #als-adhkar-preferences .als-adhkar-setting { display: flex; align-items: center; justify-content: space-between; gap: 14px; min-height: 48px; padding: 10px 2px; border-bottom: 1px solid var(--line); font-weight: 600; }
    #als-adhkar-preferences .als-adhkar-setting:last-child { border-bottom: 0; }
    #als-adhkar-preferences .als-adhkar-setting input[type=checkbox] { flex: 0 0 auto; margin: 0; }
    #als-adhkar-preferences #alsAdhkarArabicSize { width: 100%; margin-top: 8px; }
  `;
  document.head.append(layoutStyle);

  const style = document.createElement("style");
  style.textContent = `
    html[data-als-adhkar-arabic="false"] #adhkar [data-adhkar-part="arabic"],
    html[data-als-adhkar-transliteration="false"] #adhkar [data-adhkar-part="transliteration"],
    html[data-als-adhkar-translation="false"] #adhkar [data-adhkar-part="translation"],
    html[data-als-adhkar-benefit="false"] #adhkar [data-adhkar-part="benefit"],
    html[data-als-adhkar-references="false"] #adhkar [data-adhkar-part="reference"] {
      display: none !important;
    }
    #adhkar [data-adhkar-part="arabic"] {
      font-size: var(--als-adhkar-arabic-size, 30px) !important;
    }
  `;
  document.head.append(style);

  function readLocal() {
    try {
      return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || "{}") };
    } catch {
      return { ...DEFAULTS };
    }
  }

  function apply(prefs) {
    const root = document.documentElement;
    const sizeWrap = $("alsAdhkarArabicSizeWrap");
    if (sizeWrap) sizeWrap.hidden = prefs.show_arabic === false;
    root.dataset.alsAdhkarArabic = String(prefs.show_arabic !== false);
    root.dataset.alsAdhkarTransliteration = String(prefs.show_transliteration !== false);
    root.dataset.alsAdhkarTranslation = String(prefs.show_translation !== false);
    root.dataset.alsAdhkarBenefit = String(prefs.show_benefit !== false);
    root.dataset.alsAdhkarReferences = String(prefs.show_references !== false);
    root.style.setProperty(
      "--als-adhkar-arabic-size",
      `${Math.min(44, Math.max(24, Number(prefs.arabic_size) || 30))}px`
    );
  }

  function fields() {
    return {
      show_arabic: $("alsAdhkarArabic")?.checked !== false,
      show_transliteration: $("alsAdhkarTransliteration")?.checked !== false,
      show_translation: $("alsAdhkarTranslation")?.checked !== false,
      show_benefit: $("alsAdhkarBenefit")?.checked !== false,
      show_references: $("alsAdhkarReferences")?.checked !== false,
      arabic_size: Number($("alsAdhkarArabicSize")?.value || 30)
    };
  }

  function setFields(prefs) {
    const values = { ...DEFAULTS, ...prefs };
    if ($("alsAdhkarArabic")) $("alsAdhkarArabic").checked = values.show_arabic !== false;
    if ($("alsAdhkarTransliteration")) $("alsAdhkarTransliteration").checked = values.show_transliteration !== false;
    if ($("alsAdhkarTranslation")) $("alsAdhkarTranslation").checked = values.show_translation !== false;
    if ($("alsAdhkarBenefit")) $("alsAdhkarBenefit").checked = values.show_benefit !== false;
    if ($("alsAdhkarReferences")) $("alsAdhkarReferences").checked = values.show_references !== false;
    if ($("alsAdhkarArabicSize")) $("alsAdhkarArabicSize").value = String(values.arabic_size || 30);
    apply(values);
    localStorage.setItem(KEY, JSON.stringify(values));
  }

  async function save() {
    const values = fields();
    apply(values);
    localStorage.setItem(KEY, JSON.stringify(values));

    const sb = window.mezquitaSupabase;
    if (!sb) return;
    const { data: auth, error: authError } = await sb.auth.getUser();
    if (authError) throw authError;
    if (!auth?.user) return;

    const { error } = await sb.from("adhkar_preferences").upsert({
      user_id: auth.user.id,
      ...values,
      updated_at: new Date().toISOString()
    }, { onConflict: "user_id" });
    if (error) throw error;
    localStorage.setItem(USER_KEY, auth.user.id);
    const status = $("alsAdhkarPreferenceStatus");
    if (status) status.textContent = "Preferencias guardadas en tu cuenta.";
  }

  async function load() {
    const local = readLocal();
    setFields(local);
    const sb = window.mezquitaSupabase;
    if (!sb) return;

    try {
      const { data: auth, error: authError } = await sb.auth.getUser();
      if (authError) throw authError;
      if (!auth?.user) return;

      const { data: row, error } = await sb.from("adhkar_preferences")
        .select("show_arabic,show_transliteration,show_translation,show_benefit,show_references,arabic_size")
        .eq("user_id", auth.user.id)
        .maybeSingle();
      if (error) throw error;
      if (row) {
        setFields(row);
        localStorage.setItem(USER_KEY, auth.user.id);
      } else if (localStorage.getItem(USER_KEY) === auth.user.id) {
        await save();
      } else {
        setFields(DEFAULTS);
        await save();
      }
    } catch (error) {
      console.warn("No se pudieron cargar las preferencias de Adhkar:", error);
      const status = $("alsAdhkarPreferenceStatus");
      if (status) status.textContent = error.message || "No se pudieron sincronizar las preferencias.";
    }
  }

  function buildCard() {
    const settings = $("settings");
    if (!settings || $("als-adhkar-preferences")) return;

    card = document.createElement("section");
    card.id = "als-adhkar-preferences";
    card.className = "card";
    card.dataset.alsCategory = "adhkar";
    card.innerHTML = `
      <h3>Preferencias de Adhkar</h3>
      <p class="muted">Personaliza la lectura de los adhkar. Cada opción aparece en su propia fila, como en los demás ajustes.</p>
      <div class="als-adhkar-group">
        <h4>Contenido que se muestra</h4>
        <label class="als-adhkar-setting" for="alsAdhkarArabic"><span>Mostrar texto árabe</span><input id="alsAdhkarArabic" type="checkbox" checked></label>
        <label class="als-adhkar-setting" for="alsAdhkarTransliteration"><span>Mostrar transliteración</span><input id="alsAdhkarTransliteration" type="checkbox" checked></label>
        <label class="als-adhkar-setting" for="alsAdhkarTranslation"><span>Mostrar traducción</span><input id="alsAdhkarTranslation" type="checkbox" checked></label>
        <label class="als-adhkar-setting" for="alsAdhkarBenefit"><span>Mostrar explicación</span><input id="alsAdhkarBenefit" type="checkbox" checked></label>
        <label class="als-adhkar-setting" for="alsAdhkarReferences"><span>Mostrar referencias</span><input id="alsAdhkarReferences" type="checkbox" checked></label>
      </div>
      <div class="als-adhkar-group" id="alsAdhkarArabicSizeWrap">
        <h4>Presentación del texto árabe</h4>
        <label for="alsAdhkarArabicSize">Tamaño del texto</label>
        <select id="alsAdhkarArabicSize" class="field">
          <option value="28">Pequeño</option>
          <option value="30" selected>Normal</option>
          <option value="34">Grande</option>
          <option value="38">Muy grande</option>
          <option value="42">Extra grande</option>
        </select>
      </div>
      <p class="muted" id="alsAdhkarPreferenceStatus" aria-live="polite"></p>
    `;
    settings.append(card);

    card.querySelectorAll("input,select").forEach(control => {
      control.addEventListener("change", () => {
        void save().catch(error => {
          console.warn("No se pudieron guardar las preferencias de Adhkar:", error);
          const target = $("alsAdhkarPreferenceStatus");
          if (target) target.textContent = error.message || "Error al guardar.";
        });
      });
    });
  }

  buildCard();
  setFields(readLocal());

  const sb = window.mezquitaSupabase;
  sb?.auth?.onAuthStateChange((event, session) => {
    if ((event === "SIGNED_IN" || event === "INITIAL_SESSION") && session) {
      setTimeout(() => void load(), 0);
    }
  });
  setTimeout(() => void load(), 900);
})();
