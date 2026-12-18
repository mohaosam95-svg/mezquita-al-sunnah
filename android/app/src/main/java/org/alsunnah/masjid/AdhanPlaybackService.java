package org.alsunnah.masjid;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.media.AudioAttributes;
import android.media.MediaPlayer;
import android.os.Build;
import android.os.IBinder;

import androidx.core.app.NotificationCompat;

public class AdhanPlaybackService extends Service {
    public static final String ACTION_STOP = "org.alsunnah.masjid.action.STOP_ADHAN";
    private static final String CHANNEL_ID = "adhan_playback";
    private static final int NOTIFICATION_ID = 4102;
    private MediaPlayer player;

    @Override
    public void onCreate() {
        super.onCreate();
        createNotificationChannel();
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && ACTION_STOP.equals(intent.getAction())) {
            stopPlayback();
            return START_NOT_STICKY;
        }

        String prayer = intent == null ? "oración" : intent.getStringExtra("prayer");
        String voice = intent == null ? "mishary_dubai" : intent.getStringExtra("voice");
        if (!PrayerAlarmScheduler.isSupportedVoice(voice)) voice = "mishary_dubai";
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(NOTIFICATION_ID, buildNotification(prayer, voice),
                android.content.pm.ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
        } else {
            startForeground(NOTIFICATION_ID, buildNotification(prayer, voice));
        }
        startPlayback(voice);
        return START_NOT_STICKY;
    }

    private void startPlayback(String voice) {
        releasePlayer();
        player = new MediaPlayer();
        player.setAudioAttributes(new AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_ALARM)
            .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
            .build());
        player.setWakeMode(getApplicationContext(), android.os.PowerManager.PARTIAL_WAKE_LOCK);
        player.setOnPreparedListener(MediaPlayer::start);
        player.setOnCompletionListener(mp -> stopPlayback());
        player.setOnErrorListener((mp, what, extra) -> {
            stopPlayback();
            return true;
        });
        try {
            java.io.File cachedAudio = AdhanAudioCache.getCachedFile(this, voice);\n            if (cachedAudio != null) {\n                player.setDataSource(cachedAudio.getAbsolutePath());\n            } else {\n                player.setDataSource(PrayerAlarmScheduler.voiceUrl(voice));\n                AdhanAudioCache.preload(this, voice);\n            }
            player.prepareAsync();
        } catch (Exception error) {
            stopPlayback();
        }
    }

    private Notification buildNotification(String prayer, String voice) {
        Intent stopIntent = new Intent(this, AdhanPlaybackService.class);
        stopIntent.setAction(ACTION_STOP);
        PendingIntent stopPending = PendingIntent.getService(
            this, 4103, stopIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        return new NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
            .setContentTitle("Adhan · " + (prayer == null ? "Oración" : prayer))
            .setContentText("Reproduciendo " + PrayerAlarmScheduler.voiceName(voice))
            .setCategory(NotificationCompat.CATEGORY_ALARM)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setSilent(true)
            .addAction(android.R.drawable.ic_media_pause, "Detener", stopPending)
            .build();
    }

    private void createNotificationChannel() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationChannel channel = new NotificationChannel(
            CHANNEL_ID, "Reproducción del Adhan", NotificationManager.IMPORTANCE_LOW
        );
        channel.setDescription("Muestra cuándo se está reproduciendo el Adhan.");
        channel.setSound(null, null);
        NotificationManager manager = getSystemService(NotificationManager.class);
        if (manager != null) manager.createNotificationChannel(channel);
    }

    private void stopPlayback() {
        releasePlayer();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
            stopForeground(STOP_FOREGROUND_REMOVE);
        } else {
            stopForeground(true);
        }
        stopSelf();
    }

    private void releasePlayer() {
        if (player != null) {
            try {
                player.stop();
            } catch (IllegalStateException ignored) {
                // El reproductor puede estar todavía preparando el flujo.
            }
            player.release();
            player = null;
        }
    }

    @Override
    public void onDestroy() {
        releasePlayer();
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
