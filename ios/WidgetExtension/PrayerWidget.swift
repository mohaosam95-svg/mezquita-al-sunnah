import WidgetKit
import SwiftUI

private let appGroup = "group.org.alsunnah.masjid"
private let websiteURL = URL(string: "https://mohaosam95-svg.github.io/mezquita-al-sunnah/")!

struct PrayerWidgetEntry: TimelineEntry {
    let date: Date
    let nextPrayer: String
    let nextTime: String
    let todaySchedule: String
    let isAvailable: Bool
}

struct PrayerTimelineProvider: TimelineProvider {
    func placeholder(in context: Context) -> PrayerWidgetEntry {
        PrayerWidgetEntry(date: .now, nextPrayer: "Fajr", nextTime: "--:--",
                          todaySchedule: "Fajr · Dhuhr · Asr · Maghrib · Isha", isAvailable: false)
    }

    func getSnapshot(in context: Context, completion: @escaping (PrayerWidgetEntry) -> Void) {
        completion(placeholder(in: context))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<PrayerWidgetEntry>) -> Void) {
        Task {
            let entry = await loadEntry()
            let refreshDate = Calendar.current.date(byAdding: .minute, value: 20, to: .now) ?? .now.addingTimeInterval(1200)
            completion(Timeline(entries: [entry], policy: .after(refreshDate)))
        }
    }

    private func loadEntry() async -> PrayerWidgetEntry {
        let defaults = UserDefaults(suiteName: appGroup)
        let latitude = defaults?.object(forKey: "prayerLatitude") as? Double ?? 38.7621
        let longitude = defaults?.object(forKey: "prayerLongitude") as? Double ?? -3.3848
        let method = defaults?.object(forKey: "prayerMethod") as? Int ?? 3
        guard let url = URL(string: "https://api.aladhan.com/v1/timings?latitude=\(latitude)&longitude=\(longitude)&method=\(method)") else {
            return unavailableEntry()
        }
        do {
            var request = URLRequest(url: url)
            request.timeoutInterval = 12
            request.setValue("application/json", forHTTPHeaderField: "Accept")
            let (data, _) = try await URLSession.shared.data(for: request)
            let root = try JSONSerialization.jsonObject(with: data) as? [String: Any]
            let payload = root?["data"] as? [String: Any]
            let timings = payload?["timings"] as? [String: String]
            guard let timings else { return unavailableEntry() }

            let keys = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"]
            let formatter = DateFormatter()
            formatter.locale = Locale(identifier: "en_GB")
            formatter.dateFormat = "HH:mm"
            let now = Date()
            let calendar = Calendar.current
            let upcoming = keys.compactMap { key -> (String, Date, String)? in
                guard let raw = timings[key]?.prefix(5),
                      let parsed = formatter.date(from: String(raw)) else { return nil }
                let components = calendar.dateComponents([.hour, .minute], from: parsed)
                guard let date = calendar.date(bySettingHour: components.hour ?? 0,
                                               minute: components.minute ?? 0,
                                               second: 0, of: now) else { return nil }
                return (key, date, String(raw))
            }
            guard let next = upcoming.first(where: { $0.1 > now }) else {
                return PrayerWidgetEntry(date: now, nextPrayer: "Fajr", nextTime: "--:--",
                                         todaySchedule: scheduleText(upcoming), isAvailable: false)
            }
            return PrayerWidgetEntry(date: now, nextPrayer: localizedPrayer(next.0),
                                     nextTime: next.2, todaySchedule: scheduleText(upcoming),
                                     isAvailable: true)
        } catch {
            return unavailableEntry()
        }
    }

    private func scheduleText(_ items: [(String, Date, String)]) -> String {
        items.map { "\(localizedPrayer($0.0)) \($0.2)" }.joined(separator: " · ")
    }

    private func localizedPrayer(_ value: String) -> String {
        let language = Locale.current.language.languageCode?.identifier ?? "es"
        let names: [String: [String: String]] = [
            "Fajr": ["es": "Fajr", "en": "Fajr", "ar": "الفجر"],
            "Dhuhr": ["es": "Dhuhr", "en": "Dhuhr", "ar": "الظهر"],
            "Asr": ["es": "Asr", "en": "Asr", "ar": "العصر"],
            "Maghrib": ["es": "Maghrib", "en": "Maghrib", "ar": "المغرب"],
            "Isha": ["es": "Isha", "en": "Isha", "ar": "العشاء"]
        ]
        return names[value]?[language] ?? names[value]?["es"] ?? value
    }

    private func unavailableEntry() -> PrayerWidgetEntry {
        PrayerWidgetEntry(date: .now, nextPrayer: "Abre la aplicación",
                         nextTime: "--:--", todaySchedule: "No se han podido cargar los horarios.",
                         isAvailable: false)
    }
}

struct PrayerWidgetView: View {
    @Environment(\.widgetFamily) private var family
    let entry: PrayerWidgetEntry

    var body: some View {
        VStack(alignment: .leading, spacing: 7) {
            Text("MASJID AL-SUNNAH")
                .font(.system(size: 10, weight: .bold, design: .rounded))
                .tracking(1.1)
                .foregroundStyle(Color(red: 0.91, green: 0.79, blue: 0.46))
            Text(entry.nextPrayer)
                .font(.system(size: family == .systemSmall ? 20 : 24, weight: .bold, design: .rounded))
                .foregroundStyle(.white)
                .lineLimit(1)
            Text(entry.nextTime)
                .font(.system(size: family == .systemSmall ? 31 : 37, weight: .bold, design: .rounded))
                .foregroundStyle(Color(red: 0.96, green: 0.87, blue: 0.62))
            if family != .systemSmall {
                Text(entry.todaySchedule)
                    .font(.system(size: 11, weight: .medium))
                    .foregroundStyle(.white.opacity(0.9))
                    .lineLimit(3)
            }
            Spacer(minLength: 0)
        }
        .padding(14)
        .containerBackground(
            LinearGradient(colors: [Color(red: 0.03, green: 0.23, blue: 0.13),
                                    Color(red: 0.09, green: 0.42, blue: 0.27)],
                           startPoint: .topLeading, endPoint: .bottomTrailing),
            for: .widget
        )
        .widgetURL(websiteURL)
    }
}

struct PrayerWidget: Widget {
    let kind = "MasjidAlSunnahPrayerWidget"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: PrayerTimelineProvider()) { entry in
            PrayerWidgetView(entry: entry)
        }
        .configurationDisplayName("Próxima oración")
        .description("Consulta la próxima oración y los horarios del día.")
        .supportedFamilies([.systemSmall, .systemMedium])
    }
}


@main
struct MasjidAlSunnahWidgetBundle: WidgetBundle {
    var body: some Widget {
        PrayerWidget()
    }
}
