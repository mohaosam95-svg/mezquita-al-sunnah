(() => {
  "use strict";
  if (window.__ALSUNNAH_INTEGRAL__) return;
  window.__ALSUNNAH_INTEGRAL__ = true;

  const $ = id => document.getElementById(id);
  const LANG_KEY = "alsunnah_language";
  const LANG_USER_KEY = "alsunnah_language_user_id";
  const originals = new WeakMap();
  const attributeOriginals = new WeakMap();

  const dictionaries = {
    en: {
      "Ahmed al-Imadi":"Ahmed al-Imadi",
      "Majed al-Hamathani":"Majed al-Hamathani",
      "Mokhtar Hadj Slimane":"Mokhtar Hadj Slimane",
      "Nasser al-Qatami":"Nasser al-Qatami",
      "Aaqib Azeez":"Aaqib Azeez",
      "Ya la he instalado":"I've installed it",
      "📍 Registrar mi visita a la mezquita":"📍 Register my mosque visit",
      "Activar asistencia automática":"Enable automatic attendance",
      "Por defecto está activada. El navegador te pedirá permiso de ubicación si hace falta. Solo funciona mientras la aplicación está abierta y visible; no hace seguimiento continuo.":"Enabled by default. Your browser will request location permission if needed. It only works while the app is open and visible; it does not track you continuously.",
      "Asistencia automática activada.":"Automatic attendance enabled.",
      "Asistencia automática desactivada.":"Automatic attendance disabled.",
      "Comprobando ubicación para la asistencia de":"Checking location for attendance at",
      "¡Asistencia de":"Attendance recorded for",
      "No volveremos a consultar tu ubicación en esta franja.":"We will not check your location again during this prayer window.",
      "Permiso de ubicación denegado. Puedes activarlo en los ajustes del navegador.":"Location permission denied. You can enable it in your browser settings.",
      "Servicios de la mezquita":"Mosque services",
      "Avisos por oración":"Prayer-by-prayer alerts",
      "Activa por separado el aviso diez minutos antes y el aviso al comenzar cada horario.":"Individually enable the reminder ten minutes before and when each prayer time begins.",
      "10 min antes":"10 min before",
      "A la hora":"At prayer time",
      "20 min después · ¿Has rezado?":"20 min later · Have you prayed?",
      "📲 Instalar aplicación":"📲 Install app",
      "REPETICIONES · TOCA LAS CUENTAS PARA CONTAR":"REPETITIONS · TAP THE BEADS TO COUNT",
      "Guardando preferencias…":"Saving preferences…",
      "Preferencias individuales guardadas en tu cuenta.":"Individual preferences saved to your account.",
      "No se pudieron guardar:":"Could not save:",
      "Apariencia del Mushaf":"Mushaf appearance",
      "Claro":"Light",
      "Oscuro":"Dark",
      "Idioma de traducción":"Translation language",
      "Español":"Spanish",
      "Recitador":"Reciter",
      "Abrir ajustes avanzados del Mushaf":"Open advanced Mushaf settings",
      "Abre primero el Mushaf y vuelve a intentarlo.":"Open the Mushaf first and try again.",
      "Guarda el aspecto, el idioma de traducción y el recitador que prefieres para la lectura.":"Save your preferred reading appearance, translation language and reciter.",
      "As-salamu alaykum":"As-salamu alaykum",
      "Te damos la bienvenida a Masjid Al-Sunnah, la mezquita de nuestra comunidad en Valdepeñas. Aquí encontrarás horarios de oración, Corán, adhkar y recursos de nuestra comunidad.":"Welcome to Masjid Al-Sunnah, our community mosque in Valdepeñas. Here you will find prayer times, Quran, adhkar and community resources.",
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
      "Un espacio para la oración, el Corán, los adhkar y la vida de nuestra comunidad en Valdepeñas.":"A place for prayer, the Quran, adhkar and our community life in Valdepeñas.",
      "O también puedes":"Or you can also",
      "Entrar como invitado · Solo lectura":"Continue as guest · Read only",
      "👁️ Modo invitado · Solo lectura":"👁️ Guest mode · Read only",
      "El modo invitado es solo de lectura. Inicia sesión para utilizar esta función.":"Guest mode is read-only. Sign in to use this feature.",
      "Inicia sesión":"Sign in",
      "El directorio, el foro, los avisos y los eventos están reservados a miembros registrados.":"The directory, forum, announcements and events are for registered members only.",
      "Inicia sesión para acceder a las funciones de la comunidad.":"Sign in to access community features.",
      "Siempre":"All time",
      "Este mes":"This month",
      "Hoy":"Today",
      "Inicio":"Home",
      "Recitadores":"Reciters",
      "Foro y actividades":"Forum and activities",
      "Publicaciones y conversación de los miembros.":"Member posts and conversations.",
    "Conversaciones de la comunidad":"Community conversations",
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
      "Ahmed al-Imadi":"أحمد العمادي",
      "Majed al-Hamathani":"ماجد الحماثاني",
      "Mokhtar Hadj Slimane":"مختار حاج سليمان",
      "Nasser al-Qatami":"ناصر القطامي",
      "Aaqib Azeez":"عاقب عزيز",
      "Ya la he instalado":"لقد قمت بتثبيته",
      "📍 Registrar mi visita a la mezquita":"📍 تسجيل زيارتي للمسجد",
      "Activar asistencia automática":"تفعيل تسجيل الحضور التلقائي",
      "Por defecto está activada. El navegador te pedirá permiso de ubicación si hace falta. Solo funciona mientras la aplicación está abierta y visible; no hace seguimiento continuo.":"مفعّل افتراضياً. سيطلب المتصفح إذن الموقع عند الحاجة. يعمل فقط أثناء فتح التطبيق وظهوره، ولا يتتبع موقعك باستمرار.",
      "Asistencia automática activada.":"تم تفعيل تسجيل الحضور التلقائي.",
      "Asistencia automática desactivada.":"تم إيقاف تسجيل الحضور التلقائي.",
      "Comprobando ubicación para la asistencia de":"جارٍ التحقق من الموقع لتسجيل حضور صلاة",
      "¡Asistencia de":"تم تسجيل حضور صلاة",
      "No volveremos a consultar tu ubicación en esta franja.":"لن نطلب موقعك مرة أخرى خلال فترة هذه الصلاة.",
      "Permiso de ubicación denegado. Puedes activarlo en los ajustes del navegador.":"تم رفض إذن الموقع. يمكنك تفعيله من إعدادات المتصفح.",

      "Servicios de la mezquita":"خدمات المسجد",
      "Avisos por oración":"تنبيهات لكل صلاة",
      "Activa por separado el aviso diez minutos antes y el aviso al comenzar cada horario.":"فعّل بشكل منفصل التنبيه قبل عشر دقائق وعند دخول وقت كل صلاة.",
      "10 min antes":"قبل ١٠ دقائق",
      "A la hora":"عند دخول الوقت",
      "20 min después · ¿Has rezado?":"بعد ٢٠ دقيقة · هل صليت؟",
      "📲 Instalar aplicación":"📲 تثبيت التطبيق",
      "REPETICIONES · TOCA LAS CUENTAS PARA CONTAR":"التكرارات · اضغط على الحبات للعدّ",
      "Guardando preferencias…":"جارٍ حفظ التفضيلات…",
      "Preferencias individuales guardadas en tu cuenta.":"تم حفظ التفضيلات الفردية في حسابك.",
      "No se pudieron guardar:":"تعذر الحفظ:",
      "Apariencia del Mushaf":"مظهر المصحف",
      "Claro":"فاتح",
      "Oscuro":"داكن",
      "Idioma de traducción":"لغة الترجمة",
      "Español":"الإسبانية",
      "Recitador":"القارئ",
      "Abrir ajustes avanzados del Mushaf":"فتح إعدادات المصحف المتقدمة",
      "Abre primero el Mushaf y vuelve a intentarlo.":"افتح المصحف أولاً ثم حاول مرة أخرى.",
      "Guarda el aspecto, el idioma de traducción y el recitador que prefieres para la lectura.":"احفظ المظهر ولغة الترجمة والقارئ المفضل للقراءة.",
      "As-salamu alaykum":"السلام عليكم",
      "Te damos la bienvenida a Masjid Al-Sunnah, la mezquita de nuestra comunidad en Valdepeñas. Aquí encontrarás horarios de oración, Corán, adhkar y recursos de nuestra comunidad.":"مرحباً بك في مسجد السنة، مسجد مجتمعنا في فالديبيناس. ستجد هنا مواقيت الصلاة والقرآن والأذكار وموارد المجتمع.",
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
      "Un espacio para la oración, el Corán, los adhkar y la vida de nuestra comunidad en Valdepeñas.":"مساحة للصلاة والقرآن والأذكار وحياة مجتمعنا في فالديبيناس.",
      "O también puedes":"أو يمكنك أيضاً",
      "Entrar como invitado · Solo lectura":"الدخول كضيف · مشاهدة فقط",
      "👁️ Modo invitado · Solo lectura":"👁️ وضع الضيف · مشاهدة فقط",
      "El modo invitado es solo de lectura. Inicia sesión para utilizar esta función.":"وضع الضيف للمشاهدة فقط. سجّل الدخول لاستخدام هذه الميزة.",
      "Inicia sesión":"تسجيل الدخول",
      "El directorio, el foro, los avisos y los eventos están reservados a miembros registrados.":"الدليل والمنتدى والإعلانات والفعاليات مخصصة للأعضاء المسجلين.",
      "Inicia sesión para acceder a las funciones de la comunidad.":"سجّل الدخول للوصول إلى وظائف المجتمع.",
      "Siempre":"كل الوقت",
      "Este mes":"هذا الشهر",
      "Hoy":"اليوم",
      "Inicio":"الرئيسية",
      "Recitadores":"القراء",
      "Foro y actividades":"المنتدى والأنشطة",
      "Publicaciones y conversación de los miembros.":"منشورات الأعضاء وحواراتهم.",
    "Conversaciones de la comunidad":"حوارات المجتمع",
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

  Object.assign(dictionaries.en, {
    "🛡️ Centro de control y auditoría":"🛡️ Control center and audit",
    "Indicadores de la comunidad y registro de cambios confirmados en la base de datos.":"Community metrics and record of changes confirmed in the database.",
    "Preparando el panel…":"Preparing the panel…",
    "Actividad reciente":"Recent activity",
    "Actualizar":"Refresh",
    "Filtrar actividad":"Filter activity",
    "Todas las acciones":"All actions",
    "Correctas":"Successful",
    "Fallidas notificadas":"Reported failures",
    "Los cambios guardados se registran automáticamente. También se anotan los fallos no controlados y los intentos administrativos instrumentados; los errores gestionados internamente por módulos aún no instrumentados pueden no aparecer.":"Saved changes are recorded automatically. Unhandled failures and instrumented administrative attempts are also logged; errors handled internally by modules that are not yet instrumented may not appear.",
    "Conectado · Datos actualizados correctamente.":"Connected · Data updated successfully.",
    "Actualizando indicadores y actividad…":"Updating metrics and activity…",
    "Miembros":"Members",
    "Acciones registradas":"Recorded actions",
    "Fallos registrados":"Recorded failures",
    "Registros de asistencia":"Attendance records",
    "Dispositivos push activos":"Active push devices",
    "Correcta":"Successful",
    "Fallida":"Failed",
    "Miembro":"Member",
    "registro":"record",
    "Fecha no disponible":"Date unavailable",
    "Campos:":"Fields:",
    "Acción":"Action",
    "Registro creado":"Record created",
    "Registro actualizado":"Record updated",
    "Registro eliminado":"Record deleted",
    "Miembro eliminado":"Member deleted",
    "Restablecimiento de contraseña":"Password reset request",
    "Consulta de cuentas":"Account directory access",
    "Error no controlado en el navegador":"Unhandled browser error",
    "Todavía no hay acciones registradas para este filtro.":"No actions have been recorded for this filter yet.",
    "No se pudo completar la consulta:":"Could not complete the query:"
  });
  Object.assign(dictionaries.ar, {
    "🛡️ Centro de control y auditoría":"🛡️ مركز التحكم وسجل التدقيق",
    "Indicadores de la comunidad y registro de cambios confirmados en la base de datos.":"مؤشرات المجتمع وسجل التغييرات المؤكدة في قاعدة البيانات.",
    "Preparando el panel…":"جارٍ تجهيز اللوحة…",
    "Actividad reciente":"النشاط الأخير",
    "Actualizar":"تحديث",
    "Filtrar actividad":"تصفية النشاط",
    "Todas las acciones":"كل الإجراءات",
    "Correctas":"ناجحة",
    "Fallidas notificadas":"إخفاقات مُبلّغ عنها",
    "Los cambios guardados se registran automáticamente. También se anotan los fallos no controlados y los intentos administrativos instrumentados; los errores gestionados internamente por módulos aún no instrumentados pueden no aparecer.":"تُسجّل التغييرات المحفوظة تلقائيًا. كما تُسجّل الإخفاقات غير المعالجة والمحاولات الإدارية التي جرى تهيئتها؛ وقد لا تظهر الأخطاء التي تعالجها داخليًا وحدات لم تُهيّأ بعد للتسجيل.",
    "Conectado · Datos actualizados correctamente.":"متصل · تم تحديث البيانات بنجاح.",
    "Actualizando indicadores y actividad…":"جارٍ تحديث المؤشرات والنشاط…",
    "Miembros":"الأعضاء",
    "Acciones registradas":"الإجراءات المسجلة",
    "Fallos registrados":"الإخفاقات المسجلة",
    "Registros de asistencia":"سجلات الحضور",
    "Dispositivos push activos":"أجهزة الإشعارات النشطة",
    "Correcta":"ناجحة",
    "Fallida":"فاشلة",
    "Miembro":"عضو",
    "registro":"سجل",
    "Fecha no disponible":"التاريخ غير متاح",
    "Campos:":"الحقول:",
    "Acción":"إجراء",
    "Registro creado":"تم إنشاء السجل",
    "Registro actualizado":"تم تحديث السجل",
    "Registro eliminado":"تم حذف السجل",
    "Miembro eliminado":"تم حذف العضو",
    "Restablecimiento de contraseña":"طلب إعادة تعيين كلمة المرور",
    "Consulta de cuentas":"عرض قائمة الحسابات",
    "Error no controlado en el navegador":"خطأ غير معالج في المتصفح",
    "Todavía no hay acciones registradas para este filtro.":"لا توجد إجراءات مسجلة لهذا المرشح حتى الآن.",
    "No se pudo completar la consulta:":"تعذر إكمال الاستعلام:"
  });

  // Traducciones de controles y mensajes creados dinámicamente por los módulos.
  Object.assign(dictionaries.en, {
    "Adhkar de la mañana":"Morning adhkar",
    "Adhkar de la tarde":"Evening adhkar",
    "Adhkar generales":"General adhkar",
    "Después de la oración":"After prayer",
    "No se pudo cargar el índice":"Could not load the index",
    "Traducción española no disponible.":"Spanish translation unavailable.",
    "No se pudo cargar esta sura o su traducción.":"Could not load this surah or its translation.",
    "¿Quieres contar las aleyas que has leído?":"Would you like to count the verses you have read?",
    "Inicia sesión para guardar tu lectura en tu cuenta.":"Sign in to save your reading to your account.",
    "Inicia sesión para guardar tu lectura.":"Sign in to save your reading.",
    "No se pudo sincronizar la lectura. Comprueba tu conexión e inténtalo más tarde.":"Reading could not be synced. Check your connection and try again.",
    "¿Reiniciar el contador de esta súplica?":"Reset this supplication counter?",
    "Brújula Qibla con indicador de la Kaaba":"Qibla compass with Kaaba indicator",
    "Rumbo calculado. Esperando señal del sensor.":"Direction calculated. Waiting for sensor signal.",
    "Activa la brújula para orientar la aguja.":"Enable the compass to orient the needle.",
    "Permite el acceso a la ubicación GPS.":"Allow access to your GPS location.",
    "No se pudo obtener GPS. Comprueba la ubicación.":"Could not get GPS. Check your location settings.",
    "Tiempo de espera agotado. Inténtalo de nuevo.":"Timed out. Please try again.",
    "No se pudo activar la brújula.":"Could not activate the compass.",
    "Inicia sesión para consultar el podio.":"Sign in to view the ranking.",
    "Todavía no hay registros.":"There are no records yet.",
    "Inicia sesión.":"Please sign in.",
    "Los miembros con rol de recitador aparecen aquí automáticamente.":"Members with the reciter role appear here automatically.",
    "⬆️ Biblioteca de audios y vídeos":"⬆️ Audio and video library",
    "Título del audio o vídeo":"Audio or video title",
    "Descripción (opcional)":"Description (optional)",
    "Título":"Title",
    "Descripción":"Description",
    "Archivo MP3 o vídeo MP4/WebM":"MP3 audio or MP4/WebM video file",
    "Todavía no hay recitadores. El administrador principal puede asignar el rol en Gestión de roles.":"There are no reciters yet. The main administrator can assign the role in Role Management.",
    "Aún no hay audios ni vídeos.":"There are no audio or video files yet.",
    "El archivo supera el límite de 200 MB.":"The file exceeds the 200 MB limit.",
    "Archivo añadido al perfil del recitador.":"File added to the reciter's profile.",
    "¿Eliminar este audio o vídeo?":"Delete this audio or video?",
    "Archivo huérfano en Storage":"Orphaned file in Storage",
    "Lectura del Corán":"Quran reading",
    "Abrir clasificación completa":"Open full ranking",
    "Aleyas registradas como leídas.":"Verses recorded as read.",
    "No se encontró la conexión de Supabase.":"Supabase connection not found.",
    "Inicia sesión para consultar la clasificación.":"Sign in to view the rankings.",
    "Cargando clasificación...":"Loading rankings...",
    "No se encontró una aleya en esa posición.":"No verse was found at that position.",
    "Idioma de traducción":"Translation language",
    "Español":"Spanish",
    "Edición del tafsir en árabe":"Arabic tafsir edition",
    "Página anterior":"Previous page",
    "Página siguiente":"Next page",
    "Preferencias de oración sincronizadas con tu cuenta.":"Prayer preferences synced to your account.",
    "Preferencias de oración cargadas desde tu cuenta.":"Prayer preferences loaded from your account.",
    "No se pudieron cargar las preferencias de oración.":"Prayer preferences could not be loaded.",
    "En iPhone, añade primero la web a la pantalla de inicio y ábrela desde su icono.":"On iPhone, first add the website to your Home Screen and open it from its icon.",
    "Inicia sesión antes de activar las notificaciones.":"Sign in before enabling notifications.",
    "No se concedió permiso para las notificaciones.":"Notification permission was not granted.",
    "La suscripción del navegador no es válida.":"The browser subscription is invalid.",
    "¡Notificaciones activadas! Este móvil ya está registrado.":"Notifications enabled! This device is now registered.",
    "Horarios y ubicación":"Prayer times and location",
    "Ciudad, localización GPS y cálculo de los horarios.":"City, GPS location and prayer time calculation.",
    "Avisos de oración, notificaciones y preferencias de sonido.":"Prayer reminders, notifications and sound preferences.",
    "Idioma de la aplicación y preferencias lingüísticas.":"Application language and language preferences.",
    "Perfil personal, correo electrónico y seguridad.":"Personal profile, email and security.",
    "Preferencias de lectura, traducción, recitación y tafsir.":"Reading, translation, recitation and tafsir preferences.",
    "No se pudo verificar el acceso a Administración:":"Could not verify access to Administration:",
    "Supabase todavía no está disponible.":"Supabase is not available yet.",
    "Inicia sesión primero.":"Sign in first.",
    "Esta sección está reservada a administradores.":"This section is restricted to administrators.",
    "Error de administración.":"Administration error.",
    "Panel de administración:":"Administration panel:",
    "Título del aviso":"Announcement title",
    "La sesión ha caducado. Vuelve a iniciar sesión.":"Your session has expired. Please sign in again.",
    "Programación guardada. El servidor la procesará cuando llegue la fecha.":"Schedule saved. The server will process it when the date arrives.",
    "📨 Enviar notificación ahora":"📨 Send notification now",
    "Guardar y calcular":"Save and calculate",
    "Usar GPS":"Use GPS",
    "Estándar (Shafi'i, Maliki, Hanbali)":"Standard (Shafi'i, Maliki, Hanbali)",
    "Aviso 10 minutos antes":"Reminder 10 minutes before",
    "Aviso al entrar el horario":"Reminder when prayer time begins",
    "Voz preferida para el Adhan":"Preferred Adhan voice",
    "Voz oficial de la mezquita":"Mosque's official voice",
    "Grabación autorizada 1":"Authorized recording 1",
    "Grabación autorizada 2":"Authorized recording 2",
    "Sin audio":"Silent",
    "Permitir notificaciones":"Enable notifications",
    "Mostrar texto árabe":"Show Arabic text",
    "Mostrar transliteración":"Show transliteration",
    "Mostrar traducción":"Show translation",
    "Mostrar explicación":"Show explanation",
    "Mostrar referencias":"Show references",
    "Tamaño del texto árabe":"Arabic text size",
    "Selecciona el idioma de la aplicación":"Select the application language",
    "Subir a la biblioteca":"Upload to library",
    "Administrador":"Administrator",
    "Miembro":"Member",
    "Recitador":"Reciter",
    "Todavía no hay participantes":"There are no participants yet",
    "Todavía no hay registros para este periodo.":"There are no records for this period yet.",
    "Tafsir en árabe":"Tafsir in Arabic",
    "Tafsir en español":"Tafsir in Spanish",
    "Registrar mi visita a la mezquita":"Register my mosque visit",
    "Pulsa el botón al llegar. La ubicación solo se consulta en ese momento. Se necesita una precisión GPS de 50 metros o mejor.":"Tap the button when you arrive. Your location is only checked at that moment. GPS accuracy of 50 metres or better is required.",
    "📍 Registrar mi visita":"📍 Register my visit",
    "🏆 Podio de asistencia":"🏆 Attendance ranking",
    "Periodo de clasificación":"Ranking period",
    "Esta semana":"This week",
    "Clasificación general":"Overall ranking",
    "🗓️ Mis últimas visitas":"🗓️ My latest visits",
    "Cargando historial...":"Loading history...",
    "El historial es privado. No guardamos tu ubicación exacta ni hacemos seguimiento continuo. El registro requiere iniciar sesión.":"Your history is private. We do not store your exact location or track you continuously. Sign-in is required to register a visit.",
    "No se encuentra la conexión con Supabase.":"Supabase connection not found.",
    "Inicia sesión para utilizar la asistencia.":"Sign in to use attendance.",
    "No se pudo cargar el historial.":"Could not load history.",
    "No se pudo registrar la visita.":"Could not register the visit.",
    "Este dispositivo o navegador no permite utilizar el GPS.":"This device or browser does not support GPS.",
    "La precisión GPS es de":"GPS accuracy is",
    "metros. Necesitamos 50 metros o menos. Inténtalo en un lugar abierto.":"metres. We need 50 metres or better. Try an open area.",
    "Verificando que estás dentro de la zona de la mezquita...":"Checking that you are within the mosque area...",
    "¡Visita registrada correctamente! Distancia aproximada:":"Visit registered successfully! Approximate distance:",
    "metros.":"metres.",
    "Has denegado el permiso de ubicación. Actívalo en los ajustes del navegador.":"You denied location permission. Enable it in your browser settings.",
    "No se pudo determinar tu ubicación. Comprueba el GPS.":"Could not determine your location. Check GPS.",
    "Se agotó el tiempo de espera del GPS. Inténtalo de nuevo.":"GPS timed out. Please try again.",
    "No se pudo obtener tu ubicación.":"Could not get your location.",
    "Inicia sesión para consultar el podio de asistencia.":"Sign in to view the attendance ranking.",
    "Inicia sesión para consultar tu historial.":"Sign in to view your history.",
    "Visita GPS":"GPS visit",
    "visitas":"visits",
    "Escribe un título de entre 1 y 100 caracteres.":"Enter a title between 1 and 100 characters.",
    "¿Enviar esta notificación a TODOS los miembros?":"Send this notification to ALL members?",
    "Enviando notificación…":"Sending notification…",
    "El servidor no confirmó el envío.":"The server did not confirm the send.",
    "Escribe un mensaje de entre 1 y 1200 caracteres.":"Enter a message between 1 and 1200 characters.",
    "Selecciona al menos un miembro.":"Select at least one member.",
    "Selecciona uno o varios miembros.":"Select one or more members.",
    "El aviso se enviará a todos los miembros con dispositivos suscritos.":"The notification will be sent to all members with subscribed devices.",
    "Enviar notificación":"Send notification",
    "Mensaje":"Message",
    "Destinatarios":"Recipients",
    "Todos los miembros":"All members",
    "Solo miembros seleccionados":"Selected members only",
    "Seleccionar miembros destinatarios":"Select recipient members",
    "Elige expresamente los destinatarios antes de enviar.":"Choose the recipients before sending.",
    "No se pudo enviar:":"Could not send:",
    "La imagen debe ser PNG, JPG o WebP y pesar como máximo 5 MB.":"The image must be PNG, JPG or WebP and no larger than 5 MB.",
    "No se pudo verificar/cargar Administración:":"Could not verify/load Administration:",
    "Aquí se agruparán los ajustes del perfil, correo electrónico y seguridad de la cuenta.":"Account profile, email and security settings will be grouped here.",
    "Aquí se agruparán los ajustes del lector del Corán y del Mushaf.":"Quran reader and Mushaf settings will be grouped here.",
    "Aquí se agruparán los ajustes de los adhkar, sus contadores y el progreso.":"Adhkar, counter and progress settings will be grouped here.",
    "Las herramientas administrativas aparecerán aquí cuando estén disponibles para tu cuenta.":"Administration tools will appear here when available to your account.",
    "Aquí se mostrarán las preferencias de idioma disponibles.":"Available language preferences will appear here.",
    "Rol creado.":"Role created.",
    "Rol asignado correctamente.":"Role assigned successfully.",
    "Crear rol":"Create role",
    "Nombre del rol":"Role name",
    "Descripción (opcional)":"Description (optional)",
    "Funciones del rol":"Role responsibilities",
    "＋ Crear rol":"＋ Create role",
    "Escribe un nombre válido.":"Enter a valid name.",
    "Asignar rol a un miembro":"Assign a role to a member",
    "Miembro":"Member",
    "Rol":"Role",
    "Asignar rol":"Assign role",
    "Selecciona un miembro y un rol.":"Select a member and a role.",
    "Insignias":"Badges",
    "Gestiona roles, insignias y notificaciones de la comunidad.":"Manage community roles, badges and notifications.",
    "No se pudo crear el rol:":"Could not create role:",
    "No se pudo asignar el rol:":"Could not assign role:"
  });

  Object.assign(dictionaries.ar, {
    "Adhkar de la mañana":"أذكار الصباح",
    "Adhkar de la tarde":"أذكار المساء",
    "Adhkar generales":"أذكار عامة",
    "Después de la oración":"بعد الصلاة",
    "No se pudo cargar el índice":"تعذر تحميل الفهرس",
    "Traducción española no disponible.":"الترجمة الإسبانية غير متاحة.",
    "No se pudo cargar esta sura o su traducción.":"تعذر تحميل هذه السورة أو ترجمتها.",
    "¿Quieres contar las aleyas que has leído?":"هل تريد تسجيل عدد الآيات التي قرأتها؟",
    "Inicia sesión para guardar tu lectura en tu cuenta.":"سجّل الدخول لحفظ قراءتك في حسابك.",
    "Inicia sesión para guardar tu lectura.":"سجّل الدخول لحفظ قراءتك.",
    "No se pudo sincronizar la lectura. Comprueba tu conexión e inténtalo más tarde.":"تعذرت مزامنة القراءة. تحقق من اتصالك وحاول مرة أخرى لاحقاً.",
    "¿Reiniciar el contador de esta súplica?":"هل تريد إعادة ضبط عداد هذا الدعاء؟",
    "Brújula Qibla con indicador de la Kaaba":"بوصلة القبلة مع مؤشر الكعبة",
    "Rumbo calculado. Esperando señal del sensor.":"تم حساب الاتجاه. في انتظار إشارة المستشعر.",
    "Activa la brújula para orientar la aguja.":"فعّل البوصلة لتحديد اتجاه المؤشر.",
    "Permite el acceso a la ubicación GPS.":"اسمح بالوصول إلى موقع GPS.",
    "No se pudo obtener GPS. Comprueba la ubicación.":"تعذر تحديد موقع GPS. تحقق من إعدادات الموقع.",
    "Tiempo de espera agotado. Inténtalo de nuevo.":"انتهت مهلة الانتظار. حاول مرة أخرى.",
    "No se pudo activar la brújula.":"تعذر تشغيل البوصلة.",
    "Inicia sesión para consultar el podio.":"سجّل الدخول لعرض الترتيب.",
    "Todavía no hay registros.":"لا توجد سجلات بعد.",
    "Inicia sesión.":"يرجى تسجيل الدخول.",
    "Los miembros con rol de recitador aparecen aquí automáticamente.":"سيظهر الأعضاء الذين يحملون صفة القارئ هنا تلقائياً.",
    "⬆️ Biblioteca de audios y vídeos":"⬆️ مكتبة الصوتيات والمرئيات",
    "Título del audio o vídeo":"عنوان الصوت أو الفيديو",
    "Descripción (opcional)":"الوصف (اختياري)",
    "Título":"العنوان",
    "Descripción":"الوصف",
    "Archivo MP3 o vídeo MP4/WebM":"ملف صوتي MP3 أو فيديو MP4/WebM",
    "Todavía no hay recitadores. El administrador principal puede asignar el rol en Gestión de roles.":"لا يوجد قراء بعد. يمكن للمسؤول الرئيسي تعيين الصفة من إدارة الأدوار.",
    "Aún no hay audios ni vídeos.":"لا توجد ملفات صوتية أو مرئية بعد.",
    "El archivo supera el límite de 200 MB.":"يتجاوز حجم الملف الحد الأقصى وهو 200 ميغابايت.",
    "Archivo añadido al perfil del recitador.":"تمت إضافة الملف إلى ملف القارئ.",
    "¿Eliminar este audio o vídeo?":"هل تريد حذف هذا الصوت أو الفيديو؟",
    "Archivo huérfano en Storage":"ملف يتيم في التخزين",
    "Lectura del Corán":"قراءة القرآن",
    "Abrir clasificación completa":"فتح الترتيب الكامل",
    "Aleyas registradas como leídas.":"الآيات المسجلة كمقروءة.",
    "No se encontró la conexión de Supabase.":"لم يتم العثور على اتصال Supabase.",
    "Inicia sesión para consultar la clasificación.":"سجّل الدخول لعرض قوائم الترتيب.",
    "Cargando clasificación...":"جارٍ تحميل الترتيب...",
    "No se encontró una aleya en esa posición.":"لم يتم العثور على آية في هذا الموضع.",
    "Idioma de traducción":"لغة الترجمة",
    "Español":"الإسبانية",
    "Edición del tafsir en árabe":"نسخة التفسير باللغة العربية",
    "Página anterior":"الصفحة السابقة",
    "Página siguiente":"الصفحة التالية",
    "Preferencias de oración sincronizadas con tu cuenta.":"تمت مزامنة تفضيلات الصلاة مع حسابك.",
    "Preferencias de oración cargadas desde tu cuenta.":"تم تحميل تفضيلات الصلاة من حسابك.",
    "No se pudieron cargar las preferencias de oración.":"تعذر تحميل تفضيلات الصلاة.",
    "En iPhone, añade primero la web a la pantalla de inicio y ábrela desde su icono.":"على iPhone، أضف الموقع أولاً إلى الشاشة الرئيسية وافتحه من أيقونته.",
    "Inicia sesión antes de activar las notificaciones.":"سجّل الدخول قبل تفعيل الإشعارات.",
    "No se concedió permiso para las notificaciones.":"لم يتم منح إذن الإشعارات.",
    "La suscripción del navegador no es válida.":"اشتراك المتصفح غير صالح.",
    "¡Notificaciones activadas! Este móvil ya está registrado.":"تم تفعيل الإشعارات! تم تسجيل هذا الجهاز.",
    "Horarios y ubicación":"مواقيت الصلاة والموقع",
    "Ciudad, localización GPS y cálculo de los horarios.":"المدينة وموقع GPS وحساب مواقيت الصلاة.",
    "Avisos de oración, notificaciones y preferencias de sonido.":"تنبيهات الصلاة والإشعارات وتفضيلات الصوت.",
    "Idioma de la aplicación y preferencias lingüísticas.":"لغة التطبيق والتفضيلات اللغوية.",
    "Perfil personal, correo electrónico y seguridad.":"الملف الشخصي والبريد الإلكتروني والأمان.",
    "Preferencias de lectura, traducción, recitación y tafsir.":"تفضيلات القراءة والترجمة والتلاوة والتفسير.",
    "No se pudo verificar el acceso a Administración:":"تعذر التحقق من صلاحية الوصول إلى الإدارة:",
    "Supabase todavía no está disponible.":"خدمة Supabase غير متاحة بعد.",
    "Inicia sesión primero.":"سجّل الدخول أولاً.",
    "Esta sección está reservada a administradores.":"هذا القسم مخصص للمسؤولين.",
    "Error de administración.":"خطأ في الإدارة.",
    "Panel de administración:":"لوحة الإدارة:",
    "Título del aviso":"عنوان الإعلان",
    "La sesión ha caducado. Vuelve a iniciar sesión.":"انتهت الجلسة. يرجى تسجيل الدخول مرة أخرى.",
    "Programación guardada. El servidor la procesará cuando llegue la fecha.":"تم حفظ الجدولة. سيعالجها الخادم عند حلول الموعد.",
    "📨 Enviar notificación ahora":"📨 إرسال إشعار الآن",
    "Guardar y calcular":"حفظ وحساب",
    "Usar GPS":"استخدام GPS",
    "Estándar (Shafi'i, Maliki, Hanbali)":"المذهب الشافعي والمالكي والحنبلي",
    "Aviso 10 minutos antes":"تنبيه قبل ١٠ دقائق",
    "Aviso al entrar el horario":"تنبيه عند دخول وقت الصلاة",
    "Voz preferida para el Adhan":"الصوت المفضل للأذان",
    "Voz oficial de la mezquita":"الصوت الرسمي للمسجد",
    "Grabación autorizada 1":"التسجيل المصرح به ١",
    "Grabación autorizada 2":"التسجيل المصرح به ٢",
    "Sin audio":"بدون صوت",
    "Permitir notificaciones":"السماح بالإشعارات",
    "Mostrar texto árabe":"إظهار النص العربي",
    "Mostrar transliteración":"إظهار النقل الصوتي",
    "Mostrar traducción":"إظهار الترجمة",
    "Mostrar explicación":"إظهار الشرح",
    "Mostrar referencias":"إظهار المراجع",
    "Tamaño del texto árabe":"حجم النص العربي",
    "Selecciona el idioma de la aplicación":"اختر لغة التطبيق",
    "Subir a la biblioteca":"رفع إلى المكتبة",
    "Administrador":"المسؤول",
    "Miembro":"عضو",
    "Recitador":"قارئ",
    "Todavía no hay participantes":"لا يوجد مشاركون بعد",
    "Todavía no hay registros para este periodo.":"لا توجد سجلات لهذه الفترة بعد.",
    "Tafsir en árabe":"التفسير باللغة العربية",
    "Tafsir en español":"التفسير باللغة الإسبانية",
    "Registrar mi visita a la mezquita":"تسجيل زيارتي إلى المسجد",
    "Pulsa el botón al llegar. La ubicación solo se consulta en ese momento. Se necesita una precisión GPS de 50 metros o mejor.":"اضغط على الزر عند الوصول. يتم التحقق من موقعك في تلك اللحظة فقط. يلزم أن تكون دقة GPS خمسين متراً أو أفضل.",
    "📍 Registrar mi visita":"📍 تسجيل زيارتي",
    "🏆 Podio de asistencia":"🏆 ترتيب الحضور",
    "Periodo de clasificación":"فترة الترتيب",
    "Esta semana":"هذا الأسبوع",
    "Clasificación general":"الترتيب العام",
    "🗓️ Mis últimas visitas":"🗓️ زياراتي الأخيرة",
    "Cargando historial...":"جارٍ تحميل السجل...",
    "El historial es privado. No guardamos tu ubicación exacta ni hacemos seguimiento continuo. El registro requiere iniciar sesión.":"سجلك خاص. لا نحفظ موقعك الدقيق ولا نتتبعك باستمرار. يتطلب التسجيل تسجيل الدخول.",
    "No se encuentra la conexión con Supabase.":"لم يتم العثور على اتصال Supabase.",
    "Inicia sesión para utilizar la asistencia.":"سجّل الدخول لاستخدام خدمة الحضور.",
    "No se pudo cargar el historial.":"تعذر تحميل السجل.",
    "No se pudo registrar la visita.":"تعذر تسجيل الزيارة.",
    "Este dispositivo o navegador no permite utilizar el GPS.":"هذا الجهاز أو المتصفح لا يدعم GPS.",
    "La precisión GPS es de":"دقة GPS هي",
    "metros. Necesitamos 50 metros o menos. Inténtalo en un lugar abierto.":"متراً. نحتاج إلى دقة ٥٠ متراً أو أفضل. حاول في مكان مفتوح.",
    "Verificando que estás dentro de la zona de la mezquita...":"جارٍ التحقق من وجودك ضمن نطاق المسجد...",
    "¡Visita registrada correctamente! Distancia aproximada:":"تم تسجيل الزيارة بنجاح! المسافة التقريبية:",
    "metros.":"متراً.",
    "Has denegado el permiso de ubicación. Actívalo en los ajustes del navegador.":"لقد رفضت إذن الموقع. فعّله من إعدادات المتصفح.",
    "No se pudo determinar tu ubicación. Comprueba el GPS.":"تعذر تحديد موقعك. تحقق من GPS.",
    "Se agotó el tiempo de espera del GPS. Inténtalo de nuevo.":"انتهت مهلة GPS. حاول مرة أخرى.",
    "No se pudo obtener tu ubicación.":"تعذر الحصول على موقعك.",
    "Inicia sesión para consultar el podio de asistencia.":"سجّل الدخول لعرض ترتيب الحضور.",
    "Inicia sesión para consultar tu historial.":"سجّل الدخول لعرض سجلك.",
    "Visita GPS":"زيارة GPS",
    "visitas":"زيارات",
    "Escribe un título de entre 1 y 100 caracteres.":"اكتب عنواناً من ١ إلى ١٠٠ حرف.",
    "¿Enviar esta notificación a TODOS los miembros?":"هل تريد إرسال هذا الإشعار إلى جميع الأعضاء؟",
    "Enviando notificación…":"جارٍ إرسال الإشعار…",
    "El servidor no confirmó el envío.":"لم يؤكد الخادم عملية الإرسال.",
    "Escribe un mensaje de entre 1 y 1200 caracteres.":"اكتب رسالة من ١ إلى ١٢٠٠ حرف.",
    "Selecciona al menos un miembro.":"اختر عضواً واحداً على الأقل.",
    "Selecciona uno o varios miembros.":"اختر عضواً واحداً أو أكثر.",
    "El aviso se enviará a todos los miembros con dispositivos suscritos.":"سيتم إرسال الإشعار إلى جميع الأعضاء الذين لديهم أجهزة مشتركة.",
    "Enviar notificación":"إرسال إشعار",
    "Mensaje":"الرسالة",
    "Destinatarios":"المستلمون",
    "Todos los miembros":"جميع الأعضاء",
    "Solo miembros seleccionados":"الأعضاء المحددون فقط",
    "Seleccionar miembros destinatarios":"اختيار الأعضاء المستلمين",
    "Elige expresamente los destinatarios antes de enviar.":"اختر المستلمين قبل الإرسال.",
    "No se pudo enviar:":"تعذر الإرسال:",
    "La imagen debe ser PNG, JPG o WebP y pesar como máximo 5 MB.":"يجب أن تكون الصورة PNG أو JPG أو WebP وألا يتجاوز حجمها ٥ ميغابايت.",
    "No se pudo verificar/cargar Administración:":"تعذر التحقق من الإدارة أو تحميلها:",
    "Aquí se agruparán los ajustes del perfil, correo electrónico y seguridad de la cuenta.":"ستُجمع هنا إعدادات الملف الشخصي والبريد الإلكتروني وأمان الحساب.",
    "Aquí se agruparán los ajustes del lector del Corán y del Mushaf.":"ستُجمع هنا إعدادات قارئ القرآن والمصحف.",
    "Aquí se agruparán los ajustes de los adhkar, sus contadores y el progreso.":"ستُجمع هنا إعدادات الأذكار والعدادات والتقدم.",
    "Las herramientas administrativas aparecerán aquí cuando estén disponibles para tu cuenta.":"ستظهر أدوات الإدارة هنا عندما تكون متاحة لحسابك.",
    "Aquí se mostrarán las preferencias de idioma disponibles.":"ستظهر هنا تفضيلات اللغة المتاحة.",
    "Rol creado.":"تم إنشاء الدور.",
    "Rol asignado correctamente.":"تم تعيين الدور بنجاح.",
    "Crear rol":"إنشاء دور",
    "Nombre del rol":"اسم الدور",
    "Descripción (opcional)":"الوصف (اختياري)",
    "Funciones del rol":"مهام الدور",
    "＋ Crear rol":"＋ إنشاء دور",
    "Escribe un nombre válido.":"اكتب اسماً صالحاً.",
    "Asignar rol a un miembro":"تعيين دور لعضو",
    "Miembro":"عضو",
    "Rol":"الدور",
    "Asignar rol":"تعيين الدور",
    "Selecciona un miembro y un rol.":"اختر عضواً ودوراً.",
    "Insignias":"الشارات",
    "Gestiona roles, insignias y notificaciones de la comunidad.":"إدارة أدوار المجتمع وشاراته وإشعاراته.",
    "No se pudo crear el rol:":"تعذر إنشاء الدور:",
    "No se pudo asignar el rol:":"تعذر تعيين الدور:"
  });

  Object.assign(dictionaries.en, {
    "Avisos de la mezquita":"Mosque announcements",
    "Próximos eventos":"Upcoming events",
    "Información y comunicados oficiales de la comunidad.":"Official community information and announcements.",
    "Actividades, encuentros y acontecimientos de la mezquita.":"Mosque activities, gatherings and events.",
    "Avisos":"Announcements",
    "Comunicados de la comunidad":"Community announcements",
    "Eventos":"Events",
    "Actividades y encuentros":"Activities and gatherings",
    "Todavía no hay avisos publicados.":"There are no published announcements yet.",
    "Todavía no hay eventos próximos.":"There are no upcoming events yet.",
    "Idioma:":"Language:",
    "Hasta:":"Until:",
    "Editar":"Edit",
    "Eliminar":"Delete",
    "Crear aviso":"Create announcement",
    "Editar aviso":"Edit announcement",
    "Título del aviso":"Announcement title",
    "Escribe el aviso para la comunidad":"Write an announcement for the community",
    "Idioma":"Language",
    "Publicar aviso":"Publish announcement",
    "Guardar cambios":"Save changes",
    "Escribe el título y el contenido del aviso.":"Enter the announcement title and content.",
    "Guardando aviso...":"Saving announcement...",
    "No se pudo guardar el aviso:":"Could not save announcement:",
    "¿Eliminar este aviso?":"Delete this announcement?",
    "No se pudo eliminar:":"Could not delete:",
    "Crear evento":"Create event",
    "Editar evento":"Edit event",
    "Nombre del evento":"Event name",
    "Información del evento":"Event information",
    "Fecha y hora de inicio":"Start date and time",
    "Fecha y hora de finalización (opcional)":"End date and time (optional)",
    "Lugar":"Location",
    "Lugar del evento":"Event location",
    "Escribe el título y la fecha de inicio.":"Enter the title and start date.",
    "La fecha de finalización debe ser posterior al inicio.":"The end date must be after the start date.",
    "Guardando evento...":"Saving event...",
    "No se pudo guardar el evento:":"Could not save event:",
    "¿Eliminar este evento?":"Delete this event?",
    "No se pudo conectar con la comunidad.":"Could not connect to the community.",
    "No se pudieron cargar los avisos:":"Could not load announcements:",
    "No se pudieron cargar los eventos:":"Could not load events:",
    "← Inicio":"← Home",
    "Cancelar":"Cancel"
  });

  Object.assign(dictionaries.ar, {
    "Avisos de la mezquita":"إعلانات المسجد",
    "Próximos eventos":"الفعاليات القادمة",
    "Información y comunicados oficiales de la comunidad.":"معلومات وإعلانات المجتمع الرسمية.",
    "Actividades, encuentros y acontecimientos de la mezquita.":"أنشطة المسجد ولقاءاته ومناسباته.",
    "Avisos":"الإعلانات",
    "Comunicados de la comunidad":"إعلانات المجتمع",
    "Eventos":"الفعاليات",
    "Actividades y encuentros":"الأنشطة واللقاءات",
    "Todavía no hay avisos publicados.":"لا توجد إعلانات منشورة بعد.",
    "Todavía no hay eventos próximos.":"لا توجد فعاليات قادمة بعد.",
    "Idioma:":"اللغة:",
    "Hasta:":"حتى:",
    "Editar":"تعديل",
    "Eliminar":"حذف",
    "Crear aviso":"إنشاء إعلان",
    "Editar aviso":"تعديل الإعلان",
    "Título del aviso":"عنوان الإعلان",
    "Escribe el aviso para la comunidad":"اكتب إعلاناً للمجتمع",
    "Idioma":"اللغة",
    "Publicar aviso":"نشر الإعلان",
    "Guardar cambios":"حفظ التغييرات",
    "Escribe el título y el contenido del aviso.":"اكتب عنوان الإعلان ومحتواه.",
    "Guardando aviso...":"جارٍ حفظ الإعلان...",
    "No se pudo guardar el aviso:":"تعذر حفظ الإعلان:",
    "¿Eliminar este aviso?":"هل تريد حذف هذا الإعلان؟",
    "No se pudo eliminar:":"تعذر الحذف:",
    "Crear evento":"إنشاء فعالية",
    "Editar evento":"تعديل الفعالية",
    "Nombre del evento":"اسم الفعالية",
    "Información del evento":"معلومات الفعالية",
    "Fecha y hora de inicio":"تاريخ ووقت البداية",
    "Fecha y hora de finalización (opcional)":"تاريخ ووقت الانتهاء (اختياري)",
    "Lugar":"المكان",
    "Lugar del evento":"مكان الفعالية",
    "Escribe el título y la fecha de inicio.":"اكتب العنوان وتاريخ البداية.",
    "La fecha de finalización debe ser posterior al inicio.":"يجب أن يكون وقت الانتهاء بعد وقت البداية.",
    "Guardando evento...":"جارٍ حفظ الفعالية...",
    "No se pudo guardar el evento:":"تعذر حفظ الفعالية:",
    "¿Eliminar este evento?":"هل تريد حذف هذه الفعالية؟",
    "No se pudo conectar con la comunidad.":"تعذر الاتصال بالمجتمع.",
    "No se pudieron cargar los avisos:":"تعذر تحميل الإعلانات:",
    "No se pudieron cargar los eventos:":"تعذر تحميل الفعاليات:",
    "← Inicio":"← الرئيسية",
    "Cancelar":"إلغاء"
  });

  Object.assign(dictionaries.en, {
    "Todavía no has registrado visitas.":"You have not registered any visits yet.",
    "No se pudo verificar la sesión de asistencia:":"Could not verify the attendance session:",
    "No se pudo verificar la sesión.":"Could not verify the session.",
    "Obteniendo ubicación...":"Getting location...",
    "Comprobando tu ubicación. Espera un momento...":"Checking your location. Please wait...",
    "Enviar cambio de contraseña":"Send password reset",
    "Se ha solicitado el envío del enlace de recuperación.":"The password recovery link has been requested.",
    "Supabase no está conectado.":"Supabase is not connected.",
    "Inicia sesión para continuar.":"Sign in to continue.",
    "🛠️ Administración":"🛠️ Administration",
    "Gestiona roles, insignias y notificaciones de la comunidad.":"Manage community roles, badges and notifications.",
    "Qué reconoce esta insignia":"What this badge recognizes",
    "Fotografía de la insignia (PNG, JPG o WebP)":"Badge image (PNG, JPG or WebP)",
    "Todavía no hay roles personalizados.":"There are no custom roles yet.",
    "Guardar edición":"Save edit",
    "¿Eliminar la insignia y retirarla de todos los miembros?":"Delete the badge and remove it from all members?",
    "Todavía no hay insignias creadas.":"No badges have been created yet.",
    "Abrir el Corán y sus ajustes":"Open the Quran and its settings",
    "📅 Próximos eventos":"📅 Upcoming events",
    "No hay próximos eventos.":"There are no upcoming events.",
    "El foro está vacío. ¡Puedes iniciar la conversación!":"The forum is empty. You can start the conversation!",
    "La latitud o longitud no es válida.":"The latitude or longitude is invalid.",
    "Cargando información de la aleya…":"Loading verse information…",
    "Traducción":"Translation",
    "No hay una traducción disponible para este idioma.":"No translation is available for this language.",
    "Recitación":"Recitation",
    "No se ha podido cargar toda la información. Comprueba la conexión e inténtalo de nuevo.":"Not all information could be loaded. Check your connection and try again.",
    "No hay una edición de tafsir disponible en este idioma.":"No tafsir edition is available in this language.",
    "Páginas":"Pages",
    "Todavía no has guardado páginas.":"You have not saved any pages yet.",
    "Todavía no has guardado aleyas.":"You have not saved any verses yet.",
    "Guardar página":"Save page",
    "Guardar aleya":"Save verse",
    "Tafsir en árabe":"Tafsir in Arabic",
    "Tafsir en español":"Tafsir in Spanish",
    "No se encontró una aleya en esa posición.":"No verse was found at that position.",
    "Escribe un mensaje respetuoso para la comunidad…":"Write a respectful message to the community…",
    "Cargando publicaciones…":"Loading posts…",
    "No se pudo cargar el foro.":"Could not load the forum.",
    "Mensaje publicado.":"Message published.",
    "Publicando…":"Publishing…",
    "No se pudo publicar.":"Could not publish.",
    "¿Eliminar este mensaje?":"Delete this message?",
    "No se pudo eliminar el mensaje.":"Could not delete the message.",
    "Avisos de la mezquita":"Mosque announcements",
    "Crear rol":"Create role",
    "Nombre del rol":"Role name",
    "Ej. Responsable de actividades":"E.g. Activities coordinator",
    "Funciones del rol":"Role responsibilities",
    "＋ Crear rol":"＋ Create role",
    "Escribe un nombre válido.":"Enter a valid name.",
    "Asignar rol a un miembro":"Assign a role to a member",
    "Rol que quieres quitar":"Role to remove",
    "Quitar rol seleccionado":"Remove selected role",
    "Selecciona el miembro y el rol.":"Select the member and role.",
    "Ese miembro no tiene asignado el rol seleccionado.":"That member does not have the selected role assigned.",
    "No se pudo quitar el rol:":"Could not remove the role:",
    "Rol quitado. El miembro vuelve al rol Miembro.":"Role removed. The member is now a Member.",
    "Roles creados":"Created roles",
    "Eliminar miembro":"Delete member",
    "Eliminar cuenta del miembro":"Delete member account",
    "Selecciona un miembro.":"Select a member.",
    "¿Eliminar definitivamente la cuenta de":"Permanently delete the account of",
    "Miembro eliminado.":"Member deleted.",
    "Crear insignia con fotografía":"Create badge with photo",
    "Nombre de la insignia":"Badge name",
    "Colaborador":"Contributor",
    "Qué reconoce esta insignia":"What this badge recognizes",
    "Subir foto y crear insignia":"Upload photo and create badge",
    "Escribe el nombre y selecciona una fotografía.":"Enter a name and select a photo.",
    "Insignia creada y fotografía guardada.":"Badge created and photo saved.",
    "No se pudo crear la insignia:":"Could not create badge:",
    "Asignar o quitar insignia":"Assign or remove badge",
    "Insignia":"Badge",
    "Asignar insignia":"Assign badge",
    "Selecciona un miembro y una insignia.":"Select a member and a badge.",
    "No se pudo asignar:":"Could not assign:",
    "Insignia asignada.":"Badge assigned.",
    "Quitar insignia al miembro":"Remove badge from member",
    "No se pudo quitar:":"Could not remove:",
    "Insignia retirada.":"Badge removed.",
    "Insignias configuradas":"Configured badges",
    "Insignia actualizada.":"Badge updated.",
    "No se pudo editar la insignia:":"Could not edit badge:",
    "Eliminar insignia":"Delete badge",
    "Insignia eliminada.":"Badge deleted.",
    "Guardar programación":"Save schedule",
    "Cuentas de miembros":"Member accounts",
    "Consulta los correos y envía enlaces seguros para cambiar contraseñas.":"View email addresses and send secure password reset links.",
    "Cargar miembros":"Load members",
    "Crear notificación":"Create notification",
    "Frecuencia":"Frequency",
    "Una sola vez":"Once",
    "Diaria":"Daily",
    "Semanal":"Weekly",
    "Mensual":"Monthly",
    "Anual":"Yearly",
    "Fecha y hora de envío":"Send date and time",
    "Finalizar repetición (opcional)":"End repetition (optional)",
    "Lunes":"Monday",
    "Martes":"Tuesday",
    "Miércoles":"Wednesday",
    "Jueves":"Thursday",
    "Viernes":"Friday",
    "Sábado":"Saturday",
    "Domingo":"Sunday",
    "Actualizar historial":"Refresh history",
    "Cargando cuentas...":"Loading accounts...",
    "No se han encontrado cuentas.":"No accounts found.",
    "Cuentas:":"Accounts:",
    "Creada:":"Created:",
    "Sin correo":"No email",
    "Completa el título, el mensaje y la fecha.":"Complete the title, message and date.",
    "La fecha no es válida.":"The date is invalid.",
    "Selecciona al menos un miembro.":"Select at least one member.",
    "No se pudo crear el rol:":"Could not create the role:",
    "No se pudo asignar el rol:":"Could not assign the role:"
  });

  Object.assign(dictionaries.ar, {
    "Todavía no has registrado visitas.":"لم تسجل أي زيارات بعد.",
    "No se pudo verificar la sesión de asistencia:":"تعذر التحقق من جلسة الحضور:",
    "No se pudo verificar la sesión.":"تعذر التحقق من الجلسة.",
    "Obteniendo ubicación...":"جارٍ تحديد الموقع...",
    "Comprobando tu ubicación. Espera un momento...":"جارٍ التحقق من موقعك. يرجى الانتظار...",
    "Enviar cambio de contraseña":"إرسال رابط إعادة تعيين كلمة المرور",
    "Se ha solicitado el envío del enlace de recuperación.":"تم طلب إرسال رابط استعادة كلمة المرور.",
    "Supabase no está conectado.":"Supabase غير متصل.",
    "Inicia sesión para continuar.":"سجّل الدخول للمتابعة.",
    "🛠️ Administración":"🛠️ الإدارة",
    "Gestiona roles, insignias y notificaciones de la comunidad.":"إدارة أدوار المجتمع وشاراته وإشعاراته.",
    "Qué reconoce esta insignia":"ما الذي تمثله هذه الشارة",
    "Fotografía de la insignia (PNG, JPG o WebP)":"صورة الشارة (PNG أو JPG أو WebP)",
    "Todavía no hay roles personalizados.":"لا توجد أدوار مخصصة بعد.",
    "Guardar edición":"حفظ التعديل",
    "¿Eliminar la insignia y retirarla de todos los miembros?":"هل تريد حذف الشارة وإزالتها من جميع الأعضاء؟",
    "Todavía no hay insignias creadas.":"لم يتم إنشاء أي شارات بعد.",
    "Abrir el Corán y sus ajustes":"فتح القرآن وإعداداته",
    "📅 Próximos eventos":"📅 الفعاليات القادمة",
    "No hay próximos eventos.":"لا توجد فعاليات قادمة.",
    "El foro está vacío. ¡Puedes iniciar la conversación!":"المنتدى فارغ. يمكنك بدء المحادثة!",
    "La latitud o longitud no es válida.":"خط العرض أو خط الطول غير صالح.",
    "Cargando información de la aleya…":"جارٍ تحميل معلومات الآية…",
    "Traducción":"الترجمة",
    "No hay una traducción disponible para este idioma.":"لا توجد ترجمة متاحة لهذه اللغة.",
    "Recitación":"التلاوة",
    "No se ha podido cargar toda la información. Comprueba la conexión e inténtalo de nuevo.":"تعذر تحميل جميع المعلومات. تحقق من الاتصال وحاول مرة أخرى.",
    "No hay una edición de tafsir disponible en este idioma.":"لا توجد نسخة تفسير متاحة بهذه اللغة.",
    "Páginas":"الصفحات",
    "Todavía no has guardado páginas.":"لم تحفظ أي صفحات بعد.",
    "Todavía no has guardado aleyas.":"لم تحفظ أي آيات بعد.",
    "Guardar página":"حفظ الصفحة",
    "Guardar aleya":"حفظ الآية",
    "Tafsir en árabe":"التفسير باللغة العربية",
    "Tafsir en español":"التفسير باللغة الإسبانية",
    "No se encontró una aleya en esa posición.":"لم يتم العثور على آية في هذا الموضع.",
    "Escribe un mensaje respetuoso para la comunidad…":"اكتب رسالة محترمة للمجتمع…",
    "Cargando publicaciones…":"جارٍ تحميل المنشورات…",
    "No se pudo cargar el foro.":"تعذر تحميل المنتدى.",
    "Mensaje publicado.":"تم نشر الرسالة.",
    "Publicando…":"جارٍ النشر…",
    "No se pudo publicar.":"تعذر النشر.",
    "¿Eliminar este mensaje?":"هل تريد حذف هذه الرسالة؟",
    "No se pudo eliminar el mensaje.":"تعذر حذف الرسالة.",
    "Crear rol":"إنشاء دور",
    "Nombre del rol":"اسم الدور",
    "Ej. Responsable de actividades":"مثال: مسؤول الأنشطة",
    "Funciones del rol":"مهام الدور",
    "＋ Crear rol":"＋ إنشاء دور",
    "Escribe un nombre válido.":"اكتب اسماً صالحاً.",
    "Asignar rol a un miembro":"تعيين دور لعضو",
    "Rol que quieres quitar":"الدور الذي تريد إزالته",
    "Quitar rol seleccionado":"إزالة الدور المحدد",
    "Selecciona el miembro y el rol.":"اختر العضو والدور.",
    "Ese miembro no tiene asignado el rol seleccionado.":"هذا العضو ليس لديه الدور المحدد.",
    "No se pudo quitar el rol:":"تعذر إزالة الدور:",
    "Rol quitado. El miembro vuelve al rol Miembro.":"تمت إزالة الدور وعاد العضو إلى صفة عضو.",
    "Roles creados":"الأدوار المنشأة",
    "Eliminar miembro":"حذف عضو",
    "Eliminar cuenta del miembro":"حذف حساب العضو",
    "Selecciona un miembro.":"اختر عضواً.",
    "Miembro eliminado.":"تم حذف العضو.",
    "Crear insignia con fotografía":"إنشاء شارة مع صورة",
    "Nombre de la insignia":"اسم الشارة",
    "Colaborador":"مساهم",
    "Qué reconoce esta insignia":"ما الذي تمثله هذه الشارة",
    "Subir foto y crear insignia":"رفع الصورة وإنشاء الشارة",
    "Escribe el nombre y selecciona una fotografía.":"اكتب الاسم واختر صورة.",
    "Insignia creada y fotografía guardada.":"تم إنشاء الشارة وحفظ الصورة.",
    "No se pudo crear la insignia:":"تعذر إنشاء الشارة:",
    "Asignar o quitar insignia":"تعيين الشارة أو إزالتها",
    "Insignia":"الشارة",
    "Asignar insignia":"تعيين الشارة",
    "Selecciona un miembro y una insignia.":"اختر عضواً وشارة.",
    "No se pudo asignar:":"تعذر التعيين:",
    "Insignia asignada.":"تم تعيين الشارة.",
    "Quitar insignia al miembro":"إزالة الشارة من العضو",
    "No se pudo quitar:":"تعذرت الإزالة:",
    "Insignia retirada.":"تمت إزالة الشارة.",
    "Insignias configuradas":"الشارات المهيأة",
    "Insignia actualizada.":"تم تحديث الشارة.",
    "No se pudo editar la insignia:":"تعذر تعديل الشارة:",
    "Eliminar insignia":"حذف الشارة",
    "Insignia eliminada.":"تم حذف الشارة.",
    "Guardar programación":"حفظ الجدولة",
    "Cuentas de miembros":"حسابات الأعضاء",
    "Consulta los correos y envía enlaces seguros para cambiar contraseñas.":"اعرض عناوين البريد الإلكتروني وأرسل روابط آمنة لتغيير كلمات المرور.",
    "Cargar miembros":"تحميل الأعضاء",
    "Crear notificación":"إنشاء إشعار",
    "Frecuencia":"التكرار",
    "Una sola vez":"مرة واحدة",
    "Diaria":"يومياً",
    "Semanal":"أسبوعياً",
    "Mensual":"شهرياً",
    "Anual":"سنوياً",
    "Fecha y hora de envío":"تاريخ ووقت الإرسال",
    "Finalizar repetición (opcional)":"إنهاء التكرار (اختياري)",
    "Lunes":"الاثنين",
    "Martes":"الثلاثاء",
    "Miércoles":"الأربعاء",
    "Jueves":"الخميس",
    "Viernes":"الجمعة",
    "Sábado":"السبت",
    "Domingo":"الأحد",
    "Actualizar historial":"تحديث السجل",
    "Cargando cuentas...":"جارٍ تحميل الحسابات...",
    "No se han encontrado cuentas.":"لم يتم العثور على حسابات.",
    "Cuentas:":"الحسابات:",
    "Creada:":"تاريخ الإنشاء:",
    "Sin correo":"بدون بريد إلكتروني",
    "Completa el título, el mensaje y la fecha.":"أكمل العنوان والرسالة والتاريخ.",
    "La fecha no es válida.":"التاريخ غير صالح.",
    "Selecciona al menos un miembro.":"اختر عضواً واحداً على الأقل.",
    "No se pudo crear el rol:":"تعذر إنشاء الدور:",
    "No se pudo asignar el rol:":"تعذر تعيين الدور:"
  });

  Object.assign(dictionaries.en, {
    "¿Cuántas ayat has leído?":"How many ayahs have you read?",
    "Introduce un número entero entre 1 y 6236. No se ha registrado ninguna lectura.":"Enter a whole number between 1 and 6236. No reading has been recorded.",
    "No se pudo reproducir esta aleya.":"Could not play this verse.",
    "¿Eliminar este aviso?":"Delete this announcement?",
    "¿Eliminar este evento?":"Delete this event?",
    " Esta acción no se puede deshacer.":" This action cannot be undone.",
    "¿Eliminar definitivamente la cuenta de ":"Permanently delete the account of ",
    "¿Eliminar el rol ":"Delete the role ",
    "? Los miembros que lo tengan volverán a Miembro.":"? Members who have it will return to Member.",
    "¿Enviar esta notificación a ":"Send this notification to ",
    " miembro(s)?":" member(s)?",
    "Fotografía de":"Photo of"
  });
  Object.assign(dictionaries.ar, {
    "¿Cuántas ayat has leído?":"كم آية قرأت؟",
    "Introduce un número entero entre 1 y 6236. No se ha registrado ninguna lectura.":"أدخل رقماً صحيحاً بين ١ و٦٢٣٦. لم يتم تسجيل أي قراءة.",
    "No se pudo reproducir esta aleya.":"تعذر تشغيل هذه الآية.",
    "¿Eliminar este aviso?":"هل تريد حذف هذا الإعلان؟",
    "¿Eliminar este evento?":"هل تريد حذف هذه الفعالية؟",
    " Esta acción no se puede deshacer.":" لا يمكن التراجع عن هذا الإجراء.",
    "¿Eliminar definitivamente la cuenta de ":"هل تريد حذف حساب ",
    "¿Eliminar el rol ":"هل تريد حذف الدور ",
    "? Los miembros que lo tengan volverán a Miembro.":"؟ سيعود الأعضاء الذين يحملونه إلى صفة عضو.",
    "¿Enviar esta notificación a ":"هل تريد إرسال هذا الإشعار إلى ",
    " miembro(s)?":" أعضاء؟",
    "Fotografía de":"صورة لـ"
  });

  Object.assign(dictionaries.en, {
    "Liga Mundial Islámica":"Muslim World League",
    "Autoridad Egipcia":"Egyptian General Authority",
    "Umm al-Qura":"Umm al-Qura"
  });
  Object.assign(dictionaries.ar, {
    "Liga Mundial Islámica":"رابطة العالم الإسلامي",
    "Autoridad Egipcia":"الهيئة المصرية العامة للمساحة",
    "Umm al-Qura":"أم القرى"
  });

  Object.assign(dictionaries.en, {
    "🛠️ Administración de cuentas y avisos":"🛠️ Account and announcement administration",
    "👥 Cuentas de miembros":"👥 Member accounts",
    "🔔 Crear notificación":"🔔 Create notification",
    "Miembros seleccionados":"Selected members",
    "📋 Historial de notificaciones":"📋 Notification history"
  });
  Object.assign(dictionaries.ar, {
    "🛠️ Administración de cuentas y avisos":"🛠️ إدارة الحسابات والإعلانات",
    "👥 Cuentas de miembros":"👥 حسابات الأعضاء",
    "🔔 Crear notificación":"🔔 إنشاء إشعار",
    "Miembros seleccionados":"الأعضاء المحددون",
    "📋 Historial de notificaciones":"📋 سجل الإشعارات"
  });


  Object.assign(dictionaries.en, {
    "🕌 Destinatarios de la pregunta automática":"🕌 Automatic prayer question recipients",
    "Elige quién recibirá la pregunta que se envía 20 minutos después de cada oración. Se respetan las preferencias individuales de cada miembro.":"Choose who receives the question sent 20 minutes after each prayer. Each member's individual preferences are respected.",
    "¿Quién recibe la pregunta?":"Who receives the question?",
    "Todos los miembros":"All members",
    "Solo miembros seleccionados":"Selected members only",
    "Guardar destinatarios":"Save recipients",
    "Selecciona al menos un miembro.":"Select at least one member.",
    "La selección se ha guardado.":"The recipient selection has been saved.",
    "Guardando destinatarios…":"Saving recipients…"
  });
  Object.assign(dictionaries.ar, {
    "🕌 Destinatarios de la pregunta automática":"🕌 مستلمو سؤال الصلاة التلقائي",
    "Elige quién recibirá la pregunta que se envía 20 minutos después de cada oración. Se respetan las preferencias individuales de cada miembro.":"اختر من سيتلقى السؤال المرسل بعد ٢٠ دقيقة من كل صلاة. ستظل التفضيلات الفردية لكل عضو محترمة.",
    "¿Quién recibe la pregunta?":"من يتلقى السؤال؟",
    "Todos los miembros":"جميع الأعضاء",
    "Solo miembros seleccionados":"الأعضاء المحددون فقط",
    "Guardar destinatarios":"حفظ المستلمين",
    "Selecciona al menos un miembro.":"يرجى اختيار عضو واحد على الأقل.",
    "La selección se ha guardado.":"تم حفظ اختيار المستلمين.",
    "Guardando destinatarios…":"جارٍ حفظ المستلمين…"
  });

  function currentLang() {
    const value = localStorage.getItem(LANG_KEY);
    return ["es","en","ar"].includes(value) ? value : "es";
  }

  function translateText(value) {
    const source = String(value ?? "");
    const lang = currentLang();
    if (lang === "es") return source;
    const dict = dictionaries[lang] || {};
    if (dict[source]) return dict[source];

    const prefixes = {
      "Idioma: ": lang === "en" ? "Language: " : "اللغة: ",
      "Cuentas: ": lang === "en" ? "Accounts: " : "الحسابات: ",
      "Creada: ": lang === "en" ? "Created: " : "تاريخ الإنشاء: ",
      "Hasta: ": lang === "en" ? "Until: " : "حتى: ",
      "No se pudieron cargar los avisos:": lang === "en" ? "Could not load announcements:" : "تعذر تحميل الإعلانات:",
      "No se pudieron cargar los eventos:": lang === "en" ? "Could not load events:" : "تعذر تحميل الفعاليات:",
      "No se pudo guardar el aviso:": lang === "en" ? "Could not save announcement:" : "تعذر حفظ الإعلان:",
      "No se pudo guardar el evento:": lang === "en" ? "Could not save event:" : "تعذر حفظ الفعالية:",
      "No se pudo eliminar:": lang === "en" ? "Could not delete:" : "تعذر الحذف:",
      "No se pudo cargar el podio:": lang === "en" ? "Could not load ranking:" : "تعذر تحميل الترتيب:"
    };
    for (const [prefix, translatedPrefix] of Object.entries(prefixes)) {
      if (source.startsWith(prefix)) return translatedPrefix + source.slice(prefix.length);
    }

    let match = source.match(/^¿Confirmas registrar (\d+) aleyas leídas en tu historial y en el podio\?$/);
    if (match) return lang === "en"
      ? "Confirm recording " + match[1] + " verses read in your history and ranking?"
      : "هل تؤكد تسجيل قراءة " + match[1] + " آية في سجلك والترتيب؟";

    match = source.match(/^¿Eliminar definitivamente la cuenta de (.+)\? Esta acción no se puede deshacer\.$/);
    if (match) return lang === "en"
      ? "Permanently delete the account of " + match[1] + "? This action cannot be undone."
      : "هل تريد حذف حساب " + match[1] + " نهائياً؟ لا يمكن التراجع عن هذا الإجراء.";

    match = source.match(/^¿Eliminar el rol (.+)\? Los miembros que lo tengan volverán a Miembro\.$/);
    if (match) return lang === "en"
      ? "Delete the role " + match[1] + "? Members who have it will return to Member."
      : "هل تريد حذف الدور " + match[1] + "؟ سيعود الأعضاء الذين يحملونه إلى صفة عضو.";

    match = source.match(/^¿Enviar esta notificación a (\d+) miembro\(s\)\?$/);
    if (match) return lang === "en"
      ? "Send this notification to " + match[1] + " member(s)?"
      : "هل تريد إرسال هذا الإشعار إلى " + match[1] + " أعضاء؟";

    match = source.match(/^La precisión GPS es de (\d+) metros\. Necesitamos 50 metros o menos\. Inténtalo en un lugar abierto\.$/);
    if (match) return lang === "en"
      ? "GPS accuracy is " + match[1] + " metres. We need 50 metres or better. Try an open area."
      : "دقة GPS هي " + match[1] + " متراً. نحتاج إلى دقة ٥٠ متراً أو أفضل. حاول في مكان مفتوح.";

    match = source.match(/^¡Visita registrada correctamente! Distancia aproximada: (\d+) metros\.$/);
    if (match) return lang === "en"
      ? "Visit registered successfully! Approximate distance: " + match[1] + " metres."
      : "تم تسجيل الزيارة بنجاح! المسافة التقريبية: " + match[1] + " متراً.";

    match = source.match(/^(\d+) de 5 oraciones registradas hoy\.$/);
    if (match) return lang === "en"
      ? match[1] + " of 5 prayers recorded today."
      : "تم تسجيل " + match[1] + " من أصل ٥ صلوات اليوم.";

    match = source.match(/^(\d+) aleyas registradas en tu cuenta\.$/);
    if (match) return lang === "en"
      ? match[1] + " verses recorded in your account."
      : "تم تسجيل " + match[1] + " آية في حسابك.";

    match = source.match(/^(\d+) visitas$/);
    if (match) return lang === "en" ? match[1] + " visits" : match[1] + " زيارات";

    match = source.match(/^(\d+) repeticiones$/);
    if (match) return lang === "en" ? match[1] + " repetitions" : match[1] + " تكرارات";

    match = source.match(/^Resultado: (\d+) envíos aceptados, (\d+) fallos, (\d+) suscripciones caducadas y (\d+) dispositivos encontrados\.$/);
    if (match) return lang === "en"
      ? "Result: " + match[1] + " sends accepted, " + match[2] + " failures, " + match[3] + " expired subscriptions and " + match[4] + " devices found."
      : "النتيجة: تم قبول " + match[1] + " عملية إرسال، و" + match[2] + " إخفاقات، و" + match[3] + " اشتراكات منتهية، والعثور على " + match[4] + " أجهزة.";

    const extra = window.ALS_EXTRA_TRANSLATIONS && window.ALS_EXTRA_TRANSLATIONS[lang];
    if (extra && Object.prototype.hasOwnProperty.call(extra, source)) return extra[source];
    return source;
  }

  window.alsTranslateText = translateText;

  function translatePage() {
    const lang = currentLang();
    const dict = dictionaries[lang] || {};
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let node;

    while ((node = walker.nextNode())) {
      const parent = node.parentElement;
      if (!parent || /^(SCRIPT|STYLE|TEXTAREA)$/i.test(parent.tagName)) continue;
      if (parent.dataset.alsAutoTranslated === "1") continue;

      const previous = originals.get(node);
      const source = previous && node.nodeValue === previous.rendered
        ? previous.source : node.nodeValue;
      const key = source.trim();
      const translated = translateText(key);

      if (translated) {
        const rendered = source.replace(key, translated);
        if (node.nodeValue !== rendered) node.nodeValue = rendered;
        parent.dataset.alsDictionaryTranslated = lang;
        originals.set(node, {source, rendered});
      } else {
        if (parent.dataset.alsDictionaryTranslated === lang) delete parent.dataset.alsDictionaryTranslated;
        originals.set(node, {source, rendered:source});
      }
    }

    // Traducir también atributos de controles creados dinámicamente.
    document.querySelectorAll("[placeholder], [aria-label], [title]").forEach(element => {
      let saved = attributeOriginals.get(element);
      if (!saved) {
        saved = {};
        attributeOriginals.set(element, saved);
      }
      ["placeholder", "aria-label", "title"].forEach(attribute => {
        if (!element.hasAttribute(attribute)) return;
        const current = element.getAttribute(attribute);
        const previous = saved[attribute];
        const source = previous && current === previous.rendered
          ? previous.source : current;
        const translated = dict[source.trim()];
        if (translated) {
          // No escribir el mismo valor: el observer vigila estos atributos y
          // una escritura redundante puede volver a disparar el propio observer.
          if (current !== translated) element.setAttribute(attribute, translated);
          saved[attribute] = {source, rendered:translated};
        } else {
          saved[attribute] = {source, rendered:source};
        }
      });
    });

    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    localStorage.setItem("als_mushaf_language", lang);

    const placeholders = {
      es: ["Correo electrónico","Contraseña"],
      en: ["Email address","Password"],
      ar: ["البريد الإلكتروني","كلمة المرور"]
    };
    const values = placeholders[lang] || placeholders.es;
    const authEmail = $("auth-email");
    const authPassword = $("auth-password");
    const authEmailRegister = $("auth-email-register");
    if (authEmail && authEmail.placeholder !== values[0]) authEmail.placeholder = values[0];
    if (authPassword && authPassword.placeholder !== values[1]) authPassword.placeholder = values[1];
    if (authEmailRegister && authEmailRegister.placeholder !== values[0]) authEmailRegister.placeholder = values[0];
  }

  async function saveLanguage(lang) {
    if (!["es","en","ar"].includes(lang)) return;
    localStorage.setItem(LANG_KEY, lang);
    localStorage.setItem("als_mushaf_language", lang);
    localStorage.setItem("als_idioma", lang);
    document.querySelectorAll(".als-language").forEach(s => s.value = lang);
    translatePage();
    window.dispatchEvent(new CustomEvent("als:language-changed"));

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

  window.alsRefreshTranslations = translatePage;
  window.alsSetLanguage = saveLanguage;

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
    window.dispatchEvent(new CustomEvent("als:language-changed"));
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

    create("forum","💬 Foro de la comunidad","Publicaciones y conversación de los miembros.");
    create("reciters","🎙️ Recitadores","Los miembros con el rol de recitador aparecerán aquí.");

    addMenuItem(menu,"forum","💬","Foro de la comunidad","Conversaciones de la comunidad");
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
    observer.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:["placeholder","aria-label","title"]});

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
