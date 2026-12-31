test("la administración carga automáticamente las cuentas y permite editar miembros normales", () => {
  const admin = read("admin-herramientas.js");
  const edge = read("supabase/functions/admin-account-management/index.ts");
  assert.match(admin, /await loadAccounts\(\);\s*\}\s*\n\s*document\.addEventListener/);
  assert.match(admin, /Actualizar lista y editar miembros/);
  assert.match(admin, /"update_member"/);
  assert.match(admin, /Guardar cambios del miembro/);
  assert.match(edge, /body\.action === "update_member"/);
  assert.match(edge, /auth\.admin\.updateUserById/);
  assert.match(edge, /targetIsRoot \|\| \(targetIsAdmin && !isRoot\)/);
});

test("el perfil del miembro muestra las insignias asignadas desde member_badges", () => {
  const directory = read("community-members.js");
  const html = read("index.html");
  const sw = read("sw.js");
  assert.match(directory, /from\("member_badges"\)\.select\("member_id,badge_id"\)/);
  assert.match(directory, /from\("community_badges"\)\.select\("id,name,description,image_url"\)/);
  assert.match(directory, /p\.badges\.forEach/);
  assert.match(directory, /badge\.image_url/);
  assert.match(html, /community-members\.js\?v=20261227-member-badges1/);
  assert.match(sw, /masjid-al-sunnah-shell-v153/);
  assert.match(sw, /community-members\.js\?v=20261227-member-badges1/);
});

import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { tmpdir } from "node:os";
import { execFileSync } from "node:child_process";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const read = path => readFileSync(join(root, path), "utf8");

