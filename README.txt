# Mezquita Al-Sunnah — primera demo

## Contenido
- `index.html`: interfaz inicial, horarios, contador, Tasbih y pantallas de demostración.
- `manifest.json`, `sw.js`, `icon.svg`: base instalable PWA.

## Ejecutar en Termux
1. Descomprime el ZIP.
2. Entra en la carpeta `mezquita-al-sunnah`.
3. Ejecuta un servidor local, por ejemplo:
   `python -m http.server 8080`
4. Abre `http://localhost:8080` en el navegador.

Para instalar como PWA y probar el service worker se necesita servir la web por HTTPS (localhost también se considera contexto seguro en desarrollo).

## Importante: qué funciona y qué falta
- Los horarios se consultan a AlAdhan usando las coordenadas, método y escuela configurados. Revisa los resultados con el horario oficial de la mezquita antes de publicarlos.
- Tasbih y marcas de rezos se guardan localmente en el navegador.
- Los podios son datos de demostración; no son compartidos ni verifican visitas.
- Las notificaciones de esta demo usan temporizadores de página y NO son fiables con la web cerrada.
- La voz del Adhan es una preferencia visual; no se incluyen grabaciones.
- QR, cuentas, foro, perfiles, base de datos compartida, push real y administración requieren backend, autenticación, permisos y configuración adicional.
- No se debe usar el registro manual de rezos o el GPS como prueba automática de que alguien rezó en congregación.
