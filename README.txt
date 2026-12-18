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

## Despliegue web

El repositorio contiene la aplicación estática, pero no tiene un destino de hosting ni un workflow de publicación web configurado aquí. La publicación depende del proveedor donde esté alojada la web. Tras conectar ese proveedor a la rama `main`, el contenido de la raíz del repositorio debe servirse como sitio estático, sin un paso de compilación adicional.

## Estado de validación

Las comprobaciones automáticas revisan sintaxis JavaScript, estructura y flujos críticos. Eso no sustituye las pruebas visuales y funcionales en Android/iPhone, especialmente Mushaf, GPS, permisos de notificación y entrega Push con la aplicación cerrada.