test("todos los scripts locales cargados desde index.html existen y tienen sintaxis válida", () => {
  const html = read("index.html");
  const scripts = [...html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["']/gi)];
  assert.ok(scripts.length > 0, "No se encontraron scripts en index.html");
  for (const match of scripts) {
    const src = match[1];
    if (/^(https?:)?\/\//i.test(src) || src.startsWith("data:")) continue;
    const localPath = decodeURIComponent(src.split("?")[0]);
    const absolute = join(root, localPath);
    assert.ok(existsSync(absolute), `Falta el recurso local: ${localPath}`);
    execFileSync(process.execPath, ["--check", absolute], { stdio: "pipe" });
  }
});

test("los scripts JavaScript incrustados en index.html tienen sintaxis válida", () => {
  const html = read("index.html");
  const inlineScripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
    .filter(match => !/\bsrc=/i.test(match[1]))
    .filter(match => !/application\/(?:json|ld\+json)/i.test(match[1]))
    .map(match => match[2])
    .filter(code => code.trim());
  const directory = mkdtempSync(join(tmpdir(), "als-inline-"));
  try {
    inlineScripts.forEach((code, index) => {
      const path = join(directory, `inline-${index}.js`);
      writeFileSync(path, code, "utf8");
      execFileSync(process.execPath, ["--check", path], { stdio: "pipe" });
    });
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("la interfaz no conserva mensajes antiguos de demo ni funciones anunciadas como preparadas", () => {
  const html = read("index.html");
  assert.doesNotMatch(html, /En esta demo los avisos funcionan/);
  assert.doesNotMatch(html, /Este dato es privado en esta versión/);
  assert.doesNotMatch(html, /Sección preparada para lectura árabe/);
  assert.doesNotMatch(html, /Sección preparada para adhkar/);
  assert.match(html, /Este registro se sincroniza con tu cuenta/);
  assert.match(html, /Abre el Mushaf para leer el Corán/);
  assert.match(html, /Consulta los adhkar disponibles/);
});

test("la opción sin audio se respeta en avisos locales y push", () => {
  const html = read("index.html");
  const sw = read("sw.js");
  assert.match(html, /silent\s*,\s*vibrate:silent\?\[\]/);
  assert.match(sw, /silent: data\.silent === true/);
});

test("el acceso incluye Google y solo lo muestra en el formulario de inicio", () => {
  const auth = read("auth-mezquita.js");
  assert.match(auth, /id="auth-google"/);
  assert.match(auth, /signInWithOAuth\(\{[\s\S]*provider: "google"/);
  assert.match(auth, /redirectTo: oauthRedirect\(\)/);
  assert.match(auth, /\$\("auth-google"\)\.hidden = registering/);
  const html = read("index.html");
  assert.match(html, /auth-mezquita\.js\?v=20261227-remove-profile-photo1/);
});

test("los perfiles permiten edición propia, resumen al pasar y alta inicial con Google", () => {
  const auth = read("auth-mezquita.js");
  assert.match(auth, /Editar mi perfil/);
  assert.match(auth, /display_name_ar: arabicField\.value\.trim\(\)/);
  assert.match(auth, /bio: bioField\.value\.trim\(\)/);
  assert.match(auth, /member-hover-summary/);
  assert.match(auth, /completeGoogleProfileIfNeeded/);
  assert.match(auth, /Guardar y entrar/);
});

test("Mi cuenta permite cambiar o recuperar la contraseña sin mostrarla", () => {
  const auth = read("auth-mezquita.js");
  const html = read("index.html");
  assert.match(html, /settingsAccountActions/);
  assert.match(auth, /auth\.updateUser\(\{ password \}\)/);
  assert.match(auth, /resetPasswordForEmail/);
  assert.match(auth, /autocomplete="new-password"/);
});

test("el clic de una notificación permanece dentro del ámbito de la PWA", () => {
  const sw = read("sw.js");
  assert.match(sw, /event\.notification\.data\?\.url \|\| "\.\/"/);
  assert.match(sw, /requested\.pathname\.startsWith\(scope\.pathname\)/);
});

test("la política de perfiles protege al superadministrador y a otros administradores", () => {
  const policy = read("supabase/migrations/20261218105632_combine_profile_update_policies.sql");
  assert.match(policy, /private\.is_superadmin_profile\(id\)/);
  assert.match(policy, /private\.is_admin_profile\(id\)/);
  assert.match(policy, /private\.is_superadmin\(\)/);
  assert.match(policy, /for update to authenticated/i);
});

test("las Edge Functions desplegadas están versionadas y protegen los secretos", () => {
  const push = read("supabase/functions/push-notifications/index.ts");
  const account = read("supabase/functions/admin-account-management/index.ts");
  const remove = read("supabase/functions/admin-delete-member/index.ts");
  const prayer = read("supabase/functions/prayer-reminders/index.ts");
  const config = read("supabase/config.toml");
  assert.match(push, /Deno\.env\.get\("VAPID_PRIVATE_KEY"\)/);
  assert.match(push, /claim_due_admin_notifications/);
  assert.match(account, /targetIsRoot/);
  assert.match(remove, /targetIsRoot/);
  assert.match(prayer, /PUSH_CRON_SECRET/);
  assert.match(config, /\[functions\.push-notifications\][\s\S]*verify_jwt = false/);
  assert.match(config, /\[functions\.prayer-reminders\][\s\S]*verify_jwt = false/);
  assert.doesNotMatch(push, /VAPID_PRIVATE_KEY\s*=\s*["'][^"']+["']/);
});

test("README documenta Supabase, pruebas y límites de Push", () => {
  const readme = read("README.txt");
  assert.match(readme, /Supabase Auth/);
  assert.match(readme, /npm test/);
  assert.match(readme, /entrega real debe verificarse/);
  assert.doesNotMatch(readme, /primera demo/);
});

test("el push se sincroniza al iniciar sesión y se desactiva antes de cerrar", () => {
  const push = read("push-client.js");
  const auth = read("auth-mezquita.js");
  assert.match(push, /syncExistingSubscription/);
  assert.match(push, /disableAlsPushForCurrentUser/);
  assert.match(push, /\.delete\(\)/);
  assert.match(auth, /disableAlsPushForCurrentUser/);
});

test("la aplicación conserva exactamente las siete categorías de ajustes", () => {
  const source = read("ajustes-categorias-v2.js");
  const ids = [...source.matchAll(/^\s+id: "(location|alerts|language|account|admin|quran|adhkar)"/gm)]
    .map(match => match[1]);
  assert.deepEqual(ids, ["location","alerts","language","account","admin","quran","adhkar"]);
});

test("los idiomas incluyen traducciones para las funciones principales de la interfaz", () => {
  const language = read("actualizacion-integral-alsunnah.js");
  const html = read("index.html");
  for (const phrase of [
    "📿 Tasbih digital",
    "🕌 Mis rezos de hoy",
    "⚙️ Horarios y ubicación",
    "🔔 Avisos de oración",
    "👥 Comunidad y miembros",
    "Calcular desde mi ubicación",
    "Abre el Mushaf para leer el Corán",
    "Consulta los adhkar disponibles"
  ]) assert.ok(html.includes(phrase), "Falta el texto base: " + phrase);
  for (const phrase of [
    "📿 Tasbih digital",
    "🕌 Mis rezos de hoy",
    "⚙️ Horarios y ubicación",
    "🔔 Avisos de oración",
    "👥 Comunidad y miembros",
    "Calcular desde mi ubicación",
    "Abre el Mushaf para leer el Corán",
    "Consulta los adhkar disponibles"
  ]) assert.ok(language.includes(phrase), "Falta traducir: " + phrase);
  assert.match(language, /"📿 Tasbih digital":"📿 Digital Tasbih"/);
  assert.match(language, /"📿 Tasbih digital":"📿 التسبيح الرقمي"/);
});


test("los textos dinámicos de los módulos tienen traducción inglesa y árabe", () => {
  const language = read("actualizacion-integral-alsunnah.js");
  for (const phrase of [
    "Adhkar de la mañana",
    "¿Quieres contar las aleyas que has leído?",
    "Brújula Qibla con indicador de la Kaaba",
    "Todavía no hay recitadores. El administrador principal puede asignar el rol en Gestión de roles.",
    "Abrir clasificación completa",
    "Página anterior",
    "Inicia sesión antes de activar las notificaciones.",
    "Esta sección está reservada a administradores."
  ]) {
    assert.ok(language.includes('"' + phrase + '"'), "Falta la clave de traducción: " + phrase);
  }
  assert.match(language, /"Adhkar de la mañana":"Morning adhkar"/);
  assert.match(language, /"Adhkar de la mañana":"أذكار الصباح"/);
  assert.match(language, /"Página anterior":"Previous page"/);
  assert.match(language, /"Página anterior":"الصفحة السابقة"/);
});

test("el traductor no se realimenta con el MutationObserver al escribir atributos", () => {
  const language = read("actualizacion-integral-alsunnah.js");
  assert.match(language, /if \(current !== translated\) element\.setAttribute\(attribute, translated\)/);
  assert.match(language, /authEmail && authEmail\.placeholder !== values\[0\]/);
  assert.match(language, /authPassword && authPassword\.placeholder !== values\[1\]/);
  assert.match(language, /authEmailRegister && authEmailRegister\.placeholder !== values\[0\]/);
});

test("el traductor actualiza placeholder, aria-label y title de controles dinámicos", () => {
  const language = read("actualizacion-integral-alsunnah.js");
  assert.ok(language.includes('querySelectorAll("[placeholder], [aria-label], [title]")'));
  assert.ok(language.includes("attributeOriginals = new WeakMap()"));
  assert.ok(language.includes("element.setAttribute(attribute, translated)"));
});

test("el traductor admite mensajes con cantidades variables y los tres idiomas", () => {
  const language = read("actualizacion-integral-alsunnah.js");
  assert.ok(language.includes("function translateText(value)"));
  assert.ok(language.includes("window.alsTranslateText = translateText"));
  assert.ok(language.includes("GPS accuracy is "));
  assert.ok(language.includes("دقة GPS هي "));
  assert.ok(language.includes("of 5 prayers recorded today"));
  assert.ok(language.includes("تم تسجيل "));
  assert.ok(language.includes("visits"));
  assert.ok(language.includes("repetitions"));
});


test("el foro no duplica avisos ni eventos y conserva su panel al moverse de sección", () => {
  const forum = read("comunidad-foro.js");
  const language = read("actualizacion-integral-alsunnah.js");
  const html = read("index.html");
  const sw = read("sw.js");
  assert.ok(forum.includes('root.id="alsCommunityExtras"'));
  assert.ok(forum.includes("await loadForum(c,user)"));
  assert.ok(!forum.includes("async function loadAnnouncements"));
  assert.ok(!forum.includes("async function loadEvents"));
  assert.ok(language.includes('create("forum","💬 Foro de la comunidad"'));
  assert.ok(html.includes("comunidad-foro.js?v=20261220-member-titles2"));
  assert.ok(sw.includes("./comunidad-foro.js?v=20261220-member-titles2"));
  assert.match(sw, /const CACHE = "masjid-al-sunnah-shell-v[0-9]+";/);
});


test("los diálogos de confirmación usan el idioma seleccionado", () => {
  const roles = read("roles-insignias.js");
  const mushaf = read("quran-mushaf-interacciones.js");
  const forum = read("comunidad-foro.js");
  const adminPush = read("admin-envio-inmediato.js");
  const content = read("comunidad-contenido.js");
  assert.ok(roles.includes('confirm(t("¿Eliminar el rol "'));
  assert.ok(roles.includes('confirm(t("¿Eliminar definitivamente la cuenta de "'));
  assert.ok(mushaf.includes("prompt(t('¿Cuántas ayat has leído?'))"));
  assert.ok(mushaf.includes("confirm(t("));
  assert.ok(forum.includes('confirm(t("¿Eliminar este mensaje?"))'));
  assert.ok(adminPush.includes("confirm(t(confirmation))"));
  assert.ok(content.includes('confirm(t("¿Eliminar este aviso?"))'));
  assert.ok(content.includes('confirm(t("¿Eliminar este evento?"))'));
});


test("los métodos de cálculo de oración tienen traducción inglesa y árabe", () => {
  const language = read("actualizacion-integral-alsunnah.js");
  const html = read("index.html");
  assert.ok(html.includes("Liga Mundial Islámica"));
  assert.ok(language.includes('"Liga Mundial Islámica":"Muslim World League"'));
  assert.ok(language.includes('"Liga Mundial Islámica":"رابطة العالم الإسلامي"'));
  assert.ok(language.includes('"Autoridad Egipcia":"Egyptian General Authority"'));
  assert.ok(language.includes('"Autoridad Egipcia":"الهيئة المصرية العامة للمساحة"'));
});


test("el panel de administración de cuentas tiene etiquetas traducidas", () => {
  const language = read("actualizacion-integral-alsunnah.js");
  for (const phrase of [
    "🛠️ Administración de cuentas y avisos",
    "👥 Cuentas de miembros",
    "🔔 Crear notificación",
    "Miembros seleccionados",
    "📋 Historial de notificaciones"
  ]) assert.ok(language.includes('"' + phrase + '"'));
  assert.ok(language.includes('"Cuentas: ": lang === "en" ? "Accounts: "'));
  assert.ok(language.includes('"Creada: ": lang === "en" ? "Created: "'));
});


test("la preferencia de idioma se mantiene separada por cuenta", () => {
  const language = read("actualizacion-integral-alsunnah.js");
  assert.match(language, /LANG_USER_KEY/);
  assert.match(language, /storedUserId === data\.user\.id/);
  assert.match(language, /profileLanguage \|\| "es"/);
});

test("Adhkar tiene preferencias personales sincronizadas y fecha de Madrid", () => {
  const prefs = read("adhkar-preferences.js");
  const golden = read("mejoras-golden.js");
  const html = read("index.html");
  assert.match(html, /adhkar-preferences\.js/);
  assert.match(prefs, /adhkar_preferences/);
  assert.match(prefs, /show_transliteration/);
  assert.match(prefs, /als_adhkar_preferences_user_id/);
  assert.match(read("prayer-notification-settings.js"), /als_prayer_settings_user_id/);
  assert.match(golden, /timeZone: "Europe\/Madrid"/);
  assert.match(golden, /data-adhkar-part="reference"/);
});

test("el dhikr posterior a la oración mantiene el conteo de Muslim 597a", () => {
  const golden = read("mejoras-golden.js");
  assert.match(golden, /"id": "takbir-despues-salah",[\s\S]*?"goal": 33,[\s\S]*?Se recita 33 veces/);
  assert.match(golden, /"id": "tahlil-despues-salah",[\s\S]*?"goal": 1/);
  assert.match(golden, /Sahih Muslim 597a/);
});

test("no se montan lectores duplicados de Adhkar o Corán", () => {
  const integration = read("integracion-total.js");
  const golden = read("mejoras-golden.js");
  assert.match(integration, /if \(window\.__ALSUNNAH_INTEGRATION__\) return/);
  assert.match(golden, /if \(window\.ALS_MUSHAF\) return/);
});

test("el Mushaf vectorial mantiene las 604 páginas y el motor cargado", () => {
  const html = read("index.html");
  const mushaf = read("quran-mushaf.js");
  assert.match(html, /quran-vector-engine\.bundle\.js/);
  assert.match(mushaf, /TOTAL\s*=\s*604/);
  assert.match(mushaf, /ALS_QVP\.loadPage/);
});

test("el Tasbih envía la fecha original del evento offline", () => {
  const sync = read("podios-sincronizados.js");
  const migration = read("supabase/migrations/20261218104638_integral_fixes_december_2026.sql");
  assert.match(sync, /record_tasbih_event_for_date/);
  assert.match(sync, /p_activity_date:\s*event\.date\s*\|\|\s*madridDate\(\)/);
  assert.match(migration, /auth\.uid\(\)/);
  assert.match(migration, /on conflict\s*\(event_id\)\s*do nothing/i);
});

test("el contador clásico de Tasbih también sincroniza sus pulsaciones", () => {
  const sync = read("podios-sincronizados.js");
  assert.match(sync, /closest\("#countBtn, #undoBtn"\)/);
  assert.match(sync, /queueTasbih\(classicTasbih\.id === "countBtn" \? 1 : -1\)/);
});

test("guardar lectura del Corán refresca los podios", () => {
  const reader = read("quran-mushaf-interacciones.js");
  assert.match(reader, /als:quran-reading-saved/);
  assert.match(reader, /als:podiums-refresh/);
});

test("las sesiones de lectura conservan su fecha cuando se sincronizan tarde", () => {
  const reader = read("quran-mushaf-interacciones.js");
  const migration = read("supabase/migrations/20261218104638_integral_fixes_december_2026.sql");
  assert.match(reader, /record_quran_reading_session_for_date/);
  assert.match(reader, /p_recorded_at:\s*item\.recordedAt\s*\|\|\s*new Date\(\)\.toISOString\(\)/);
  assert.match(migration, /auth\.uid\(\)/);
  assert.match(migration, /on conflict\s*\(user_id\s*,\s*session_id\)\s*do nothing/i);
});

test("el registro de visitas es independiente y el ranking de asistencia permanece en Podios", () => {
  const podiums = read("podios-vistas.js");
  const visits = read("visitas-gps.js");
  const html = read("index.html");
  assert.ok(!podiums.includes("gpsAttendancePanel"));
  assert.match(podiums, /id:"attendance",title:"Asistencia a la mezquita",icon:"🕌",rpc:"get_attendance_podium"/);
  assert.match(html, /<section id="visit" class="view">/);
  assert.match(html, /data-go="visit"/);
  assert.match(visits, /getElementById\("visit"\)/);
  assert.ok(!visits.includes("gpsPodiumList"));
});

test("el clic de una notificación permanece dentro del alcance de la PWA", () => {
  const sw = read("sw.js");
  assert.match(sw, /new URL\(self\.registration\.scope\)/);
  assert.match(sw, /requested\.pathname\.startsWith\(scope\.pathname\)/);
  assert.match(sw, /key\.startsWith\("masjid-al-sunnah-shell-"\)/);
  assert.match(sw, /url\.pathname\.startsWith\(scope\.pathname\)/);
});

test("las preferencias de oración se sincronizan con Supabase", () => {
  const settings = read("prayer-notification-settings.js");
  const html = read("index.html");
  assert.match(html, /prayer-notification-settings\.js/);
  assert.match(settings, /prayer_notification_settings/);
  assert.match(settings, /onConflict: "user_id"/);
  assert.match(settings, /pre_alert/);
  assert.match(settings, /on_time_alert/);
});

test("la PWA precarga y sirve desde caché todos los módulos JavaScript locales", () => {
  const html = read("index.html");
  const sw = read("sw.js");
  const listStart = sw.indexOf("const FILES = ");
  const listEnd = sw.indexOf("];", listStart) + 1;
  assert.ok(listStart >= 0 && listEnd > listStart, "No se encontró la lista de recursos precargados");
  const precached = JSON.parse(sw.slice(sw.indexOf("[", listStart), listEnd));
  const localScripts = [...html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["']/gi)]
    .map(item => item[1])
    .filter(src => !/^(https?:)?\/\//i.test(src) && !src.startsWith("data:"));
  assert.ok(localScripts.length > 0);
  for (const src of localScripts) {
    assert.ok(precached.includes("./" + src), "Falta precargar el módulo: " + src);
  }
  assert.match(sw, /const isStaticAsset =/);
  assert.match(sw, /caches\.match\(request\)/);
  assert.match(sw, /const CACHE = "masjid-al-sunnah-shell-v[0-9]+";/);
});

test("el Service Worker incluye recepción de Web Push", () => {
  const sw = read("sw.js");
  assert.match(sw, /addEventListener\(["']push["']/);
  assert.match(sw, /showNotification/);
});


test("Administración no aparece en ajustes para miembros", () => {
  const source = read("ajustes-categorias-v2.js");
  assert.match(source, /button\.dataset\.category = category\.id/);
  assert.match(source, /if \(category\.id === "admin"\) button\.hidden = true/);
  assert.match(source, /refreshAdminVisibility/);
  assert.match(source, /adminButton\.hidden = !allowed/);
  assert.match(source, /category\.id === "admin" &&[\s\S]*?\.hidden\) return/);
});


test("Si falla la verificación de rol, el panel administrativo queda oculto", () => {
  const source = read("roles-insignias.js");
  assert.match(source, /panel\.hidden = true;[\s\S]*?panel\.replaceChildren\(\)/);
  assert.doesNotMatch(source, /panel\.hidden = false;[\s\S]*?No se pudo cargar Administración/);
});


test("Las visitas GPS concurrentes respetan el límite de dos horas", () => {
  const migration = read("supabase/migrations/20261218115302_prevent_concurrent_gps_visits.sql");
  assert.match(migration, /pg_advisory_xact_lock/);
  assert.match(migration, /hashtextextended/);
  assert.match(migration, /visited_at > now\(\) - interval '2 hours'/);
});


test("la asistencia automática por adhan solo consulta ubicación durante la ventana activa y registra una vez", () => {
  const gps = read("visitas-gps.js");
  const index = read("index.html");
  const migration = read("supabase/migrations/20261218230356_adhan_automatic_attendance.sql");
  assert.match(gps, /als_auto_adhan_attendance_v1/);
  assert.match(gps, /document\.visibilityState !== "visible"/);
  assert.match(gps, /now <= new Date\(at\.getTime\(\) \+ 30 \* 60_000\)/);
  assert.match(gps, /session_key", sessionKey/);
  assert.match(gps, /register_adhan_attendance/);
  assert.match(gps, /No volveremos a consultar tu ubicación/);
  assert.match(index, /window\.ALS_PRAYER_TIMES=\{\.\.\.prayerTimes\}/);
  assert.match(migration, /now\(\) - interval '30 minutes'/);
  assert.match(migration, /on conflict \(user_id, session_key\)/);
  assert.match(migration, /grant execute on function public\.register_adhan_attendance/);
  assert.match(gps, /const autoAttempted = new Map\(\)/);
  assert.match(gps, /AUTO_MAX_ATTEMPTS = 18/);
  assert.match(gps, /scheduleAutoRetry\(/);
  assert.match(gps, /state\.completed = true/);
  assert.match(gps, /if \(error\.code === 1\)/);
  assert.match(gps, /autoAttempted\.delete\(active\.key\)/);
});

test("Los rezos usan una cola offline única y no escriben dos veces desde la pantalla", () => {
  const sync = read("podios-sincronizados.js");
  const golden = read("mejoras-golden.js");
  assert.match(sync, /window\.queueAlsPrayerEvent/);
  assert.match(sync, /PRAYER_QUEUE/);
  assert.match(golden, /const enqueue = window\.queueAlsPrayerEvent/);
  assert.doesNotMatch(golden, /client\.rpc\("record_prayer_completion"/);
});


test("Los ajustes de Adhkar y Corán incluyen acceso a sus funciones", () => {
  const source = read("ajustes-categorias-v2.js");
  assert.match(source, /addModuleLink\(panel, "adhkar", "Abrir Adhkar"\)/);
  assert.match(source, /addModuleLink\(panel, "quran", "Abrir el Corán y sus ajustes"\)/);
});


test("GitHub Pages no publica respaldos ni módulos antiguos no cargados", () => {
  const workflow = read(".github/workflows/pages.yml");
  for (const pattern of [
    "--exclude '*antes*'",
    "--exclude '*backup*'",
    "--exclude '*bak*'",
    "--exclude '*respaldo*'",
    "--exclude '.gitignore'",
    "--exclude 'seguridad-mezquita.js'"
  ]) assert.ok(workflow.includes(pattern), "Falta exclusión pública: " + pattern);
});


test("La asistencia GPS espera una sesión antes de consultar Supabase", () => {
  const source = read("visitas-gps.js");
  assert.match(source, /async function refreshAll\(\)[\s\S]*?db\.auth\.getSession\(\)/);
  assert.match(source, /Inicia sesión para consultar tu historial/);
  assert.ok(!source.includes("async function loadPodium"));
  assert.match(source, /button\.disabled = true/);
});


test("La biblioteca reconoce el rol comunitario recitador", () => {
  const source = read("recitadores.js");
  assert.match(source, /from\("community_member_roles"\)/);
  assert.match(source, /\.in\("role_slug",\["recitador","imam","teacher"\]\)/);
  assert.match(source, /filter\(r=>r.role_slug==="recitador"\)/);
  assert.match(source, /filter\(p=>reciterIds\.has\(p\.id\)\)/);
});


test("Los permisos de administrador revalidan el rol actual y no un JWT antiguo", () => {
  const settings = read("ajustes-categorias-v2.js");
  const admin = read("admin-herramientas.js");
  const roles = read("roles-insignias.js");
  const immediate = read("admin-envio-inmediato.js");
  const reciters = read("recitadores.js");
  const sql = read("supabase/migrations/20261218120154_revalidate_admin_role_from_current_profile.sql");
  const push = read("supabase/functions/push-notifications/index.ts");
  const accounts = read("supabase/functions/admin-account-management/index.ts");
  const deletion = read("supabase/functions/admin-delete-member/index.ts");
  assert.match(settings, /includes\(profile\?\.role\)[\s\S]*?app_metadata\?\.role === "superadmin"/);
  assert.match(admin, /role === "superadmin"[\s\S]*?includes\(profileRole\)/);
  assert.match(roles, /includes\(profile\?\.role\)[\s\S]*?app_metadata\?\.role === "superadmin"/);
  assert.match(immediate, /profileAdmin[\s\S]*?rootClaim/);
  assert.match(reciters, /includes\(profile\?\.role\)\|\|appRole==="superadmin"/);
  assert.match(sql, /app_metadata.*superadmin/);
  assert.match(push, /profileAdmin[\s\S]*?rootClaim/);
  assert.match(accounts, /includes\(profileRole\)[\s\S]*?appRole === "superadmin"/);
  assert.match(deletion, /callerRole!=="admin"/);
  assert.doesNotMatch(push, /includes\(caller\.app_metadata\?\.role\)/);
  assert.doesNotMatch(sql, /app_metadata.*'admin','superadmin'/);
});


test("el superadministrador puede editar su rol comunitario sin perder el acceso raíz", () => {
  const roles = read("roles-insignias.js");
  const migration = read("supabase/migrations/20261218125434_allow_superadmin_edit_own_community_role.sql");
  assert.match(roles, /admin_set_superadmin_own_community_role/);
  assert.match(roles, /members = \[\.\.\.new Map\(\(memberResult\.data \|\| \[\]\)\.filter\(member => member\?\.id\)\.map\(member => \[member\.id, member\]\)\)\.values\(\)\]/);
  assert.match(roles, /members\.filter\(x => x\.id !== ctx\.user\.id\)/);
  assert.match(migration, /auth\.jwt\(\).*superadmin/s);
  assert.match(migration, /update public\.profiles/);
  assert.doesNotMatch(migration, /update auth\.users/i);
  assert.match(migration, /revoke all on function[\s\S]*from public, anon/i);
  assert.match(migration, /grant execute[\s\S]*to authenticated/i);
});

test("la tarjeta de cada recitador muestra su fotografía de perfil y no depende del directorio de miembros", () => {
  const source = read("recitadores.js");
  assert.match(source, /select\("id,first_name,last_name,display_name,display_name_ar,avatar_url,bio"\)/);
  assert.match(source, /avatar\.src=p\.avatar_url/);
  assert.match(source, /alsr-avatar-fallback/);
  assert.doesNotMatch(source, /querySelector\("\.member-directory"\)/);
});

test("Ajustes contiene un único formulario para crear y enviar mensajes", () => {
  const html = read("index.html");
  const sw = read("sw.js");
  const admin = read("admin-herramientas.js");
  assert.doesNotMatch(html, /admin-envio-inmediato\.js/);
  assert.doesNotMatch(sw, /admin-envio-inmediato\.js/);
  assert.equal((admin.match(/id="als-notice-title"/g) || []).length, 1);
  assert.match(admin, /id="als-send-notice-now"/);
  assert.match(admin, /als-save-notice\"\)\.click\(\)/);
  assert.match(sw, /masjid-al-sunnah-shell-v\d+/);
});


test("el género es privado, ordena el directorio y bloquea la subida de fotos femeninas en servidor", () => {
  const auth = read("auth-mezquita.js");
  const migration = read("supabase/migrations/20261218140000_member_privacy_chat_and_notifications.sql");
  assert.match(auth, /member_private_preferences/);
  assert.match(auth, /member_sort_group/);
  assert.match(auth, /profile\.gender==="female"/);
  assert.match(migration, /private\.can_upload_avatar/);
  assert.match(migration, /private\.prevent_female_avatar_change/);
  assert.match(migration, /gender = 'female'/);
});

test("el chat grupal admite audio, imágenes, stickers y actualizaciones en tiempo real", () => {
  const forum = read("comunidad-foro.js");
  const migration = read("supabase/migrations/20261218140000_member_privacy_chat_and_notifications.sql");
  const html = read("index.html");
  assert.match(forum, /MediaRecorder/);
  assert.match(forum, /message_type:type/);
  assert.match(forum, /als-stickers/);
  assert.match(forum, /postgres_changes/);
  assert.match(forum, /forum-media/);
  assert.match(forum, /window\.tus\?\.Upload/);
  assert.match(migration, /forum_posts_attachment_consistency_check/);
  assert.match(migration, /alter publication supabase_realtime add table public\.forum_posts/);
  assert.match(html, /tus-js-client@4\.3\.1/);
});

test("las publicaciones oficiales se categorizan y solo los administradores pueden publicarlas", () => {
  const content = read("comunidad-contenido.js");
  const migration = read("supabase/migrations/20261218140000_member_privacy_chat_and_notifications.sql");
  assert.match(content, /Tema de la publicación/);
  assert.match(content, /topic: topic\.value/);
  assert.match(content, /Tema: /);
  assert.match(migration, /add column if not exists topic text/);
});

test("las publicaciones, mensajes y eventos generan notificaciones y el podio mensual se programa", () => {
  const migration = read("supabase/migrations/20261218140000_member_privacy_chat_and_notifications.sql");
  assert.match(migration, /notify_new_forum_message/);
  assert.match(migration, /notify_published_announcement/);
  assert.match(migration, /notify_new_event/);
  assert.match(migration, /monthly_attendance_winners/);
  assert.match(migration, /alsunnah-monthly-attendance-winner/);
  assert.match(migration, /Europe\/Madrid/);
});

test("Google usa la URL pública exacta y conserva una redirección local de desarrollo", () => {
  const auth = read("auth-mezquita.js");
  assert.match(auth, /PUBLIC_APP_URL = "https:\/\/mohaosam95-svg\.github\.io\/mezquita-al-sunnah\//);
  assert.match(auth, /redirectTo: oauthRedirect\(\)/);
  assert.match(auth, /linkIdentity/);
});


test("la identidad Masjid Al-Sunnah usa el emblema de arcos y el selector de idioma en cabecera", () => {
  const html = read("index.html");
  const auth = read("auth-mezquita.js");
  const manifest = read("manifest.json");
  const icon = read("icon.svg");
  assert.match(html, /<h1>Masjid Al-Sunnah<\/h1>/);
  assert.match(html, /id="language" class="header-language als-language"/);
  assert.match(html, /src="logo-alsunnah\.jpg"/);
  assert.match(html, /Comprobando tu sesión/);
  assert.match(auth, /src="logo-alsunnah\.jpg"/);
  assert.match(manifest, /"name": "Masjid Al-Sunnah"/);
  assert.match(icon, /viewBox="0 0 512 512"/);
  assert.doesNotMatch(icon, /الجمعية|السنة/);
});

test("el cambio de idioma mantiene sincronizados el Mushaf y las traducciones adicionales", () => {
  const language = read("actualizacion-integral-alsunnah.js");
  const extras = read("traducciones-extra.js");
  const html = read("index.html");
  assert.match(language, /localStorage\.setItem\("als_mushaf_language", lang\)/);
  assert.match(language, /window\.alsSetLanguage = saveLanguage/);
  assert.match(extras, /window\.ALS_EXTRA_TRANSLATIONS/);
  assert.match(html, /traducciones-extra\.js/);
});

test("Adhkar presenta un elemento cada vez, admite deslizamiento y sincroniza los contadores", () => {
  const flow = read("adhkar-flow.js");
  const html = read("index.html");
  assert.match(flow, /touchstart/);
  assert.match(flow, /touchend/);
  assert.match(flow, /data-adhkar-count/);
  assert.match(flow, /from\("adhkar_progress"\)/);
  assert.match(html, /adhkar-flow\.js/);
});

test("los ajustes permiten configurar avisos individualmente y el worker los respeta", () => {
  const ui = read("prayer-options-ui.js");
  const worker = read("supabase/functions/prayer-reminders/index.ts");
  const html = read("index.html");
  assert.match(ui, /prayer_options/);
  assert.match(ui, /Fajr.*Shuruq.*Dhuhr.*Asr.*Maghrib.*Isha/);
  assert.match(worker, /prayer_options/);
  assert.match(worker, /timingKey = prayer === "Shuruq" \? "Sunrise"/);
  assert.match(worker, /prayerCopy\(prayer, alertType, language\)/);
  assert.match(worker, /prayer_reminders/);
  assert.match(html, /prayer-options-ui\.js/);
});

test("los avisos programados usan su destino, y publicaciones/eventos muestran autor y permiten abrir el elemento", () => {
  const push = read("supabase/functions/push-notifications/index.ts");
  const content = read("comunidad-contenido.js");
  const forum = read("comunidad-foro.js");
  assert.match(push, /const targetUrl = notification\.target_url \|\| "\.\/"/);
  assert.match(push, /localizedPayload\(/);
  assert.match(push, /notificationCategory\(targetUrl\)/);
  assert.match(push, /device_language/);
  assert.match(content, /author:profiles!announcements_created_by_fkey/);
  assert.match(content, /author:profiles!events_created_by_fkey/);
  assert.match(content, /data-item-id/);
  assert.match(forum, /avatar_url/);
  assert.match(forum, /article\.dataset\.itemId=post\.id/);
});

test("la retirada de Recitador acepta alias antiguos sin confundir el rol", () => {
  const roles = read("roles-insignias.js");
  const reciters = read("recitadores.js");
  assert.match(roles, /\.from\("community_member_roles"\)/);
  assert.match(roles, /filter\(x => x !== wanted\)/);
  assert.match(roles, /admin_set_member_roles/);
  assert.match(reciters, /\.in\("role_slug",\["recitador","imam","teacher"\]\)/);
});

test("la elección de género se oculta después de guardarse y el rol recitador tiene etiqueta canónica",()=>{const auth=read("auth-mezquita.js");assert.match(auth,/if \(profile\.gender === "unspecified"\)/);assert.match(auth,/profile\.gender === "male" \|\| profile\.gender === "female"/);assert.match(auth,/recitador: "Recitador"/);});
test("el podio de asistencia aplica oro, plata y bronce a los tres primeros",()=>{
  const rankings=read("podios-vistas.js");
  assert.match(rankings,/cls:"first"/);
  assert.match(rankings,/cls:"second"/);
  assert.match(rankings,/cls:"third"/);
  assert.match(rankings,/\.pv-winner\.first/);
  assert.match(rankings,/\.pv-winner\.second/);
  assert.match(rankings,/\.pv-winner\.third/);
});

test("el progreso de Adhkar se separa por categoría y día de Madrid",()=>{const flow=read("adhkar-flow.js");const renderer=read("mejoras-golden.js");const migration=read("supabase/migrations/20261218160000_adhkar_daily_progress.sql");assert.match(flow,/progress_date:progressDate/);assert.match(flow,/eq\("progress_date",today\)/);
  assert.match(flow,/localStorage\.setItem\("adhkar_count_"\+category\+\"_"/);
  assert.match(flow,/if\(!loadingProgress\)void loadProgress\(\)/);assert.match(flow,/adhkar_count_\"\+category\+\"_/);assert.match(renderer,/adhkar_count_\" \+ tab \+ \"_/);assert.match(migration,/add column if not exists progress_date date/);});

test("la pantalla inicial da la bienvenida y ofrece modo invitado de solo lectura",()=>{
  const html=read("index.html");
  const auth=read("auth-mezquita.js");
  const language=read("actualizacion-integral-alsunnah.js");
  assert.match(html,/id="home-welcome-card"/);
  assert.match(html,/As-salamu alaykum/);
  assert.match(auth,/id="auth-guest"/);
  assert.match(auth,/#als-guest-banner\[hidden\]\{display:none!important\}/);
  assert.match(auth,/als_guest_mode/);
  assert.match(auth,/window\.ALS_GUEST_MODE/);
  assert.match(auth,/applyGuestReadOnly/);
  assert.match(auth,/data-go\],#als-guest-exit,#language/);
  assert.match(language,/"Entrar como invitado · Solo lectura":"Continue as guest · Read only"/);
  assert.match(language,/"Entrar como invitado · Solo lectura":"الدخول كضيف · مشاهدة فقط"/);
});

test("el modo invitado no permite acceder a funciones privadas ni modificar datos",()=>{
  const auth=read("auth-mezquita.js");
  const html=read("index.html");
  assert.match(html,/window\.ALS_GUEST_MODE&&\["tasbih","prayers","podiums","visit","qibla","community","settings"\]/);
  assert.match(auth,/event\.stopImmediatePropagation\(\)/);
  assert.match(auth,/\["home","quran","adhkar"\]\.includes\(navigation\.dataset\.go\)/);
  assert.match(auth,/control\.disabled = true/);
  assert.match(auth,/El directorio, el foro, los avisos y los eventos están reservados a miembros registrados/);
});

test("el traductor vuelve a traducir texto dinámico y etiquetas de ajustes en los tres idiomas",()=>{
  const language=read("actualizacion-integral-alsunnah.js");
  assert.match(language,/characterData:true/);
  assert.match(language,/attributes:true,attributeFilter:\["placeholder","aria-label","title"\]/);
  for(const phrase of ["Avisos por oración","Apariencia del Mushaf","Idioma de traducción","Abrir ajustes avanzados del Mushaf"]) {
    assert.ok(language.includes('"'+phrase+'"'),"Falta traducción para "+phrase);
  }
  assert.match(language,/"Avisos por oración":"Prayer-by-prayer alerts"/);
  assert.match(language,/"Avisos por oración":"تنبيهات لكل صلاة"/);
});

test("las notificaciones guardan el idioma del dispositivo y respetan el idioma elegido por miembro",()=>{
  const preferences=read("notification-preferences.js");
  const pushClient=read("push-client.js");
  const migration=read("supabase/migrations/20261218171000_push_device_language.sql");
  const worker=read("supabase/functions/push-notifications/index.ts");
  assert.match(preferences,/language_mode/);
  assert.match(preferences,/alsNotifCustomLanguage/);
  assert.match(pushClient,/device_language: normalizedDeviceLanguage\(\)/);
  assert.match(migration,/add column if not exists device_language/);
  assert.match(worker,/GOOGLE_TRANSLATE_API_KEY/);
  assert.match(worker,/resolveLanguage\(/);
  assert.match(worker,/status: "skipped"/);
});

test("el directorio de miembros tiene un buscador instantáneo accesible",()=>{
  const search=read("member-search.js");
  const html=read("index.html");
  assert.match(html,/member-search\.js/);
  assert.match(search,/alsMemberSearchInput/);
  assert.match(search,/MutationObserver/);
  assert.match(search,/normalize\(/);
});
test("el tablón permite adjuntar imágenes optimizadas en publicaciones y eventos",()=>{
  const content=read("comunidad-contenido.js");
  const migration=read("supabase/migrations/20261218180000_community_polls_and_post_media.sql");
  assert.match(content,/uploadCommunityImage/);
  assert.match(content,/compressCommunityImage/);
  assert.match(content,/image_path/);
  assert.match(content,/als-content-media/);
  assert.match(migration,/community-media/);
  assert.match(migration,/52428800/);
});
test("el foro y el tablón incluyen votaciones configurables con votos protegidos",()=>{
  const polls=read("community-polls.js");
  const html=read("index.html");
  const sw=read("sw.js");
  const migration=read("supabase/migrations/20261218180000_community_polls_and_post_media.sql");
  assert.match(html,/community-polls\.js/);
  assert.match(sw,/community-polls\.js/);
  assert.match(polls,/cast_community_poll_vote/);
  assert.match(polls,/get_community_poll_results/);
  assert.match(polls,/allow_multiple/);
  assert.match(polls,/allow_change_vote/);
  assert.match(polls,/anonymous/);
  assert.match(migration,/get_community_poll_voters/);
  assert.match(migration,/private\.is_admin\(\)/);
});

test("el contenido dinámico del foro y tablón se traduce al idioma de la aplicación sin traducir nombres",()=>{
  const translator=read("dynamic-translation.js");
  const edge=read("supabase/functions/translate-content/index.ts");
  const forum=read("comunidad-foro.js");
  const content=read("comunidad-contenido.js");
  const html=read("index.html");
  assert.match(html,/dynamic-translation\.js/);
  assert.match(translator,/alsTranslateDynamicTexts/);
  assert.match(translator,/translate-content/);
  assert.match(edge,/GOOGLE_TRANSLATE_API_KEY/);
  assert.match(edge,/auth\.getUser/);
  assert.match(forum,/dataset\.alsTranslate="true"/);
  assert.match(content,/dataset\.alsTranslate = "true"/);
  assert.match(content,/author\.display_name/);
});

test("los ajustes dependientes solo aparecen cuando su opción principal está activa",()=>{
  const notification=read("notification-preferences.js");
  const prayer=read("prayer-options-ui.js");
  const prayerSettings=read("prayer-notification-settings.js");
  const adhkar=read("adhkar-preferences.js");
  assert.match(notification,/alsNotifCustomLanguage.*hidden/);
  assert.match(prayer,/box\.hidden=false/);
  assert.match(prayer,/after_20/);
  assert.match(prayerSettings,/node\.hidden=!active/);
  assert.match(adhkar,/sizeWrap\.hidden = prefs\.show_arabic === false/);
  assert.match(notification,/upsert\(\{user_id:data\.user\.id/);
  assert.match(notification,/use_accents:true/);
  assert.match(notification,/alsNotifAccents/);
  assert.match(notification,/Spanish accent marks/);
  const push=read("supabase/functions/push-notifications/index.ts");
  const reminders=read("supabase/functions/prayer-reminders/index.ts");
  const migration=read("supabase/migrations/20261219130000_notification_accent_preference.sql");
  assert.match(push,/applyAccentPreference/);
  assert.match(push,/pref\?\.use_accents !== false/);
  assert.match(reminders,/use_accents,prayer_reminders/);
  assert.match(reminders,/applyAccentPreference/);
  assert.match(migration,/add column if not exists use_accents boolean not null default true/);
});

test("las imágenes del foro se optimizan antes de aplicar el máximo del almacenamiento",()=>{
  const forum=read("comunidad-foro.js");
  assert.match(forum,/optimizeForumImage/);
  assert.match(forum,/createImageBitmap/);
  assert.match(forum,/canvas\.toBlob/);
  assert.match(forum,/MAX_FILE/);
});

test("los enlaces de OAuth y recuperación usan el dominio activo de la aplicación",()=>{
  const auth=read("auth-mezquita.js");
  assert.match(auth,/new URL\("\.\/", location\.href\)/);
  assert.match(auth,/emailRedirectTo: oauthRedirect\(\)/);
});

test("la configuración de notificaciones incluye ejemplos visuales en los tres idiomas",()=>{
  const preferences=read("notification-preferences.js");
  assert.match(preferences,/als-notif-preview-list/);
  assert.match(preferences,/Ejemplos visuales; no son mensajes programados/);
  assert.match(preferences,/previewPrayerTitle/);
  assert.match(preferences,/previewEventTitle/);
  assert.match(preferences,/previewForumTitle/);
  assert.match(preferences,/معاينة الإشعارات/);
});

test("las políticas de votaciones no duplican SELECT y el índice cubre user_id",()=>{
  const migration=read("supabase/migrations/20261218190000_poll_policy_and_index_cleanup.sql");
  assert.match(migration,/Admins insert poll options/);
  assert.match(migration,/Admins update poll options/);
  assert.match(migration,/Admins delete poll options/);
  assert.doesNotMatch(migration,/create policy "Admins manage poll options"/);
  assert.match(migration,/community_poll_votes_user_idx/);
  assert.match(migration,/drop index if exists public\.community_poll_votes_poll_idx/);
});

test("los interruptores de ajustes usan estilo iPhone sin alterar los selectores de idioma",()=>{
  const switches=read("settings-switches.js");
  const html=read("index.html");
  assert.match(html,/settings-switches\.js/);
  assert.match(switches,/als-ios-switch/);
  assert.match(switches,/input\.closest\("\.als-notif-switch"\)/);
  assert.match(switches,/MutationObserver/);
  assert.match(switches,/:checked/);
});


test("las preguntas, descripciones y opciones de las votaciones se traducen al idioma elegido", () => {
  const polls = read("community-polls.js");
  assert.match(polls, /questionNode\.dataset\.alsTranslate\s*=\s*"true"/);
  assert.match(polls, /descriptionNode\.dataset\.alsTranslate\s*=\s*"true"/);
  assert.match(polls, /optionText\.dataset\.alsTranslate\s*=\s*"true"/);
  assert.match(polls, /resultOption\.dataset\.alsTranslate\s*=\s*"true"/);
  assert.match(polls, /alsTranslateDynamicNodes\(card\)/);
  assert.match(polls, /voter_name/);
});


test("la identidad visual usa el emblema oficial sin texto y conserva los colores originales", () => {
  const html = read("index.html");
  const logo = read("logo-alsunnah.svg");
  const icon = read("icon.svg");
  const sw = read("sw.js");
  assert.ok(html.includes("logo-alsunnah.svg"));
  assert.ok(logo.includes("data:image/jpeg;base64,"));
  assert.ok(logo.includes('aria-label="Logotipo de Masjid Al-Sunnah"'));
  assert.ok(!logo.includes("<text"));
  assert.ok(icon.includes('viewBox="0 0 512 512"'));
  assert.ok(sw.includes("logo-alsunnah.svg"));
});


test("el creciente del emblema queda separado del arco verde", () => {
  const logo = read("logo-alsunnah.svg");
  assert.ok(logo.includes('<image x="32" y="88" width="448" height="336"'));
  assert.ok(logo.includes("data:image/jpeg;base64,"));
});


test("las estadísticas están separadas de Ajustes y el panel privado usa permisos específicos", () => {
  const html = read("index.html");
  const privateHtml = read("estadisticas-privadas.html");
  const panel = read("panel-estadisticas.js");
  const sw = read("sw.js");
  assert.doesNotMatch(html, /admin-audit-control\.js\?v=20261218-audit-control1/);
  assert.match(sw, /admin-audit-control\.js\?v=20261218-audit-control1/);
  assert.match(privateHtml, /panel-estadisticas\.js/);
  assert.match(panel, /admin_panel_access/);
  assert.match(panel, /member_access_logs/);
  assert.match(panel, /admin_notification_deliveries/);
  assert.match(panel, /Fallidos.*sin dispositivo/);
  assert.match(panel, /Aceptado.*servicio Push/);
});

test("la tabla mensual se abre desde inicio debajo de horarios, usa el mes Hijri actual y ofrece diseño y descargas",()=>{const html=read("index.html");const table=read("tabla-mensual.html");const sw=read("sw.js");const home=html.match(/<section id="home"[\s\S]*?<\/section>/)?.[0]||"";const prayers=html.match(/<section id="prayers"[\s\S]*?<\/section>/)?.[0]||"";assert.match(home,/id="monthly-table-entry"[\s\S]*?data-go="monthly"/);assert.match(home,/id="monthly-table-entry"[\s\S]*?Consulta el calendario del mes Hijri actual/);assert.doesNotMatch(prayers,/data-go="monthly"/);assert.match(html,/<section id="monthly" class="view">/);assert.match(html,/src="\.\/tabla-mensual\.html/);assert.match(html,/als-monthly-config/);assert.match(html,/resolvedOptions\(\)\.calendar/);assert.match(html,/hijriParts\.day/);assert.match(html,/hijriParts\.month/);assert.match(html,/hijriParts\.year/);assert.match(table,/id="in-mes-hijri"/);assert.match(table,/id="in-anio-hijri"/);assert.match(table,/hijriCalendarByCity/);assert.match(table,/inicializarSelectorHijri\(\);\s*generarTabla\(false\)/);assert.match(table,/id="style-option"/);assert.match(table,/id="btn-pdf"/);assert.match(table,/id="btn-png"/);assert.match(table,/id="cartel"/);assert.match(sw,/tabla-mensual\.html/);assert.doesNotMatch(table,/type="month"/);assert.doesNotMatch(table,/Volver a Masjid Al-Sunnah/);assert.doesNotMatch(table,/export-native\.bundle\.js/);assert.doesNotMatch(table,/serviceWorker\.register/);});

test("la PWA solo oculta el botón cuando el navegador confirma el modo instalado", () => {
  const html = read("index.html");
  const sw = read("sw.js");
  const install = read("pwa-install.js");
  const manifest = JSON.parse(read("manifest.json"));
  assert.match(html, /pwa-install\.js/);
  assert.match(sw, /pwa-install\.js/);
  assert.match(install, /beforeinstallprompt/);
  assert.match(install, /appinstalled/);
  assert.match(install, /display-mode: standalone/);
  assert.match(install, /navigator\.standalone === true/);
  assert.match(install, /Añadir a pantalla de inicio/);
  assert.match(install, /Safari/);
  assert.doesNotMatch(install, /als_pwa_installed_v1/);
  assert.doesNotMatch(install, /als-ios-install-confirm/);
  assert.doesNotMatch(install, /Ya la he instalado/);
  assert.ok(manifest.icons.some(icon => icon.src === "logo-alsunnah.svg" && icon.sizes === "512x512"));
  assert.ok(manifest.icons.some(icon => icon.src === "splash-icon.svg" && icon.sizes === "512x512"));
  assert.match(sw, /icon-192\.png/);
  assert.match(sw, /icon-512\.png/);
});

test("el Tasbih conserva el contador circular original y lo baja debajo de las opciones", () => {
  const html = read("index.html");
  const golden = read("mejoras-golden.js");
  assert.match(html, /class="tasbih-ring" id="countBtn"/);
  assert.match(html, /width:min\(78vw,290px,35dvh\)/);
  assert.match(html, /margin:8px auto 0/);
  assert.match(html, /body\.tasbih-active,html:has\(body\.tasbih-active\)\{overflow:hidden!important/);
  assert.match(html, /classList\.toggle\("tasbih-mode",id==="tasbih"\)/);
  assert.match(html, /id="countBtn"/);
  assert.doesNotMatch(golden, /g-bead-string|g-bead-marker/);
  assert.doesNotMatch(golden, /tasbihScreen|g-bead-string|g-bead-marker/);
});

test("el recordatorio pregunta veinte minutos después y al pulsarlo registra el rezo", () => {
  const worker = read("supabase/functions/prayer-reminders/index.ts");
  const sync = read("podios-sincronizados.js");
  const migration = read("supabase/migrations/20261218230000_prayer_after_twenty_minutes.sql");
  assert.match(worker, /after_20/);
  assert.match(worker, /prayerAt\.getTime\(\) \+ 20 \* 60_000/);
  assert.match(worker, /confirmPrayer=/);
  assert.match(sync, /confirmPrayerFromNotification/);
  assert.match(sync, /queuePrayer\(prayer, true, date\)/);
  assert.match(migration, /'after_20'/);
});

test("la pregunta automática de oración admite destinatarios globales o seleccionados solo por administradores", () => {
  const admin = read("admin-herramientas.js");
  const worker = read("supabase/functions/prayer-reminders/index.ts");
  const migration = read("supabase/migrations/20261218225433_prayer_reminder_audience_selection.sql");
  assert.match(admin, /als-prayer-audience/);
  assert.match(admin, /prayer_reminder_audience/);
  assert.match(worker, /selectedRecipients\.has\(setting\.user_id\)/);
  assert.match(worker, /audienceConfig\?\.audience === "selected"/);
  assert.match(migration, /private\.is_admin\(\)/);
  assert.match(migration, /enable row level security/i);
});

test("los eventos y sus recordatorios respetan los destinatarios seleccionados", () => {
  const content = read("comunidad-contenido.js");
  const eventMigration = read("supabase/migrations/20261218220000_event_recipient_selection.sql");
  const visibility = read("supabase/migrations/20261218223000_restrict_selected_event_visibility.sql");
  const reminder = read("supabase/migrations/20261218231000_event_reminder_recipients.sql");
  assert.match(content, /target_user_ids/);
  assert.match(content, /Solo miembros seleccionados/);
  assert.match(eventMigration, /p_target_user_ids uuid\[\]/);
  assert.match(visibility, /events readable to intended members/);
  assert.match(reminder, /target_user_ids=excluded\.target_user_ids/);
});

test("Administración conecta la eliminación segura de miembros y protege la cuenta principal", () => {
  const admin = read("admin-herramientas.js");
  const deletion = read("supabase/functions/admin-delete-member/index.ts");
  assert.match(admin, /admin-delete-member/);
  assert.match(admin, /Eliminar cuenta/);
  assert.match(admin, /targetRole !== "superadmin"/);
  assert.match(deletion, /protected_superadmin/);
  assert.match(deletion, /self_deletion_blocked/);
});

test("el Service Worker reemplaza notificaciones repetidas sin volver a avisar", () => {
  const sw = read("sw.js");
  assert.match(sw, /renotify: false/);
  assert.match(sw, /tag: data\.tag/);
});

test("el catálogo de Adhan incluye diez voces, persistencia y atribuciones", () => {
  const audio = read("adhan-audio.js");
  const html = read("index.html");
  const settings = read("prayer-notification-settings.js");
  const migration = read("supabase/migrations/20261219180000_expand_adhan_voice_catalog.sql");
  for (const voice of [
    "ahmad_alnafees", "hafiz_mustafa", "mishary_dubai", "mishary_alafasy",
    "mansour_zahrani", "ahmed_al_imadi", "majed_al_hamathani",
    "mokhtar_hadj_slimane", "nasser_al_qatami", "aaqib_azeez"
  ]) {
    assert.ok(audio.includes(voice), "Falta la voz " + voice + " en el reproductor");
    assert.ok(html.includes(voice), "Falta la voz " + voice + " en el selector");
    assert.ok(settings.includes(voice), "No se puede guardar la voz " + voice);
    assert.ok(migration.includes(voice), "La base de datos no admite " + voice);
  }
  assert.match(audio, /Ahmed al-Imadi/);
  assert.match(audio, /Majed al-Hamathani/);
  assert.match(audio, /Mokhtar Hadj Slimane/);
  assert.match(audio, /Nasser al-Qatami/);
  assert.match(audio, /Aaqib Azeez/);
  assert.match(html, /Public Domain Mark 1\.0/);
  assert.match(html, /CC BY-SA 4\.0/);
  assert.match(migration, /prayer_notification_settings_voice_check/);
  assert.match(html, /La PWA no puede reproducir automáticamente el Adhan/);
  assert.match(html, /id="previousPrayer"/);
  assert.match(html, /id="sincePrevious"/);
  assert.match(html, /sincePrevious.*dataset\.target/);
  assert.match(html, /id="activateNativeAdhan"/);
  assert.match(html, /APK Android/);
});

test("el reproductor del adhan no fuerza CORS en los audios normales y dispone de respaldo", () => {
  const audio = read("adhan-audio.js");
  assert.match(audio, /trimAudio\.crossOrigin = "anonymous"/);
  assert.match(audio, /sin análisis del silencio inicial/);
  assert.match(audio, /new Audio\(\)/);
  assert.doesNotMatch(audio, /audio\.crossOrigin = "anonymous"/);
});


test("el panel privado incluye gráficas de tráfico, horarios, páginas, tipos y errores", () => { const html=read("estadisticas-privadas.html"); const panel=read("panel-estadisticas.js"); for(const id of ["traffic-dashboard","traffic-metrics","chart-traffic","chart-hours","chart-pages","chart-event-types","chart-feature-types","chart-error-types"]) assert.match(html,new RegExp("id=\""+id+"\"")); for(const fn of ["drawLineChart","drawHorizontalBars","drawDonutChart","renderTrafficCharts"]) assert.match(panel,new RegExp(fn)); assert.match(panel,/Usuarios activos/); assert.match(panel,/Europe\/Madrid/); assert.match(panel,/Páginas distintas/); });

test("el panel privado incluye métricas y seguimiento de almacenamiento externo", () => {
  const html = read("estadisticas-privadas.html");
  const panel = read("panel-estadisticas.js");
  const migration = read("supabase/migrations/20261219190000_storage_dashboard_and_mirror_tracking.sql");
  assert.match(html, /id="storage-dashboard"/);
  assert.match(html, /storage-google-drive-1-data/);
  assert.match(html, /storage-google-drive-2-data/);
  assert.match(panel, /get_private_stats_storage_usage/);
  assert.match(panel, /external_storage_connections/);
  assert.match(panel, /storage_mirror_files/);
  assert.match(migration, /enable row level security/i);
  assert.match(migration, /private\.is_superadmin\(\)/);
  assert.match(migration, /get_private_stats_storage_usage/);
});




test("el panel trata cuatro Google Drive como un almacenamiento lógico repartido, sin duplicar archivos", () => {
  const html = read("estadisticas-privadas.html");
  const panel = read("panel-estadisticas.js");
  const migration = read("supabase/migrations/20261219210000_four_drive_storage_pool.sql");
  for (let i=1;i<=4;i++) assert.match(html,new RegExp("Google Drive "+i));
  assert.match(html,/conjunto lógico de almacenamiento/);
  assert.match(panel,/google_drive_1/);
  assert.match(panel,/google_drive_4/);
  assert.match(panel,/Capacidad conjunta conocida/);
  assert.match(panel,/Espacio libre conjunto/);
  assert.match(panel,/assigned_provider/);
  assert.match(panel,/Cada archivo se asigna a una sola cuenta/);
  assert.match(migration,/google_drive_4/);
  assert.match(migration,/assigned_provider/);
});

test("el registro de errores distingue recursos reales y el checklist de rezos tolera elementos ausentes", () => {
  const html = read("index.html");
  assert.match(html, /target instanceof HTMLImageElement/);
  assert.match(html, /target instanceof HTMLScriptElement/);
  assert.match(html, /target instanceof HTMLLinkElement/);
  assert.match(html, /if\(!list\|\|!progress\|\|!summary\)return/);
  assert.match(html, /list\.replaceChildren\(\)/);
  assert.match(read("sw.js"), /masjid-al-sunnah-shell-v153/);
});

test("la tabla de sesiones del Corán concede SELECT al rol authenticated y conserva RLS", () => {
  const migration = read("supabase/migrations/20261219170000_grant_authenticated_read_quran_reading_sessions.sql");
  assert.match(migration, /grant select on table public\.quran_reading_sessions to authenticated/i);
});

test("la interfaz árabe usa traducción automática, dirección RTL y color legible para el contador anterior", () => {
  const html = read("index.html");
  const dynamic = read("dynamic-translation.js");
  const language = read("actualizacion-integral-alsunnah.js");
  assert.match(html, /#sincePrevious\{color:#f8e6a8/);
  assert.match(html, /html\[dir="rtl"\] body\{direction:rtl/);
  assert.match(dynamic, /functions\.invoke\("translate-content"/);
  assert.match(dynamic, /scanTextNodes/);
  assert.match(language, /new CustomEvent\("als:language-changed"\)/);
});

test("el asistente inicial guía permisos y permite reabrirlos sin solicitar permisos automáticamente", () => {
  const setup = read("first-run-setup.js");
  const push = read("push-client.js");
  const gps = read("visitas-gps.js");
  assert.match(setup, /activateAlsPush/);
  assert.match(setup, /alsRequestLocationPermission/);
  assert.match(setup, /Revisar permisos y configuración inicial/);
  assert.match(push, /Notification\.permission === "granted"/);
  assert.match(push, /window\.activateAlsPush = activatePush/);
  assert.match(gps, /als_location_permission_guided_v1/);
});

test("los administradores pueden crear cuentas y editar perfiles sin poder modificar la cuenta root", () => {
  const ui = read("admin-herramientas.js");
  const edge = read("supabase/functions/admin-account-management/index.ts");
  assert.match(ui, /als-create-member-form/);
  assert.match(ui, /update_member/);
  assert.match(edge, /body\.action === "create_user"/);
  assert.match(edge, /body\.action === "update_member"/);
  assert.match(edge, /email_confirm: true/);
  assert.match(edge, /targetIsRoot/);
  assert.match(edge, /password\.length < 10/);
});

test("los miembros imam y profesor reciben tratamientos respetuosos en español y árabe", () => {
  const auth = read("auth-mezquita.js");
  assert.match(auth, /"Sr\. "/);
  assert.match(auth, /"الإمام "/);
  assert.match(auth, /"الأستاذ "/);
  assert.match(auth, /community_member_roles/);
});

test("la PWA mantiene todos sus scripts locales precargados y los iconos para Android e iPhone", () => {
  const html = read("index.html");
  const sw = read("sw.js");
  const manifest = JSON.parse(read("manifest.json"));
  const files = JSON.parse(sw.slice(sw.indexOf("[", sw.indexOf("const FILES = ")), sw.indexOf("];", sw.indexOf("const FILES = ")) + 1));
  const scripts = [...html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["']/gi)]
    .map(item => item[1])
    .filter(src => !/^(https?:)?\/\//i.test(src) && !src.startsWith("data:"));
  for (const src of scripts) assert.ok(files.includes("./" + src), "Falta precargar: " + src);
  assert.ok(manifest.icons.some(icon => icon.src === "logo-alsunnah.svg" && icon.sizes === "512x512"));
  assert.ok(manifest.icons.some(icon => icon.src === "splash-icon.svg" && icon.sizes === "512x512"));
  assert.ok(manifest.icons.some(icon => icon.src === "logo-alsunnah.jpg"));
  assert.match(html, /apple-touch-icon" href="logo-alsunnah\.jpg"/);
});

test("la RPC de asistencia GPS solo puede ejecutarse con sesión autenticada", () => {
  const migration = read("supabase/migrations/20261220120000_restrict_adhan_attendance_rpc.sql");
  assert.match(migration, /revoke all .* from public, anon/i);
  assert.match(migration, /to authenticated/i);
});

test("los tratamientos de imam y profesor se aplican también a autores de avisos, eventos y chat", () => {
  const content = read("comunidad-contenido.js");
  const forum = read("comunidad-foro.js");
  assert.match(content, /attachMemberTitles/);
  assert.match(content, /Sr\. /);
  assert.match(content, /الإمام /);
  assert.match(content, /الأستاذ /);
  assert.match(forum, /community_member_roles/);
  assert.match(forum, /Sr\. /);
  assert.match(forum, /الإمام /);
  assert.match(forum, /الأستاذ /);
});

test("los podios muestran el tratamiento correcto para imames y profesores", () => {
  const podium = read("podios-vistas.js");
  assert.match(podium, /baseNameOf/);
  assert.match(podium, /community_member_roles/);
  assert.match(podium, /الإمام /);
  assert.match(podium, /الأستاذ /);
  assert.match(podium, /Sr\. /);
});

test("los textos nuevos de permisos y administración tienen traducción árabe e inglesa fija", () => {
  const translations = read("traducciones-extra.js");
  for (const phrase of ["Crear cuenta","Activar notificaciones","Finalizar configuración","Revisar permisos y configuración inicial","Imam","Profesor"]) {
    assert.ok(translations.includes('"' + phrase + '"'));
  }
  assert.match(translations, /"Crear cuenta":"إنشاء حساب"/);
  assert.match(translations, /"Activar notificaciones":"تفعيل الإشعارات"/);
  assert.match(translations, /"Create account"/);
});

test("los nombres árabes de miembros se excluyen del traductor automático", () => {
  const auth = read("auth-mezquita.js");
  const reciters = read("recitadores.js");
  const content = read("comunidad-contenido.js");
  const forum = read("comunidad-foro.js");
  assert.match(auth, /arabic-text/);
  assert.match(reciters, /arabic-text/);
  assert.match(content, /arabic-text/);
  assert.match(forum, /arabic-text/);
});


test("la portada muestra la fecha Umm al-Qura en español y no permite traducir el nombre del mes", () => {
  const html = read("index.html");
  assert.match(html, /en-u-ca-islamic-umalqura-nu-latn/);
  assert.match(html, /month:"numeric"/);
  assert.match(html, /hijriMonthNumber-1/);
  assert.match(html, /hijriMonths=\["muharram","safar","rabi al-awwal"/);
  assert.match(html, /todayText"\)\.dataset\.noTranslate="true"/);
  assert.match(html, /id="todayText" data-no-translate="true"/);
});

test("el directorio de miembros muestra fichas y permite ampliar sus fotografías", () => {
  const html = read("index.html");
  const directory = read("community-members.js");
  const sw = read("sw.js");
  assert.match(html, /id="alsMemberDirectorySearch"/);
  assert.match(html, /class="member-directory"/);
  assert.match(html, /community-members\.js\?v=20261227-member-badges1/);
  assert.match(directory, /from\("profiles"\)\.select\("id,first_name,last_name,display_name,display_name_ar,bio,avatar_url,role,created_at"\)/);
  assert.match(directory, /window\.openAlsMemberProfile=openProfile/);
  assert.match(directory, /alsMemberPhotoLightbox/);
  assert.match(sw, /community-members\.js\?v=20261227-member-badges1/);
  assert.match(read("auth-mezquita.js"), /member-edit-form:not\(\[hidden\]\)/);
  assert.match(read("auth-mezquita.js"), /function memberRoleLabels\(profile/);
  assert.match(directory, /if \(window\.__ALS_AUTH_MEMBER_DIRECTORY__\) return/);
  assert.match(read("member-search.js"), /section\.querySelector\("#alsMemberDirectorySearch"\)/);
});

test("las filas de ranking abren la ficha del miembro seleccionado", () => {
  const podiums = read("podios-vistas.js");
  assert.match(podiums, /window\.openAlsMemberProfile\(member\.id\)/);
  assert.match(podiums, /window\.openAlsMemberProfile\(item\.member\.id\)/);
  assert.match(podiums, /row\.setAttribute\("role","button"\)/);
});

test("la edición de miembros recupera nombres antiguos y crea el perfil si faltaba", () => {
  const admin = read("admin-herramientas.js");
  const edge = read("supabase/functions/admin-account-management/index.ts");
  assert.match(admin, /legacyNameParts = String\(user\.display_name/);
  assert.match(edge, /profile\.display_name \|\| user\.user_metadata\?\.full_name/);
  assert.match(edge, /targetProfile\?\.first_name \?\? legacyNameParts\[0\]/);
  assert.match(edge, /\.upsert\(\{ id: userId, \.\.\.profilePatch \}, \{ onConflict: "id" \}\)/);
  assert.match(edge, /targetIsRoot \|\| \(targetIsAdmin && !isRoot\)/);
});

test("Tasbih adapta el tamaño del contador al viewport y a la orientación", () => {
  const html = read("index.html");
  assert.match(html, /width:min\(72vw,32dvh,270px\)/);
  assert.match(html, /@media\(orientation:landscape\)/);
  assert.match(html, /max-height:calc\(100dvh - 66px - env\(safe-area-inset-bottom\)\)/);
});


test("Push guía al usuario cuando Chrome bloquea el permiso y permite reintentar al regresar", () => {
  const push = read("push-client.js");
  const setup = read("first-run-setup.js");
  const html = read("index.html");
  const sw = read("sw.js");
  assert.match(push, /Notification\.permission === "denied"/);
  assert.match(push, /Configuración de sitios → Notificaciones/);
  assert.match(push, /visibilitychange/);
  assert.match(push, /Finalizar activación de notificaciones/);
  assert.match(setup, /He permitido el permiso — Reintentar/);
  assert.match(html, /push-client\.js\?v=20261220-push-guided3/);
  assert.match(html, /first-run-setup\.js\?v=20261220-guided3/);
  assert.match(sw, /masjid-al-sunnah-shell-v153/);
  assert.match(sw, /push-client\.js\?v=20261220-push-guided3/);
});


test("la publicación web excluye los proyectos nativos Android e iOS", () => {
  const workflow = read(".github/workflows/pages.yml");
  assert.match(workflow, /--exclude 'android\/'/);
  assert.match(workflow, /--exclude 'ios\/'/);
});


test("las tarjetas de miembros abren un perfil completo con insignias y no un resumen flotante", () => {
  const auth = read("auth-mezquita.js");
  assert.match(auth, /showMemberDetail\(profile\)/);
  assert.match(auth, /als-member-detail-badges/);
  assert.match(auth, /member_badges/);
  assert.doesNotMatch(auth, /card\.classList\.toggle\("show-member-summary"\)/);
});

test("las insignias generan reconocimientos pendientes privados y persistentes", () => {
  const auth = read("auth-mezquita.js");
  const admin = read("roles-insignias.js");
  const migration = read("supabase/migrations/20261227114726_member_badge_celebrations.sql");
  assert.match(auth, /showPendingBadgeCelebrations/);
  assert.match(auth, /seen_at/);
  assert.match(admin, /member_badge_celebrations/);
  assert.match(migration, /Members read own badge celebrations/);
  assert.match(migration, /Admins create badge celebrations/);
  assert.match(migration, /Members acknowledge own badge celebrations/);
});


test("el apartado de recitadores no duplica el encabezado ni contiene gestión de roles", () => {
  const reciters = read("recitadores.js");
  const layout = read("actualizacion-integral-alsunnah.js");
  assert.match(reciters, /alsrAssignPanel/);
  assert.match(reciters, /assignMedia\(ctx,e\)/);
  assert.match(reciters, /Subir y asignar al recitador/);
  assert.doesNotMatch(reciters, /Gestionar roles|alsrRolesPanel|loadRoles\(ctx\)/);
  assert.match(layout, /id === "reciters"\) section\.append\(back\)/);
});

test("solo administradores pueden subir y reasignar recitaciones y las tarjetas permiten reproducirlas", () => {
  const reciters = read("recitadores.js");
  assert.match(reciters, /if\(!ctx\.admin\).*Solo los administradores pueden subir/s);
  assert.match(reciters, /if\(!ctx\.admin\).*Solo los administradores pueden asignar/s);
  assert.match(reciters, /storage\.from\(bucket\)\.getPublicUrl/);
  assert.match(reciters, /a\.controls=true/);
  assert.match(reciters, /reciter_media"\)\.update\(\{reciter_id:reciterId\}\)/);
});


test("el directorio principal recarga todas las insignias cuando Administración asigna otra", () => {
  const auth = read("auth-mezquita.js");
  const admin = read("roles-insignias.js");
  const html = read("index.html");
  const sw = read("sw.js");
  assert.match(admin, /new CustomEvent\("als:member-badges-changed"\)/);
  assert.match(auth, /document\.addEventListener\("als:member-badges-changed"/);
  assert.match(auth, /void loadCommunity\(\)/);
  assert.match(auth, /badgesByMember\.get\(member\.id\)\|\|\[\]/);
  assert.match(html, /auth-mezquita\.js\?v=20261227-remove-profile-photo1/);
  assert.match(sw, /masjid-al-sunnah-shell-v153/);
});


test("las tarjetas muestran todos los roles comunitarios y el rol administrativo sin ocultarlos", () => {
  const auth = read("auth-mezquita.js");
  const admin = read("roles-insignias.js");
  const html = read("index.html");
  const sw = read("sw.js");
  assert.match(auth, /function memberRoleLabels\(profile/);
  assert.match(auth, /memberRoleLabels\(profile, superadmin\)\.forEach/);
  assert.match(auth, /roleWrap\.className = "member-role-list"/);
  assert.match(auth, /chip\.className = "member-role"/);
  assert.doesNotMatch(auth, /roleWrap\.className = "member-role member-role-list"/);
  assert.match(auth, /\.member-role-list\s*\{display:flex;flex-wrap:wrap/);
  assert.match(auth, /als:member-roles-changed/);
  assert.match(admin, /als:member-roles-changed/);
  assert.match(html, /auth-mezquita\.js\?v=20261227-remove-profile-photo1/);
  assert.match(sw, /masjid-al-sunnah-shell-v153/);
});

test("cada insignia del perfil abre su imagen ampliada y su descripción", () => {
  const auth = read("auth-mezquita.js");
  assert.match(auth, /aria-label", own \? "Previsualizar mi perfil"/);
  assert.match(auth, /showMemberDetail\(profile\)/);
  assert.match(auth, /event\.target\.closest\("button,a,input,select,textarea,form"\)/);
  assert.match(auth, /function showBadgeDetail\(badge\)/);
  assert.match(auth, /als-badge-detail-card img/);
  assert.match(auth, /badge\.description\|\|"Esta insignia no tiene descripción\."/);
  assert.match(auth, /item\.addEventListener\("click",\(\)=>showBadgeDetail\(b\)\)/);
});


test("el propietario puede quitar su fotografía y dejar su perfil sin imagen", () => {
  const auth = read("auth-mezquita.js");
  const html = read("index.html");
  const sw = read("sw.js");
  assert.match(auth, /Quitar fotografía/);
  assert.match(auth, /Quitar mi fotografía de perfil/);
  assert.match(auth, /update\(\{ avatar_url: null, updated_at:/);
  assert.match(auth, /await loadCommunity\(\);[\s\S]*profile\.avatar_url = null|profile\.avatar_url = null[\s\S]*await loadCommunity\(\)/);
  assert.match(html, /auth-mezquita\.js\?v=20261227-remove-profile-photo1/);
  assert.match(sw, /masjid-al-sunnah-shell-v153/);
  assert.match(sw, /auth-mezquita\.js\?v=20261227-remove-profile-photo1/);
});


test("Administración evita inicializar dos veces el panel de roles e insignias", () => {
  const source = read("roles-insignias.js");
  assert.match(source, /__ALS_ROLES_ADMIN_INIT_PROMISE__/);
  assert.match(source, /async function initAdminOnce\(\)/);
  assert.match(source, /if \(window\.__ALS_ROLES_ADMIN_INIT_PROMISE__\) return window\.__ALS_ROLES_ADMIN_INIT_PROMISE__/);
});

test("Administración evita inicializaciones simultáneas y miembros duplicados en sus listas", () => {
  const admin = read("admin-herramientas.js");
  const roles = read("roles-insignias.js");
  const html = read("index.html");
  const sw = read("sw.js");
  assert.match(admin, /__ALS_ADMIN_TOOLS_INIT_PROMISE__/);
  assert.match(admin, /new Map\(rawUsers\.filter\(user => user\?\.id\)\.map\(user => \[user\.id, user\]\)\)/);
  assert.match(admin, /uniqueMembers\.forEach\(member => \{/);
  assert.match(roles, /members = \[\.\.\.new Map\(\(memberResult\.data \|\| \[\]\)\.filter\(member => member\?\.id\)\.map\(member => \[member\.id, member\]\)\)\.values\(\)\]/);
  assert.match(html, /admin-herramientas\.js\?v=20261227-dedupe-members1/);
  assert.match(html, /roles-insignias\.js\?v=20261227-dedupe-members1/);
  assert.match(sw, /masjid-al-sunnah-shell-v153/);
});
