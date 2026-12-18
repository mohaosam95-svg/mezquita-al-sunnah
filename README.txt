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
- Las opciones de voz de Adhan están preparadas como preferencias; todavía no se han incorporado grabaciones personalizadas de audio.
- Los contadores de Adhkar y los marcadores/preferencias del Mushaf se conservan localmente en el dispositivo; las preferencias de visualización de Adhkar se sincronizan por cuenta.
- Los trabajos cron de Push están activos, pero la última auditoría encontró cero dispositivos registrados. Por tanto, no se puede certificar todavía la entrega a móviles.

## Despliegue web

La publicación web se realiza mediante GitHub Actions y GitHub Pages desde la rama `main`. El workflow `.github/workflows/pages.yml` prepara una carpeta `dist` con los recursos de la aplicación y excluye código de servidor, migraciones, pruebas y archivos de respaldo. La URL pública depende de la configuración de Pages del repositorio.

## Estado de validación

Las comprobaciones automáticas revisan sintaxis JavaScript, estructura y flujos críticos. Eso no sustituye las pruebas visuales y funcionales en Android/iPhone, especialmente Mushaf, GPS, permisos de notificación y entrega Push con la aplicación cerrada.
