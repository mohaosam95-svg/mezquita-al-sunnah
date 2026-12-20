package org.alsunnah.masjid;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.os.Bundle;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONObject;

public class PrayerWidgetProvider extends AppWidgetProvider {
    private static final String PREFS = "native_adhan_settings";

    public static void refreshAll(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        ComponentName component = new ComponentName(context, PrayerWidgetProvider.class);
        int[] ids = manager.getAppWidgetIds(component);
        if (ids.length > 0) onUpdateWidgets(context, manager, ids);
    }

    private static void onUpdateWidgets(Context context, AppWidgetManager manager, int[] ids) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        String raw = prefs.getString("widget_prayer_schedule", "[]");
        JSONArray schedule;
        try { schedule = new JSONArray(raw); }
        catch (Exception error) { schedule = new JSONArray(); }

        long now = System.currentTimeMillis();
        JSONArray upcoming = new JSONArray();
        for (int i = 0; i < schedule.length(); i++) {
            JSONObject item = schedule.optJSONObject(i);
            if (item != null && item.optLong("epoch") > now) upcoming.put(item);
        }
        String nextName = "Abre la aplicación";
        String nextTime = "--:--";
        String following = "Activa los horarios de oración desde la aplicación.";
        if (upcoming.length() > 0) {
            JSONObject first = upcoming.optJSONObject(0);
            if (first != null) {
                nextName = prayerName(first.optString("name", ""));
                nextTime = first.optString("time", "--:--");
            }
            StringBuilder list = new StringBuilder();
            for (int i = 0; i < Math.min(5, upcoming.length()); i++) {
                JSONObject item = upcoming.optJSONObject(i);
                if (item == null) continue;
                if (list.length() > 0) list.append("   ·   ");
                list.append(prayerName(item.optString("name", "")))
                    .append(" ").append(item.optString("time", "--:--"));
            }
            following = list.toString();
        } else if (!PrayerAlarmScheduler.isEnabled(context)) {
            following = "Activa Adhan y horarios en la aplicación.";
        }

        for (int id : ids) {
            Bundle options = manager.getAppWidgetOptions(id);
            int minWidth = options == null ? 0
                : options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 0);
            boolean compact = minWidth > 0 && minWidth < 220;
            RemoteViews views = new RemoteViews(context.getPackageName(),
                compact ? R.layout.prayer_widget_small : R.layout.prayer_widget);
            views.setTextViewText(R.id.widget_next_label, "PRÓXIMA ORACIÓN");
            views.setTextViewText(R.id.widget_next_name, nextName);
            views.setTextViewText(R.id.widget_next_time, nextTime);
            views.setTextViewText(R.id.widget_schedule, compact
                ? (upcoming.length() > 0 ? "Siguiente oración · " + nextTime : "Consulta los horarios en la app")
                : following);
            Intent launch = context.getPackageManager()
                .getLaunchIntentForPackage(context.getPackageName());
            if (launch != null) {
                android.app.PendingIntent pending = android.app.PendingIntent.getActivity(
                    context, 7402, launch,
                    android.app.PendingIntent.FLAG_UPDATE_CURRENT | android.app.PendingIntent.FLAG_IMMUTABLE
                );
                views.setOnClickPendingIntent(R.id.widget_root, pending);
            }
            manager.updateAppWidget(id, views);
        }
    }

    private static String prayerName(String value) {
        switch (value) {
            case "Fajr": return "Fajr";
            case "Dhuhr": return "Dhuhr";
            case "Asr": return "Asr";
            case "Maghrib": return "Maghrib";
            case "Isha": return "Isha";
            default: return value.isEmpty() ? "Oración" : value;
        }
    }

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        onUpdateWidgets(context, manager, ids);
    }

    @Override
    public void onEnabled(Context context) {
        refreshAll(context);
    }
}
