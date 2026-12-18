package org.alsunnah.masjid;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;

public class PrayerAlarmReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        Intent playback = new Intent(context, AdhanPlaybackService.class);
        playback.putExtra("prayer", intent.getStringExtra("prayer"));
        playback.putExtra("voice", intent.getStringExtra("voice"));
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            context.startForegroundService(playback);
        } else {
            context.startService(playback);
        }
    }
}
