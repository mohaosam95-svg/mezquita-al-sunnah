package org.alsunnah.masjid;

import android.content.Context;

import androidx.annotation.NonNull;
import androidx.work.Worker;
import androidx.work.WorkerParameters;

public class PrayerScheduleWorker extends Worker {
    public PrayerScheduleWorker(@NonNull Context context, @NonNull WorkerParameters parameters) {
        super(context, parameters);
    }

    @NonNull
    @Override
    public Result doWork() {
        if (!PrayerAlarmScheduler.isEnabled(getApplicationContext())) {
            return Result.success();
        }
        try {
            PrayerAlarmScheduler.refreshBlocking(getApplicationContext());
            return Result.success();
        } catch (Exception error) {
            return Result.retry();
        }
    }
}
