package org.alsunnah.masjid;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.YearMonth;
import java.time.ZoneId;
import java.util.Locale;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.function.Consumer;

public final class PrayerAlarmScheduler {
    private static final String PREFS = "native_adhan_settings";
    private static final String KEY_ENABLED = "enabled";
    private static final String KEY_LAT = "latitude";
    private static final String KEY_LON = "longitude";
    private static final String KEY_VOICE = "voice";
    private static final String KEY_METHOD = "method";
    private static final String KEY_SCHOOL = "school";
    private static final String KEY_WIDGET_SCHEDULE = "widget_prayer_schedule";
    private static final int REFRESH_REQUEST_CODE = 990001;
    private static final String[] PRAYERS = {"Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"};
    private static final ExecutorService EXECUTOR = Executors.newSingleThreadExecutor();

    private PrayerAlarmScheduler() {}

    public static boolean isSupportedVoice(String voice) {
        return "mishary_dubai".equals(voice)
            || "ahmad_alnafees".equals(voice)
            || "hafiz_mustafa".equals(voice)
            || "mishary_alafasy".equals(voice)
            || "mansour_zahrani".equals(voice);
    }

    public static String voiceName(String voice) {
        if ("ahmad_alnafees".equals(voice)) return "Ahmad al-Nafees";
        if ("hafiz_mustafa".equals(voice)) return "Hafiz Mustafa Özcan";
        if ("mishary_alafasy".equals(voice)) return "Mishary Rashid Alafasy";
        if ("mansour_zahrani".equals(voice)) return "Mansour Al-Zahrani";
        return "Mishary Rashid Alafasy · Dubai One TV";
    }

    public static String voiceUrl(String voice) {
        if ("ahmad_alnafees".equals(voice)) return "https://cdn.aladhan.com/audio/adhans/a1.mp3";
        if ("hafiz_mustafa".equals(voice)) return "https://cdn.aladhan.com/audio/adhans/a2.mp3";
        if ("mishary_alafasy".equals(voice)) return "https://cdn.aladhan.com/audio/adhans/a7.mp3";
        if ("mansour_zahrani".equals(voice)) return "https://cdn.aladhan.com/audio/adhans/a11-mansour-al-zahrani.mp3";
        return "https://cdn.aladhan.com/audio/adhans/a4.mp3";
    }

    public static void enable(Context context, double latitude, double longitude,
                              String voice, int method, int school, Consumer<String> callback) {
        if (!isSupportedVoice(voice) || latitude < -90 || latitude > 90
                || longitude < -180 || longitude > 180) {
            if (callback != null) callback.accept("La voz o la ubicación no son válidas.");
            return;
        }
        if (method < 0 || method > 99) method = 3;
        if (school != 0 && school != 1) school = 0;
        SharedPreferences prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        prefs.edit()
            .putBoolean(KEY_ENABLED, true)
            .putFloat(KEY_LAT, (float) latitude)
            .putFloat(KEY_LON, (float) longitude)
            .putString(KEY_VOICE, voice)
            .putInt(KEY_METHOD, method)
            .putInt(KEY_SCHOOL, school)
            .apply();
        // Descarga la grabación con antelación para evitar la espera de conexión al llegar la oración.
        AdhanAudioCache.preload(context, voice);
        refresh(context, callback);
    }

