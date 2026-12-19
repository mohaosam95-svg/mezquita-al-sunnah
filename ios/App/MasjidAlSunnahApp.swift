import SwiftUI
import WidgetKit

private let masjidURL = URL(string: "https://mohaosam95-svg.github.io/mezquita-al-sunnah/")!
private let sharedGroup = "group.org.alsunnah.masjid"

@main
struct MasjidAlSunnahApp: App {
    init() {
        let defaults = UserDefaults(suiteName: sharedGroup)
        if defaults?.object(forKey: "prayerLatitude") == nil {
            defaults?.set(38.7621, forKey: "prayerLatitude")
            defaults?.set(-3.3848, forKey: "prayerLongitude")
            defaults?.set(3, forKey: "prayerMethod")
        }
        WidgetCenter.shared.reloadAllTimelines()
    }

    var body: some Scene {
        WindowGroup {
            LauncherView()
        }
    }
}

struct LauncherView: View {
    @Environment(\.openURL) private var openURL

    var body: some View {
        VStack(spacing: 18) {
            Spacer()
            Text("🕌")
                .font(.system(size: 66))
            Text("Masjid Al-Sunnah")
                .font(.system(size: 28, weight: .bold, design: .rounded))
                .foregroundStyle(Color(red: 0.04, green: 0.30, blue: 0.17))
            Text("La aplicación de nuestra comunidad")
                .font(.body)
                .foregroundStyle(.secondary)
            Button {
                openURL(masjidURL)
            } label: {
                Label("Abrir la aplicación", systemImage: "safari")
                    .font(.headline)
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 15)
            }
            .buttonStyle(.borderedProminent)
            .tint(Color(red: 0.04, green: 0.30, blue: 0.17))
            Text("La PWA oficial se abre en Safari. Puedes añadirla a la pantalla de inicio y colocar el widget de próxima oración junto a ella.")
                .font(.footnote)
                .multilineTextAlignment(.center)
                .foregroundStyle(.secondary)
                .padding(.horizontal, 12)
            Spacer()
            Text("Masjid Al-Sunnah · مسجد السنة")
                .font(.caption2)
                .foregroundStyle(.tertiary)
        }
        .padding(24)
        .background(Color(red: 0.95, green: 0.97, blue: 0.95))
    }
}
