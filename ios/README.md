# Widget nativo de iPhone

Este directorio contiene el código fuente del widget WidgetKit de próxima oración para iOS 17 o posterior.

## Integración pendiente obligatoria

El repositorio todavía no contiene un proyecto Xcode ni una aplicación host iOS. WidgetKit no puede instalarse ni publicarse como extensión independiente: Apple exige una app host con un target de extensión de widget. Por tanto, estos archivos son el módulo fuente preparado, no una app iOS compilada ni un widget instalable.

Para integrarlo en Xcode:
1. Crear/abrir el proyecto iOS host de Masjid Al-Sunnah.
2. Añadir un target **Widget Extension** llamado `MasjidAlSunnahWidget`.
3. Añadir `PrayerWidget.swift` al target de extensión.
4. Usar `Info.plist` como plist de la extensión.
5. Activar App Groups en la app host y la extensión y registrar `group.org.alsunnah.masjid`.
6. La app host debe escribir `prayerLatitude`, `prayerLongitude` y `prayerMethod` en ese App Group y llamar a `WidgetCenter.shared.reloadAllTimelines()` al cambiar la ubicación o el método.
7. Firmar la app y la extensión con el equipo Apple Developer correspondiente y distribuirla mediante TestFlight/App Store.

El widget usa Valdepeñas como ubicación predeterminada hasta que la app host comparta las coordenadas del usuario. iOS decide cuándo refrescar la vista; no garantiza actualizaciones exactas cada 20 minutos.

## App host iOS

Se ha añadido el proyecto XcodeGen `ios/project.yml`, la app host SwiftUI `ios/App/MasjidAlSunnahApp.swift` y la extensión WidgetKit. La app host es un lanzador ligero: abre la PWA oficial en Safari para mantener el flujo OAuth y la PWA como aplicación principal. El proyecto genera los targets `MasjidAlSunnah` y `MasjidAlSunnahWidget`.
