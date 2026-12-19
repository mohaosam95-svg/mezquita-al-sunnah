# Mezquita Al-Sunnah

Aplicación web progresiva (PWA) para la comunidad de la mezquita: horarios de oración, Mushaf, Adhkar y Tasbih, comunidad, asistencia y panel de administración.

## Funcionalidades principales

- Horarios de oración por ciudad/coordenadas, método de cálculo y escuela.
- Preferencias de oración y ubicación guardadas por cuenta.
- Notificaciones Web Push para avisos administrativos programados y recordatorios de oración.
- Mushaf con motor vectorial del Corán, navegación y ajustes de lectura.
- Registro de sesiones de lectura del Corán en Supabase, con fecha de Madrid e idempotencia.
- Adhkar de mañana, tarde y después de la oración, contador y preferencias de visualización por cuenta.
- Tasbih con cola local para trabajar sin conexión y sincronización de eventos con su fecha original.
- Podios alimentados por RPC de Supabase, no por datos de demostración.
- Comunidad, foro, perfiles, roles e insignias.
- Secciones de avisos y eventos conectadas a Supabase; los administradores actuales pueden crear, editar, publicar y eliminar contenido, mientras los miembros solo ven los avisos publicados y los próximos eventos.
- Interfaz traducible al español, inglés y árabe, incluidos mensajes dinámicos, formularios y estados de GPS/notificaciones.
- Asistencia GPS con validaciones de distancia, precisión y tiempo entre registros.
- La asistencia automática consulta la ubicación solo durante los 30 minutos posteriores a cada adhan, mientras la PWA está abierta y visible; reintenta errores transitorios con un máximo limitado de intentos y se detiene tras registrar la asistencia.
- Administración de miembros, roles, insignias y notificaciones.
- Sesión persistente hasta que el usuario cierre sesión desde «Mi cuenta».

## Ejecutar localmente en Termux

Desde la carpeta del proyecto:

```bash
python -m http.server 8080
```

Abre `http://localhost:8080` en el navegador. Para probar Push en un dispositivo real se necesita HTTPS; localhost solo sirve para desarrollo local.

Para ejecutar las comprobaciones del repositorio:

```bash
npm install
npm test
```

## Widgets nativos

- Android: widget de pantalla de inicio con próxima oración y horarios del día, alimentado por los horarios nativos de oración de la APK.
- iPhone: extensión WidgetKit y app host ligera preparadas en `ios/`; la app host abre la PWA oficial en Safari. La compilación para simulador se valida en GitHub Actions. Para instalarla en iPhone se necesita firma con un equipo Apple Developer.
- La PWA por sí sola no puede instalar widgets del sistema. El widget Android necesita la APK actualizada; la extensión iPhone necesita la app iOS host.

## Uso sin conexión

Después de abrir la aplicación al menos una vez con Internet, el Service Worker guarda la página y los módulos JavaScript locales para que la interfaz y las funciones locales puedan cargarse sin conexión. El Tasbih y las colas de registros conservan los eventos pendientes en el dispositivo y los sincronizan cuando vuelve la conexión.

Sin Internet no se pueden consultar datos nuevos de Supabase, actualizar los horarios desde AlAdhan, cargar perfiles/podios/eventos ni enviar o recibir notificaciones Push. La ubicación GPS y la brújula también dependen de los permisos y sensores del dispositivo.

## Supabase y funciones de servidor

El proyecto usa Supabase Auth, Postgres con RLS y Edge Functions. Las funciones desplegadas y su configuración están versionadas en `supabase/functions/` y `supabase/config.toml`.

Funciones Edge:
- `push-notifications`: envíos inmediatos y programación de avisos administrativos.
- `prayer-reminders`: recordatorios de oración procesados por cron.
- `admin-account-management`: listado administrativo y recuperación segura de contraseñas.
- `admin-delete-member`: eliminación autorizada de miembros.

Las migraciones de base de datos están en `supabase/migrations/`. Las claves privadas y secretos deben permanecer en Supabase Secrets/Vault. Nunca se debe incluir `service_role`, `VAPID_PRIVATE_KEY` ni `PUSH_CRON_SECRET` en archivos públicos o en el navegador.

