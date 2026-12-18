(() => {
  "use strict";
  if (window.__ALSUNNAH_INTEGRAL__) return;
  window.__ALSUNNAH_INTEGRAL__ = true;

  const $ = id => document.getElementById(id);
  const LANG_KEY = "alsunnah_language";
  const LANG_USER_KEY = "alsunnah_language_user_id";
  const originals = new WeakMap();

  const dictionaries = {
    en: {
      "Servicios de la mezquita":"Mosque services",
      "Elige tu dhikr y tu objetivo":"Choose your dhikr and target",
      "Mis rezos":"My prayers",
      "Mis cinco rezos":"My five prayers",
      "Registro personal diario":"Daily personal record",
      "Podios":"Rankings",
      "Asistencia, rezos y Tasbih":"Attendance, prayers and Tasbih",
      "Qibla":"Qibla",
      "Dirección hacia La Meca":"Direction towards Mecca",
      "Corán":"Quran",
      "Lectura y recursos":"Reading and resources",
      "Adhkar":"Adhkar",
      "Recuerdos y súplicas":"Remembrance and supplications",
      "Comunidad y miembros":"Community and members",
      "Ajustes":"Settings",
      "Ubicación y notificaciones":"Location and notifications",
      "Los registros de asistencia, rezos, Tasbih y lectura se sincronizan con tu cuenta cuando hay conexión. Algunos ajustes y marcadores se conservan en este dispositivo.":"Attendance, prayer, Tasbih and reading records sync with your account when connected. Some settings and bookmarks remain on this device.",
      "Marca las oraciones que hayas realizado. El registro se sincroniza con tu cuenta cuando hay conexión.":"Mark the prayers you have performed. Your record syncs with your account when connected.",
      "Los rankings se alimentan de los registros reales de la comunidad. Si todavía no hay actividad en una categoría, aparecerá vacía.":"Rankings use real community records. A category remains empty until there is activity.",
      "El contador se guarda localmente y se sincroniza con tu cuenta cuando hay conexión.":"The counter is saved locally and syncs with your account when connected.",
      "Una comunidad unida por la fe":"A community united by faith",
      "Bienvenido a nuestra mezquita digital.":"Welcome to our digital mosque.",
      "Próxima oración":"Next prayer",
      "Correo electrónico":"Email address",
      "Contraseña":"Password",
      "Iniciar sesión":"Sign in",
      "Crear una cuenta nueva":"Create a new account",
      "He olvidado mi contraseña":"I forgot my password",
      "Bienvenido a nuestra comunidad":"Welcome to our community",
      "Siempre":"All time",
      "Este mes":"This month",
      "Hoy":"Today",
      "Inicio":"Home",
      "Recitadores":"Reciters",
      "Foro y actividades":"Forum and activities",
      "Avisos de la mezquita":"Mosque announcements",
      "Próximos eventos":"Upcoming events",
      "Foro de la comunidad":"Community forum",
      "Publicar mensaje":"Publish message",
      "Actualizar horarios":"Refresh prayer times",
      "Preferencias":"Preferences",
      "Método de cálculo":"Calculation method",
      "Método Hanafi para Asr":"Hanafi method for Asr",
      "Marca los cinco rezos que hayas realizado.":"Mark the five prayers you have performed.",
      "Periodo de clasificación":"Ranking period",
      "Idioma / Language / اللغة":"Language",
      "Selecciona el idioma de la aplicación":"Select the application language",
      "Subir a la biblioteca":"Upload to library",
      "Administrador":"Administrator",
      "Miembro":"Member",
      "Recitador":"Reciter",
      "Horarios y ubicación":"Prayer times and location",
      "Notificaciones y Adhan":"Notifications and Adhan",
      "Idiomas":"Languages",
      "Mi cuenta":"My account",
      "Administración":"Administration",
      "Corán y Mushaf":"Quran and Mushaf",
      "Preferencias de Adhkar":"Adhkar preferences",
      "Personaliza cómo se muestran las invocaciones. Los textos y sus referencias no se modifican.":"Customize how supplications are displayed. Their text and references stay unchanged.",
      "Mostrar texto árabe":"Show Arabic text",
      "Mostrar transliteración":"Show transliteration",
      "Mostrar traducción":"Show translation",
      "Mostrar explicación":"Show explanation",
      "Mostrar referencias":"Show references",
      "Tamaño del texto árabe":"Arabic text size",
      "Pequeño":"Small",
      "Normal":"Normal",
      "Grande":"Large",
      "Muy grande":"Very large",
      "Extra grande":"Extra large",
      "Preferencias de oración sincronizadas con tu cuenta.":"Prayer preferences synced to your account.",
      "Preferencias de oración cargadas desde tu cuenta.":"Prayer preferences loaded from your account.",
      "Cambiar contraseña":"Change password",
      "Enviar enlace de recuperación":"Send recovery link",
      "Nueva contraseña":"New password",
      "Repite la nueva contraseña":"Repeat new password",
      "Guardar contraseña":"Save password",
      "Cancelar":"Cancel",
      "Cerrar sesión":"Sign out",
      "La contraseña debe tener al menos 8 caracteres.":"The password must contain at least 8 characters.",
      "Las contraseñas no coinciden.":"The passwords do not match.",
      "Actualizando contraseña...":"Updating password...",
      "Contraseña actualizada correctamente.":"Password updated successfully.",
      "No se pudo identificar tu correo.":"Could not identify your email address.",
      "Te hemos enviado un enlace para cambiar la contraseña.":"We sent you a link to change your password.",
      "No se pudo enviar el enlace:":"Could not send the link:",
      "No se pudo actualizar la contraseña:":"Could not update the password:",
      "Sesión iniciada como:":"Signed in as:",
      "Mantén tu sesión abierta en este dispositivo y ciérrala cuando quieras desde aquí.":"Keep your session open on this device and sign out here whenever you want.",
      "Valdepeñas · Liga Mundial Islámica · Zona horaria local":"Valdepeñas · Muslim World League · Local time zone",
      "📿 Tasbih digital":"📿 Digital Tasbih",
      "Recuerda a Allah con tranquilidad":"Remember Allah peacefully",
      "Elige tu dhikr":"Choose your dhikr",
      "Objetivo de repeticiones":"Repetition goal",
      "33 repeticiones":"33 repetitions",
      "34 repeticiones":"34 repetitions",
      "100 repeticiones":"100 repetitions",
      "Personalizado":"Custom",
      "repeticiones":"repetitions",
      "＋ TOCAR PARA CONTAR":"＋ TAP TO COUNT",
      "↶ Deshacer":"↶ Undo",
      "↻ Reiniciar":"↻ Reset",
      "🕌 Mis rezos de hoy":"🕌 My prayers today",
      "← Inicio":"← Home",
      "🏆 Podio principal · Asistencia":"🏆 Main ranking · Attendance",
      "Clasificación completa de miembros por visitas registradas.":"Full member ranking by recorded visits.",
      "🕌 Podio de rezos completados":"🕌 Completed prayers ranking",
      "Todos los miembros, ordenados por rezos registrados.":"All members, ordered by recorded prayers.",
      "📿 Podio de Tasbih":"📿 Tasbih ranking",
      "Repeticiones compartidas voluntariamente.":"Voluntarily shared repetitions.",
      "⚙️ Horarios y ubicación":"⚙️ Prayer times and location",
      "Ciudad":"City",
      "Latitud":"Latitude",
      "Longitud":"Longitude",
      "Cálculo de Asr":"Asr calculation",
      "Estándar (Shafi'i, Maliki, Hanbali)":"Standard (Shafi'i, Maliki, Hanbali)",
      "Hanafi":"Hanafi",
      "Guardar y calcular":"Save and calculate",
      "Usar GPS":"Use GPS",
      "🔔 Avisos de oración":"🔔 Prayer reminders",
      "Los avisos push pueden llegar con la web cerrada cuando este dispositivo tenga las notificaciones activadas. Las grabaciones autorizadas de Adhan aún deben añadirse; el aviso push utiliza el sonido del sistema, no reproduce una voz personalizada.":"Push notifications can arrive while the website is closed when notifications are enabled on this device. Authorized Adhan recordings still need to be added; push uses the system notification sound, not a custom voice.",
      "Aviso 10 minutos antes":"Reminder 10 minutes before",
      "Aviso al entrar el horario":"Reminder when prayer time begins",
      "Voz preferida para el Adhan":"Preferred Adhan voice",
      "Voz oficial de la mezquita":"Mosque's official voice",
      "Grabación autorizada 1":"Authorized recording 1",
      "Grabación autorizada 2":"Authorized recording 2",
      "Sin audio":"Silent",
      "Las opciones de voz son preferencias de interfaz; faltan las grabaciones reales con autorización.":"Voice options are interface preferences; authorized recordings have not yet been added.",
      "Permitir notificaciones":"Enable notifications",
      "👤 Mi cuenta":"👤 My account",
      "👥 Comunidad y miembros":"👥 Community and members",
      "Consulta los perfiles de los miembros, sus responsabilidades y sus insignias.":"View member profiles, responsibilities and badges.",
      "El foro, los avisos, los eventos y los recitadores tienen secciones independientes.":"The forum, announcements, events and reciters have separate sections.",
      "🧭 Qibla":"🧭 Qibla",
      "La dirección exacta requiere obtener la ubicación del dispositivo y, para brújula en directo, acceso a sus sensores.":"An accurate direction requires the device location and, for a live compass, access to its sensors.",
      "Calcular desde mi ubicación":"Calculate from my location",
      "📖 Corán":"📖 Quran",
      "Abre el Mushaf para leer el Corán, cambiar las opciones de lectura y registrar tu progreso.":"Open the Mushaf to read the Quran, change reading options and record your progress.",
      "🤲 Adhkar":"🤲 Adhkar",
      "Consulta los adhkar disponibles, utiliza el contador y personaliza su presentación desde Ajustes.":"Browse the available adhkar, use the counter and customize their display in Settings.",
      "Próximo día":"Next day",
      "¡Objetivo completado!":"Goal completed!"
    },
    ar: {
      "Servicios de la mezquita":"خدمات المسجد",
      "Elige tu dhikr y tu objetivo":"اختر الذكر والهدف",
      "Mis rezos":"صلواتي",
      "Mis cinco rezos":"صلواتي الخمس",
      "Registro personal diario":"السجل اليومي",
      "Podios":"لوحات الترتيب",
      "Asistencia, rezos y Tasbih":"الحضور والصلاة والتسبيح",
      "Qibla":"القبلة",
      "Dirección hacia La Meca":"الاتجاه نحو مكة",
      "Corán":"القرآن الكريم",
      "Lectura y recursos":"القراءة والموارد",
      "Adhkar":"الأذكار",
      "Recuerdos y súplicas":"الأذكار والأدعية",
      "Comunidad y miembros":"المجتمع والأعضاء",
      "Ajustes":"الإعدادات",
      "Ubicación y notificaciones":"الموقع والإشعارات",
      "Los registros de asistencia, rezos, Tasbih y lectura se sincronizan con tu cuenta cuando hay conexión. Algunos ajustes y marcadores se conservan en este dispositivo.":"تتم مزامنة سجلات الحضور والصلاة والتسبيح والقراءة مع حسابك عند الاتصال. وتُحفظ بعض الإعدادات والعلامات المرجعية على هذا الجهاز.",
      "Marca las oraciones que hayas realizado. El registro se sincroniza con tu cuenta cuando hay conexión.":"حدّد الصلوات التي أديتها. تتم مزامنة سجلك مع حسابك عند الاتصال.",
      "Los rankings se alimentan de los registros reales de la comunidad. Si todavía no hay actividad en una categoría, aparecerá vacía.":"تعتمد قوائم الترتيب على سجلات المجتمع الفعلية. وتظل الفئة فارغة حتى تسجيل أي نشاط.",
      "El contador se guarda localmente y se sincroniza con tu cuenta cuando hay conexión.":"يُحفظ العدّاد محلياً ويُزامن مع حسابك عند الاتصال.",
      "Una comunidad unida por la fe":"مجتمع يجمعه الإيمان",
      "Bienvenido a nuestra mezquita digital.":"مرحباً بك في مسجدنا الرقمي",
      "Próxima oración":"الصلاة القادمة",
      "Correo electrónico":"البريد الإلكتروني",
      "Contraseña":"كلمة المرور",
      "Iniciar sesión":"تسجيل الدخول",
      "Crear una cuenta nueva":"إنشاء حساب جديد",
      "He olvidado mi contraseña":"نسيت كلمة المرور",
      "Bienvenido a nuestra comunidad":"مرحباً بك في مجتمعنا",
      "Siempre":"كل الوقت",
      "Este mes":"هذا الشهر",
      "Hoy":"اليوم",
      "Inicio":"الرئيسية",
      "Recitadores":"القراء",
      "Foro y actividades":"المنتدى والأنشطة",
      "Avisos de la mezquita":"إعلانات المسجد",
      "Próximos eventos":"الفعاليات القادمة",
      "Foro de la comunidad":"منتدى المجتمع",
      "Publicar mensaje":"نشر رسالة",
      "Actualizar horarios":"تحديث المواقيت",
      "Preferencias":"التفضيلات",
      "Método de cálculo":"طريقة الحساب",
      "Método Hanafi para Asr":"المذهب الحنفي للعصر",
      "Marca los cinco rezos que hayas realizado.":"حدد الصلوات الخمس التي أديتها.",
      "Periodo de clasificación":"الفترة الزمنية للترتيب",
      "Idioma / Language / اللغة":"اللغة",
      "Selecciona el idioma de la aplicación":"اختر لغة التطبيق",
      "Subir a la biblioteca":"رفع إلى المكتبة",
      "Administrador":"المسؤول",
      "Miembro":"عضو",
      "Recitador":"قارئ",
      "Horarios y ubicación":"مواقيت الصلاة والموقع",
      "Notificaciones y Adhan":"الإشعارات والأذان",
      "Idiomas":"اللغات",
      "Mi cuenta":"حسابي",
      "Administración":"الإدارة",
      "Corán y Mushaf":"القرآن والمصحف",
      "Preferencias de Adhkar":"إعدادات الأذكار",
      "Personaliza cómo se muestran las invocaciones. Los textos y sus referencias no se modifican.":"خصّص طريقة عرض الأذكار. لا يتم تغيير النصوص أو مراجعها.",
      "Mostrar texto árabe":"إظهار النص العربي",
      "Mostrar transliteración":"إظهار النقل الصوتي",
      "Mostrar traducción":"إظهار الترجمة",
      "Mostrar explicación":"إظهار الشرح",
      "Mostrar referencias":"إظهار المراجع",
      "Tamaño del texto árabe":"حجم النص العربي",
      "Pequeño":"صغير",
      "Normal":"عادي",
      "Grande":"كبير",
      "Muy grande":"كبير جداً",
      "Extra grande":"كبير جداً جداً",
      "Preferencias de oración sincronizadas con tu cuenta.":"تمت مزامنة تفضيلات الصلاة مع حسابك.",
      "Preferencias de oración cargadas desde tu cuenta.":"تم تحميل تفضيلات الصلاة من حسابك.",
      "Cambiar contraseña":"تغيير كلمة المرور",
      "Enviar enlace de recuperación":"إرسال رابط الاستعادة",
      "Nueva contraseña":"كلمة المرور الجديدة",
      "Repite la nueva contraseña":"أعد كتابة كلمة المرور الجديدة",
      "Guardar contraseña":"حفظ كلمة المرور",
      "Cancelar":"إلغاء",
      "Cerrar sesión":"تسجيل الخروج",
      "La contraseña debe tener al menos 8 caracteres.":"يجب أن تتكون كلمة المرور من 8 أحرف على الأقل.",
      "Las contraseñas no coinciden.":"كلمتا المرور غير متطابقتين.",
      "Actualizando contraseña...":"جارٍ تحديث كلمة المرور...",
      "Contraseña actualizada correctamente.":"تم تحديث كلمة المرور بنجاح.",
      "No se pudo identificar tu correo.":"تعذر تحديد بريدك الإلكتروني.",
      "Te hemos enviado un enlace para cambiar la contraseña.":"أرسلنا إليك رابطاً لتغيير كلمة المرور.",
      "No se pudo enviar el enlace:":"تعذر إرسال الرابط:",
      "No se pudo actualizar la contraseña:":"تعذر تحديث كلمة المرور:",
      "Sesión iniciada como:":"تم تسجيل الدخول باسم:",
      "Mantén tu sesión abierta en este dispositivo y ciérrala cuando quieras desde aquí.":"يمكنك إبقاء جلستك مفتوحة على هذا الجهاز وتسجيل الخروج من هنا متى شئت.",
      "Valdepeñas · Liga Mundial Islámica · Zona horaria local":"فالديبيناس · رابطة العالم الإسلامي · التوقيت المحلي",
      "📿 Tasbih digital":"📿 التسبيح الرقمي",
      "Recuerda a Allah con tranquilidad":"اذكر الله بسكينة",
      "Elige tu dhikr":"اختر ذكرك",
      "Objetivo de repeticiones":"هدف التكرار",
      "33 repeticiones":"٣٣ تكراراً",
      "34 repeticiones":"٣٤ تكراراً",
      "100 repeticiones":"١٠٠ تكرار",
      "Personalizado":"مخصص",
      "repeticiones":"تكرارات",
      "＋ TOCAR PARA CONTAR":"＋ اضغط للعد",
      "↶ Deshacer":"↶ تراجع",
      "↻ Reiniciar":"↻ إعادة ضبط",
      "🕌 Mis rezos de hoy":"🕌 صلواتي اليوم",
      "← Inicio":"← الرئيسية",
      "🏆 Podio principal · Asistencia":"🏆 الترتيب الرئيسي · الحضور",
      "Clasificación completa de miembros por visitas registradas.":"ترتيب جميع الأعضاء حسب الزيارات المسجلة.",
      "🕌 Podio de rezos completados":"🕌 ترتيب الصلوات المؤداة",
      "Todos los miembros, ordenados por rezos registrados.":"جميع الأعضاء مرتبون حسب الصلوات المسجلة.",
      "📿 Podio de Tasbih":"📿 ترتيب التسبيح",
      "Repeticiones compartidas voluntariamente.":"التكرارات التي تمت مشاركتها طوعاً.",
      "⚙️ Horarios y ubicación":"⚙️ مواقيت الصلاة والموقع",
      "Ciudad":"المدينة",
      "Latitud":"خط العرض",
      "Longitud":"خط الطول",
      "Cálculo de Asr":"طريقة حساب العصر",
      "Estándar (Shafi'i, Maliki, Hanbali)":"المذهب الشافعي والمالكي والحنبلي",
      "Hanafi":"حنفي",
      "Guardar y calcular":"حفظ وحساب",
      "Usar GPS":"استخدام GPS",
      "🔔 Avisos de oración":"🔔 تنبيهات الصلاة",
      "Los avisos push pueden llegar con la web cerrada cuando este dispositivo tenga las notificaciones activadas. Las grabaciones autorizadas de Adhan aún deben añadirse; el aviso push utiliza el sonido del sistema, no reproduce una voz personalizada.":"يمكن أن تصل إشعارات الدفع حتى عند إغلاق الموقع إذا كانت الإشعارات مفعلة على هذا الجهاز. لم تُضف تسجيلات الأذان المصرح بها بعد؛ ويستخدم إشعار الدفع صوت النظام ولا يشغل صوتاً مخصصاً.",
      "Aviso 10 minutos antes":"تنبيه قبل ١٠ دقائق",
      "Aviso al entrar el horario":"تنبيه عند دخول وقت الصلاة",
      "Voz preferida para el Adhan":"الصوت المفضل للأذان",
      "Voz oficial de la mezquita":"الصوت الرسمي للمسجد",
      "Grabación autorizada 1":"التسجيل المصرح به ١",
      "Grabación autorizada 2":"التسجيل المصرح به ٢",
      "Sin audio":"بدون صوت",
      "Las opciones de voz son preferencias de interfaz; faltan las grabaciones reales con autorización.":"خيارات الصوت هي تفضيلات للواجهة؛ ولم تُضف التسجيلات المصرح بها بعد.",
      "Permitir notificaciones":"السماح بالإشعارات",
      "👤 Mi cuenta":"👤 حسابي",
      "👥 Comunidad y miembros":"👥 المجتمع والأعضاء",
      "Consulta los perfiles de los miembros, sus responsabilidades y sus insignias.":"اطلع على ملفات الأعضاء ومسؤولياتهم وشاراتهم.",
      "El foro, los avisos, los eventos y los recitadores tienen secciones independientes.":"للمنتدى والإعلانات والفعاليات والقراء أقسام مستقلة.",
      "🧭 Qibla":"🧭 القبلة",
      "La dirección exacta requiere obtener la ubicación del dispositivo y, para brújula en directo, acceso a sus sensores.":"يتطلب تحديد الاتجاه بدقة معرفة موقع الجهاز، كما تتطلب البوصلة المباشرة الوصول إلى مستشعراته.",
      "Calcular desde mi ubicación":"الحساب من موقعي",
      "📖 Corán":"📖 القرآن الكريم",
      "Abre el Mushaf para leer el Corán, cambiar las opciones de lectura y registrar tu progreso.":"افتح المصحف لقراءة القرآن وتغيير خيارات القراءة وتسجيل تقدمك.",
      "🤲 Adhkar":"🤲 الأذكار",
      "Consulta los adhkar disponibles, utiliza el contador y personaliza su presentación desde Ajustes.":"تصفح الأذكار المتاحة واستخدم العداد وخصص طريقة عرضها من الإعدادات.",
      "Próximo día":"اليوم التالي",
      "¡Objetivo completado!":"اكتمل الهدف!"
    }
  };

  function currentLang() {
    const value = localStorage.getItem(LANG_KEY);
    return ["es","en","ar"].includes(value) ? value : "es";
  }

  function translatePage() {
    const lang = currentLang();
    const dict = dictionaries[lang] || {};
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let node;

    while ((node = walker.nextNode())) {
      const parent = node.parentElement;
      if (!parent || /^(SCRIPT|STYLE|TEXTAREA)$/i.test(parent.tagName)) continue;

      const previous = originals.get(node);
      const source = previous && node.nodeValue === previous.rendered
        ? previous.source : node.nodeValue;
      const key = source.trim();
      const translated = dict[key];

      if (translated) {
        const rendered = source.replace(key, translated);
        if (node.nodeValue !== rendered) node.nodeValue = rendered;
        originals.set(node, {source, rendered});
      } else {
        originals.set(node, {source, rendered:source});
      }
    }

    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";

    const placeholders = {
      es: ["Correo electrónico","Contraseña"],
      en: ["Email address","Password"],
      ar: ["البريد الإلكتروني","كلمة المرور"]
    };
    const values = placeholders[lang] || placeholders.es;
    if ($("auth-email")) $("auth-email").placeholder = values[0];
    if ($("auth-password")) $("auth-password").placeholder = values[1];
    if ($("auth-email-register")) $("auth-email-register").placeholder = values[0];
  }

  async function saveLanguage(lang) {
    if (!["es","en","ar"].includes(lang)) return;
    localStorage.setItem(LANG_KEY, lang);
    document.querySelectorAll(".als-language").forEach(s => s.value = lang);
    translatePage();

    const client = window.mezquitaSupabase;
    if (!client) {
      localStorage.removeItem(LANG_USER_KEY);
      return;
    }
    const {data, error:authError} = await client.auth.getUser();
    if (authError) {
      console.warn("No se pudo identificar la cuenta para guardar el idioma:",authError.message);
      return;
    }
    if (data?.user) {
      localStorage.setItem(LANG_USER_KEY, data.user.id);
      const {error} = await client.from("profiles")
        .update({preferred_language:lang}).eq("id",data.user.id);
      if (error) console.warn("No se pudo guardar el idioma:",error.message);
    }
  }

  function makeLanguageSelect(id) {
    const select = document.createElement("select");
    select.id = id;
    select.className = "field als-language";
    select.setAttribute("aria-label","Idioma");
    [["es","Español"],["en","English"],["ar","العربية"]].forEach(([v,t]) => {
      const option = document.createElement("option");
      option.value = v;
      option.textContent = t;
      select.append(option);
    });
    select.value = currentLang();
    select.addEventListener("change",() => saveLanguage(select.value));
    return select;
  }

  function ensureLanguages() {
    const header = $("language");
    if (header && !header.dataset.alsBound) {
      header.dataset.alsBound = "1";
      header.classList.add("als-language");
      header.value = currentLang();
      header.addEventListener("change",() => saveLanguage(header.value));
    }

    const login = document.querySelector("#masjid-auth-gate .auth-card");
    if (login && !$("alsLoginLanguage")) {
      const label = document.createElement("label");
      label.textContent = "Idioma / Language / اللغة";
      label.style.display = "block";
      label.style.marginTop = "12px";
      const select = makeLanguageSelect("alsLoginLanguage");
      const form = $("masjid-login");
      if (form) login.insertBefore(label,form);
      else login.append(label);
      if (form) login.insertBefore(select,form);
      else login.append(select);
    }

    const settings = $("settings");
    if (settings && !$("alsLanguageSettings")) {
      const card = document.createElement("div");
      card.id = "alsLanguageSettings";
      card.className = "card";
      const heading = document.createElement("h3");
      heading.textContent = "🌐 Idioma / Language / اللغة";
      const label = document.createElement("label");
      label.textContent = "Selecciona el idioma de la aplicación";
      card.append(heading,label,makeLanguageSelect("alsSettingsLanguage"));
      settings.append(card);
    }
  }

  async function loadProfileLanguage() {
    const client = window.mezquitaSupabase;
    if (!client) return;
    const {data} = await client.auth.getUser();
    if (!data?.user) return;

    const {data:profile, error:profileError} = await client.from("profiles")
      .select("preferred_language").eq("id",data.user.id).maybeSingle();
    if (profileError) console.warn("No se pudo cargar el idioma del perfil:",profileError.message);

    const storedLanguage = localStorage.getItem(LANG_KEY);
    const storedUserId = localStorage.getItem(LANG_USER_KEY);
    const localLanguage = ["es","en","ar"].includes(storedLanguage) ? storedLanguage : null;
    const profileLanguage = ["es","en","ar"].includes(profile?.preferred_language)
      ? profile.preferred_language : null;

    // Una preferencia local solo prevalece si pertenece a la misma cuenta.
    const chosen = storedUserId === data.user.id
      ? (localLanguage || profileLanguage || "es")
      : (profileLanguage || "es");

    localStorage.setItem(LANG_KEY, chosen);
    localStorage.setItem(LANG_USER_KEY, data.user.id);
    if (profileLanguage !== chosen) {
      const {error} = await client.from("profiles")
        .update({preferred_language:chosen}).eq("id",data.user.id);
      if (error) console.warn("No se pudo sincronizar el idioma:",error.message);
    }

    ensureLanguages();
    translatePage();
  }

  function navigate(id) {
    document.querySelectorAll(".view").forEach(v =>
      v.classList.toggle("show",v.id === id));
    document.querySelectorAll("[data-go]").forEach(b =>
      b.classList.toggle("selected",b.dataset.go === id));
    window.scrollTo({top:0,behavior:"smooth"});
  }

  function addMenuItem(menu,id,icon,title,subtitle) {
    if (!menu || menu.querySelector(`[data-go="${id}"]`)) return;
    const button = document.createElement("button");
    button.dataset.go = id;
    button.innerHTML = `<span class="ico">${icon}</span><span><b>${title}</b><small>${subtitle}</small></span>`;
    button.addEventListener("click",() => navigate(id));
    menu.append(button);
  }

  function ensureSections() {
    const main = document.querySelector("main");
    const menu = document.querySelector("#home .menu");
    if (!main) return;

    const create = (id,title,description) => {
      if ($(id)) return;
      const section = document.createElement("section");
      section.id = id;
      section.className = "view";
      const back = document.createElement("button");
      back.className = "back";
      back.textContent = "← Inicio";
      back.addEventListener("click",() => navigate("home"));
      const card = document.createElement("div");
      card.className = "card";
      const heading = document.createElement("h3");
      heading.textContent = title;
      const paragraph = document.createElement("p");
      paragraph.className = "muted";
      paragraph.textContent = description;
      card.append(heading,paragraph);
      section.append(back,card);
      main.insertBefore(section,$("qibla") || null);
    };

    create("forum","💬 Foro y actividades","Avisos, eventos y publicaciones de la comunidad.");
    create("reciters","🎙️ Recitadores","Los miembros con el rol de recitador aparecerán aquí.");

    addMenuItem(menu,"forum","💬","Foro y actividades","Avisos, eventos y publicaciones");
    addMenuItem(menu,"reciters","🎙️","Recitadores","Audios y vídeos del Corán");
  }

  function moveCommunityContent() {
    const forum = $("forum");
    const reciters = $("reciters");
    const extras = $("alsCommunityExtras");
    const reciterArea = $("alsReciterArea");
    if (forum && extras && extras.parentElement !== forum) forum.append(extras);
    if (reciters && reciterArea && reciterArea.parentElement !== reciters) {
      reciters.append(reciterArea);
    }
  }

  function format12Hour(element) {
    const match = String(element.textContent || "").trim().match(/^(\d{1,2}):(\d{2})/);
    if (!match) return;
    const hour = Number(match[1]);
    if (hour !== 0 && hour <= 12) return;
    const converted = `${String(hour % 12 || 12).padStart(2,"0")}:${match[2]}`;
    if (element.textContent.trim() !== converted) element.textContent = converted;
  }

  function formatPrayerTimes() {
    document.querySelectorAll("#prayerGrid .prayer span,#gPrayerList .g-row strong:last-child,#gPrayerTimes .g-row strong:last-child")
      .forEach(format12Hour);
  }

  function start() {
    ensureSections();
    ensureLanguages();
    translatePage();
    formatPrayerTimes();
    moveCommunityContent();

    const observer = new MutationObserver(() => {
      ensureSections();
      ensureLanguages();
      moveCommunityContent();
      formatPrayerTimes();
      translatePage();
    });
    observer.observe(document.body,{childList:true,subtree:true});

    const client = window.mezquitaSupabase;
    if (client?.auth?.onAuthStateChange) {
      client.auth.onAuthStateChange(() => setTimeout(loadProfileLanguage,300));
      setTimeout(loadProfileLanguage,500);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded",start,{once:true});
  } else start();
})();