    public static void disable(Context context) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        prefs.edit().putBoolean(KEY_ENABLED, false).apply();
        PrayerScheduleWork.cancel(context);
        AlarmManager alarms = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (alarms != null) {
            LocalDate start = LocalDate.now().minusDays(1);
            for (int day = 0; day < 70; day++) {
                LocalDate date = start.plusDays(day);
                for (int prayer = 0; prayer < PRAYERS.length; prayer++) {
                    int requestCode = alarmRequestCode(date, prayer);
                    PendingIntent pending = PendingIntent.getBroadcast(
                        context, requestCode,
                        new Intent(context, PrayerAlarmReceiver.class),
                        PendingIntent.FLAG_NO_CREATE | PendingIntent.FLAG_IMMUTABLE
                    );
                    if (pending != null) {
                        alarms.cancel(pending);
                        pending.cancel();
                    }
                }
            }
            PendingIntent refresh = PendingIntent.getBroadcast(
                context, REFRESH_REQUEST_CODE,
                new Intent(context, PrayerRefreshReceiver.class),
                PendingIntent.FLAG_NO_CREATE | PendingIntent.FLAG_IMMUTABLE
            );
            if (refresh != null) {
                alarms.cancel(refresh);
                refresh.cancel();
            }
        }
        Intent stop = new Intent(context, AdhanPlaybackService.class);
        stop.setAction(AdhanPlaybackService.ACTION_STOP);
        context.startService(stop);
    }

    public static boolean isEnabled(Context context) {
        return context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .getBoolean(KEY_ENABLED, false);
    }

    public static void refresh(Context context) {
        refresh(context, null);
    }

    public static void refresh(Context context, Consumer<String> callback) {
        Context appContext = context.getApplicationContext();
        EXECUTOR.execute(() -> {
            try {
                String message = refreshBlocking(appContext);
                if (callback != null) callback.accept(message);
            } catch (Exception error) {
                if (callback != null) callback.accept(
                    "No se pudieron calcular los horarios. Se volverá a intentar automáticamente; comprueba Internet."
                );
            }
        });
    }

    public static String refreshBlocking(Context context) throws Exception {
        Context appContext = context.getApplicationContext();
        SharedPreferences prefs = appContext.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        if (!prefs.getBoolean(KEY_ENABLED, false)) return "Adhan nativo desactivado.";

        double latitude = prefs.getFloat(KEY_LAT, 0f);
        double longitude = prefs.getFloat(KEY_LON, 0f);
        int method = prefs.getInt(KEY_METHOD, 3);
        int school = prefs.getInt(KEY_SCHOOL, 0);

        LocalDate today = LocalDate.now();
        YearMonth first = YearMonth.from(today);
        YearMonth second = first.plusMonths(1);
        scheduleRefresh(appContext, first.plusMonths(1).atDay(1).atTime(0, 10));
        try {
            int scheduled = 0;
            scheduled += scheduleMonth(appContext, first, latitude, longitude, method, school);
            scheduled += scheduleMonth(appContext, second, latitude, longitude, method, school);
            boolean exact = canScheduleExact(appContext);
            return "Adhan nativo activado para " + scheduled
                + " horarios. Voz: " + voiceName(prefs.getString(KEY_VOICE, "mishary_dubai"))
                + (exact ? ". Alarmas exactas activas." : ". Android puede retrasar los avisos porque no se concedió «Alarmas y recordatorios».");
        } catch (Exception error) {
            scheduleRefresh(appContext, LocalDateTime.now().plusMinutes(30));
            throw error;
        }
    }

    private static int scheduleMonth(Context context, YearMonth month,
                                     double latitude, double longitude,
                                     int method, int school) throws Exception {
        String endpoint = String.format(Locale.US,
            "https://api.aladhan.com/v1/calendar/%d/%d?latitude=%.6f&longitude=%.6f&method=%d&school=%d",
            month.getYear(), month.getMonthValue(), latitude, longitude, method, school);
        HttpURLConnection connection = (HttpURLConnection) new URL(endpoint).openConnection();
        connection.setRequestMethod("GET");
        connection.setConnectTimeout(12000);
        connection.setReadTimeout(15000);
        connection.setRequestProperty("Accept", "application/json");
        connection.setRequestProperty("User-Agent", "Masjid-Al-Sunnah-Android");
        try {
            if (connection.getResponseCode() != HttpURLConnection.HTTP_OK) {
                throw new IllegalStateException("AlAdhan API HTTP " + connection.getResponseCode());
            }
            StringBuilder body = new StringBuilder();
            try (InputStream input = connection.getInputStream();
                 BufferedReader reader = new BufferedReader(
                     new InputStreamReader(input, StandardCharsets.UTF_8))) {
                String line;
                while ((line = reader.readLine()) != null) body.append(line);
            }
            JSONObject root = new JSONObject(body.toString());
            JSONArray days = root.getJSONArray("data");
            ZoneId prayerZone = ZoneId.systemDefault();
            JSONObject meta = root.optJSONObject("meta");
            if (meta != null) {
                String timezone = meta.optString("timezone", "");
                if (!timezone.isEmpty()) {
                    try {
                        prayerZone = ZoneId.of(timezone);
                    } catch (Exception ignored) {
                        prayerZone = ZoneId.systemDefault();
                    }
                }
            }
            int count = 0;
            List<JSONObject> widgetItems = new ArrayList<>();
            for (int i = 0; i < days.length(); i++) {
                JSONObject day = days.getJSONObject(i);
                JSONObject gregorian = day.getJSONObject("date").getJSONObject("gregorian");
                LocalDate date = LocalDate.of(
                    Integer.parseInt(gregorian.getString("year")),
                    gregorian.getJSONObject("month").getInt("number"),
                    Integer.parseInt(gregorian.getString("day"))
                );
                JSONObject timings = day.getJSONObject("timings");
                for (int prayer = 0; prayer < PRAYERS.length; prayer++) {
                    String rawTime = timings.optString(PRAYERS[prayer], "");
                    if (rawTime.length() < 5) continue;
                    LocalTime time = LocalTime.parse(rawTime.substring(0, 5));
                    long triggerAt = date.atTime(time).atZone(prayerZone)
                        .toInstant().toEpochMilli();
                    if (triggerAt > System.currentTimeMillis() + 5000L) {
                        schedulePrayer(context, date, prayer, triggerAt);
                        count++;
                        if (YearMonth.from(date).equals(YearMonth.from(LocalDate.now()))) {
                            JSONObject item = new JSONObject();
                            item.put("name", PRAYERS[prayer]);
                            item.put("time", time.toString().substring(0, 5));
                            item.put("epoch", triggerAt);
                            widgetItems.add(item);
                        }
                    }
                }
            }
            if (YearMonth.from(LocalDate.now()).equals(month)) {
                Collections.sort(widgetItems, Comparator.comparingLong(item -> item.optLong("epoch")));
                JSONArray widgetSchedule = new JSONArray();
                for (int i = 0; i < Math.min(5, widgetItems.size()); i++) {
                    widgetSchedule.put(widgetItems.get(i));
                }
                context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
                    .putString(KEY_WIDGET_SCHEDULE, widgetSchedule.toString()).apply();
                PrayerWidgetProvider.refreshAll(context);
            }
            return count;
        } finally {
            connection.disconnect();
        }
    }

    private static void schedulePrayer(Context context, LocalDate date,
                                       int prayerIndex, long triggerAt) {
        if (!isEnabled(context)) return;
        AlarmManager alarms = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (alarms == null) return;
        Intent intent = new Intent(context, PrayerAlarmReceiver.class);
        intent.putExtra("prayer", PRAYERS[prayerIndex]);
        intent.putExtra("voice", context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .getString(KEY_VOICE, "mishary_dubai"));
        PendingIntent pending = PendingIntent.getBroadcast(
            context, alarmRequestCode(date, prayerIndex), intent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && !canScheduleExact(context)) {
                alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pending);
            } else {
                alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pending);
            }
        } catch (SecurityException error) {
            alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pending);
        }
    }

    private static int alarmRequestCode(LocalDate date, int prayerIndex) {
        return (int) (date.toEpochDay() * 10L + prayerIndex + 1L);
    }

    private static void scheduleRefresh(Context context, LocalDateTime time) {
        AlarmManager alarms = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (alarms == null) return;
        Intent intent = new Intent(context, PrayerRefreshReceiver.class);
        PendingIntent pending = PendingIntent.getBroadcast(
            context, REFRESH_REQUEST_CODE, intent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        long triggerAt = time.atZone(ZoneId.systemDefault()).toInstant().toEpochMilli();
        alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pending);
    }

    private static boolean canScheduleExact(Context context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) return true;
        AlarmManager alarms = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        return alarms != null && alarms.canScheduleExactAlarms();
    }
}