## Notificaciones Push

- El usuario debe aceptar las notificaciones y registrar el dispositivo desde la aplicación.
- Android requiere un navegador compatible y permiso de notificaciones.
- En iPhone, Web Push requiere iOS/iPadOS 16.4 o posterior y la PWA instalada en la pantalla de inicio.
- La infraestructura de servidor y los cron están configurados, pero la entrega real debe verificarse registrando al menos un dispositivo.
- El catálogo de Adhan ofrece diez grabaciones externas identificadas por muazzin; el usuario puede seleccionar y escuchar la voz y guardar su preferencia. Cada fuente mantiene su atribución y licencia indicada en la aplicación.
- Los contadores de Adhkar y los marcadores/preferencias del Mushaf se conservan localmente en el dispositivo; las preferencias de visualización de Adhkar se sincronizan por cuenta.
- Los trabajos cron de Push están activos, pero la última auditoría encontró cero dispositivos registrados. Por tanto, no se puede certificar todavía la entrega a móviles.

## Despliegue web

La publicación web se realiza mediante GitHub Actions y GitHub Pages desde la rama `main`. El workflow `.github/workflows/pages.yml` prepara una carpeta `dist` con los recursos de la aplicación y excluye código de servidor, migraciones, pruebas y archivos de respaldo. La URL pública depende de la configuración de Pages del repositorio.

## Estado de validación

Las comprobaciones automáticas revisan sintaxis JavaScript, estructura y flujos críticos. Eso no sustituye las pruebas visuales y funcionales en Android/iPhone, especialmente Mushaf, GPS, permisos de notificación y entrega Push con la aplicación cerrada.


## Aplicación Android (APK directa, sin Google Play)

El proyecto incluye una aplicación Android con identificador permanente `org.alsunnah.masjid`. La aplicación abre la web oficial mediante una pestaña personalizada segura de Chrome. Esto mantiene el inicio de sesión web, Google OAuth, el Service Worker, las notificaciones y la ubicación en el navegador compatible; no se utiliza un WebView incrustado, porque Google no permite el inicio de sesión OAuth dentro de WebViews.

La web se actualiza automáticamente desde GitHub Pages. Los cambios propios de Android se distribuyen como APK desde GitHub Releases. La aplicación comprueba si hay una versión posterior al abrirse, permite descargarla y solicita a Android instalarla encima de la versión actual. Android mostrará su confirmación de instalación; no se desinstala la versión anterior.

### Firma permanente (obligatoria para actualizar sin desinstalar)

1. En Termux, instala Java si hace falta: `pkg install openjdk-17`.
2. Ejecuta `bash scripts/generate-android-signing-key.sh`.
3. Conserva el archivo `masjid-al-sunnah-release.jks` y sus contraseñas en un lugar seguro. No lo subas al repositorio ni lo compartas por chat.
4. En GitHub, abre Settings → Secrets and variables → Actions y crea estos cuatro secretos:
   - `ANDROID_KEYSTORE_BASE64`: contenido del archivo `masjid-al-sunnah-release.jks.base64`.
   - `ANDROID_KEYSTORE_PASSWORD`: contraseña del almacén.
   - `ANDROID_KEY_ALIAS`: `alsunnah-release`.
   - `ANDROID_KEY_PASSWORD`: contraseña de la clave.
5. Ejecuta el workflow «Construir APK de Masjid Al-Sunnah» en Actions. Las siguientes versiones conservarán el mismo identificador y la misma firma.

La compilación de comprobación de Android puede ejecutarse antes de añadir los secretos, pero la publicación de una APK instalable queda desactivada hasta configurar la firma. Si se pierde la clave privada o se cambia por otra, Android no aceptará la actualización sobre la instalación anterior.

**Nota de presentación:** esta primera APK abre la web en una pestaña personalizada de Chrome, por lo que se verá la barra superior del navegador. Se elige este modo deliberadamente para que el acceso con Google funcione en un navegador compatible y no dentro de un WebView bloqueado por Google. Para una experiencia TWA a pantalla completa sin esa barra, más adelante necesitaremos un dominio propio y publicar `/.well-known/assetlinks.json` en la raíz de ese dominio.
