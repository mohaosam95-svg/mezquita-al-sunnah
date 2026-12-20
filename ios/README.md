# Widgets nativos de Masjid Al-Sunnah para iPhone

El proyecto contiene una app host SwiftUI y una extensión WidgetKit para iOS 17 o posterior. La app host es ligera y abre la PWA oficial en Safari; el widget se instala junto con esa app host, no como una aplicación independiente.

## Tamaños

- **Pequeño:** muestra únicamente la próxima oración y su hora.
- **Mediano:** muestra la próxima oración y el horario de las cinco oraciones del día.
- Ambos usan el diseño verde y dorado de Masjid Al-Sunnah y abren la PWA oficial al tocarlos.

## Compilación

El proyecto XcodeGen está definido en `ios/project.yml`. Para generar y compilar en un Mac:

```bash
brew install xcodegen
xcodegen generate --spec ios/project.yml --project ios
xcodebuild -project ios/MasjidAlSunnah.xcodeproj -scheme MasjidAlSunnah -sdk iphonesimulator -configuration Debug CODE_SIGNING_ALLOWED=NO build
```

GitHub Actions ejecuta esa compilación en macOS para comprobar la app host y la extensión.

## Datos y actualización

El widget consulta los horarios de AlAdhan usando las coordenadas y el método guardados en el App Group `group.org.alsunnah.masjid`. De forma predeterminada usa Valdepeñas (38.7621, -3.3848) y el método 3. iOS decide cuándo refrescar los widgets y puede espaciar las actualizaciones para ahorrar batería; no garantiza una actualización exacta cada 20 minutos.

La app host actual no importa automáticamente las preferencias privadas de la sesión Safari de la PWA. Si se cambia la ubicación o el método en la PWA, habrá que sincronizarlos con el App Group mediante una futura integración nativa.

## Instalación en iPhone

Para instalar en un iPhone se necesita firmar la app host y la extensión con un equipo Apple Developer y distribuirlas mediante TestFlight o App Store. La compilación de simulador de GitHub Actions no produce una app firmada ni instalable en un iPhone real.
