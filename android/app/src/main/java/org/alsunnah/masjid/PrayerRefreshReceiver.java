package org.alsunnah.masjid;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

public class PrayerRefreshReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        if (PrayerAlarmScheduler.isEnabled(context)) {
            PrayerScheduleWork.enqueue(context);
        }
    }
}
