package org.alsunnah.masjid;

import android.content.Context;

import java.io.BufferedInputStream;
import java.io.BufferedOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** Descarga el Adhan elegido antes de la hora para evitar el silencio de conexión/búfer. */
public final class AdhanAudioCache {
    private static final ExecutorService EXECUTOR = Executors.newSingleThreadExecutor();

    private AdhanAudioCache() {}

    public static void preload(Context context, String voice) {
        if (!PrayerAlarmScheduler.isSupportedVoice(voice)) return;
        Context app = context.getApplicationContext();
        EXECUTOR.execute(() -> download(app, voice));
    }

    public static File getCachedFile(Context context, String voice) {
        if (!PrayerAlarmScheduler.isSupportedVoice(voice)) return null;
        File file = new File(new File(context.getFilesDir(), "adhan-audio"), voice + ".mp3");
        return file.isFile() && file.length() > 64_000L ? file : null;
    }

    private static void download(Context context, String voice) {
        File directory = new File(context.getFilesDir(), "adhan-audio");
        if (!directory.exists() && !directory.mkdirs()) return;
        File target = new File(directory, voice + ".mp3");
        if (target.isFile() && target.length() > 64_000L) return;
        File temporary = new File(directory, voice + ".mp3.part");
        HttpURLConnection connection = null;
        try {
            connection = (HttpURLConnection) new URL(PrayerAlarmScheduler.voiceUrl(voice)).openConnection();
            connection.setRequestMethod("GET");
            connection.setConnectTimeout(15000);
            connection.setReadTimeout(30000);
            connection.setInstanceFollowRedirects(true);
            connection.setRequestProperty("Accept", "audio/mpeg");
            connection.setRequestProperty("User-Agent", "Masjid-Al-Sunnah-Android");
            int status = connection.getResponseCode();
            if (status != HttpURLConnection.HTTP_OK) return;
            try (BufferedInputStream input = new BufferedInputStream(connection.getInputStream());
                 BufferedOutputStream output = new BufferedOutputStream(new FileOutputStream(temporary))) {
                byte[] buffer = new byte[32 * 1024];
                int count;
                while ((count = input.read(buffer)) != -1) output.write(buffer, 0, count);
                output.flush();
            }
            if (temporary.isFile() && temporary.length() > 64_000L) {
                if (target.exists()) target.delete();
                if (!temporary.renameTo(target)) {
                    temporary.delete();
                }
            } else {
                temporary.delete();
            }
        } catch (Exception ignored) {
            temporary.delete();
            // Si no hay conexión, el reproductor conserva el streaming como alternativa.
        } finally {
            if (connection != null) connection.disconnect();
        }
    }
}
