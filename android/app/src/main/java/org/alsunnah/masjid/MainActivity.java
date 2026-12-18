package org.alsunnah.masjid;

import android.app.Activity;
import android.app.AlertDialog;
import android.app.DownloadManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.database.Cursor;
import android.graphics.Color;
import android.view.Gravity;
import android.view.View;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;

import androidx.browser.customtabs.CustomTabsIntent;
import androidx.core.content.FileProvider;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public class MainActivity extends Activity {
    private static final String WEBSITE_URL =
        "https://mohaosam95-svg.github.io/mezquita-al-sunnah/";
    private static final String RELEASE_API =
        "https://api.github.com/repos/mohaosam95-svg/mezquita-al-sunnah/releases/latest";
    private static final String RELEASE_ASSET_NAME = "Masjid-Al-Sunnah.apk";
    private static final String TRUSTED_RELEASE_PREFIX =
        "https://github.com/mohaosam95-svg/mezquita-al-sunnah/releases/download/";
    private static final int INSTALL_PERMISSION_REQUEST = 7401;
    private static final long UPDATE_CHECK_INTERVAL_MS = 6L * 60L * 60L * 1000L;

    private final Handler handler = new Handler(Looper.getMainLooper());
    private LinearLayout root;
    private TextView statusText;
    private ProgressBar progress;
    private Button openButton;
    private Button updateButton;
    private String pendingApkUrl;
    private boolean updateDialogVisible = false;
    private boolean websiteOpened = false;
    private long activeDownloadId = -1L;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        buildScreen();
        checkForUpdate(false);
    }

    private void buildScreen() {
        root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setGravity(Gravity.CENTER_HORIZONTAL);
        root.setPadding(dp(24), dp(36), dp(24), dp(28));
        root.setBackgroundColor(Color.rgb(243, 246, 243));

        TextView logo = new TextView(this);
        logo.setText("🕌");
        logo.setTextSize(64);
        logo.setGravity(Gravity.CENTER);
        root.addView(logo, new LinearLayout.LayoutParams(-1, dp(100)));

        TextView title = new TextView(this);
        title.setText("Masjid Al-Sunnah");
        title.setTextColor(Color.rgb(10, 77, 44));
        title.setTextSize(25);
        title.setGravity(Gravity.CENTER);
        title.setTypeface(null, android.graphics.Typeface.BOLD);
        root.addView(title, new LinearLayout.LayoutParams(-1, dp(44)));

        TextView subtitle = new TextView(this);
        subtitle.setText("La aplicación de nuestra comunidad");
        subtitle.setTextColor(Color.rgb(92, 111, 98));
        subtitle.setTextSize(15);
        subtitle.setGravity(Gravity.CENTER);
        root.addView(subtitle, new LinearLayout.LayoutParams(-1, dp(38)));

        statusText = new TextView(this);
        statusText.setText("Preparando la aplicación…");
        statusText.setTextColor(Color.rgb(72, 88, 76));
        statusText.setTextSize(14);
        statusText.setGravity(Gravity.CENTER);
        LinearLayout.LayoutParams statusParams =
            new LinearLayout.LayoutParams(-1, dp(54));
        statusParams.topMargin = dp(18);
        root.addView(statusText, statusParams);

        progress = new ProgressBar(this);
        LinearLayout.LayoutParams progressParams =
            new LinearLayout.LayoutParams(dp(42), dp(42));
        progressParams.topMargin = dp(4);
        root.addView(progress, progressParams);

        openButton = new Button(this);
        openButton.setText("Abrir Masjid Al-Sunnah");
        openButton.setAllCaps(false);
        openButton.setOnClickListener(v -> openWebsite());
        LinearLayout.LayoutParams openParams =
            new LinearLayout.LayoutParams(-1, dp(54));
        openParams.topMargin = dp(26);
        root.addView(openButton, openParams);

        updateButton = new Button(this);
        updateButton.setText("Buscar actualizaciones");
        updateButton.setAllCaps(false);
        updateButton.setOnClickListener(v -> checkForUpdate(true));
        LinearLayout.LayoutParams updateParams =
            new LinearLayout.LayoutParams(-1, dp(50));
        updateParams.topMargin = dp(8);
        root.addView(updateButton, updateParams);

        TextView footer = new TextView(this);
        footer.setText("Las mejoras de la web se cargan automáticamente.\nLas versiones Android se actualizan desde aquí.");
        footer.setTextColor(Color.rgb(105, 117, 108));
        footer.setTextSize(12);
        footer.setGravity(Gravity.CENTER);
        LinearLayout.LayoutParams footerParams =
            new LinearLayout.LayoutParams(-1, dp(58));
        footerParams.topMargin = dp(24);
        root.addView(footer, footerParams);

        setContentView(root);
    }

    private void checkForUpdate(boolean force) {
        if (updateDialogVisible || activeDownloadId != -1L) return;

        long now = System.currentTimeMillis();
        long lastCheck = getPreferences(MODE_PRIVATE).getLong("last_update_check", 0L);
        if (!force && now - lastCheck < UPDATE_CHECK_INTERVAL_MS) {
            statusText.setText("Abriendo la mezquita…");
            handler.postDelayed(this::openWebsite, 500);
            return;
        }

        getPreferences(MODE_PRIVATE).edit()
            .putLong("last_update_check", now)
            .apply();

        statusText.setText("Comprobando si hay una versión nueva…");
        progress.setVisibility(View.VISIBLE);
        updateButton.setEnabled(false);

        new Thread(() -> {
            ReleaseInfo release = fetchLatestRelease();
            runOnUiThread(() -> {
                progress.setVisibility(View.GONE);
                updateButton.setEnabled(true);

                if (release != null && release.versionCode > installedVersionCode()) {
                    showUpdateDialog(release);
                } else {
                    statusText.setText("Todo está actualizado.");
                    handler.postDelayed(this::openWebsite, 650);
                }
            });
        }).start();
    }

    private ReleaseInfo fetchLatestRelease() {
        HttpURLConnection connection = null;
        try {
            URL url = new URL(RELEASE_API);
            connection = (HttpURLConnection) url.openConnection();
            connection.setRequestMethod("GET");
            connection.setConnectTimeout(8000);
            connection.setReadTimeout(8000);
            connection.setRequestProperty("Accept", "application/vnd.github+json");
            connection.setRequestProperty("User-Agent", "Masjid-Al-Sunnah-Android");

            if (connection.getResponseCode() != HttpURLConnection.HTTP_OK) return null;

            StringBuilder body = new StringBuilder();
            try (InputStream input = connection.getInputStream()) {
                byte[] buffer = new byte[4096];
                int read;
                while ((read = input.read(buffer)) != -1) {
                    body.append(new String(buffer, 0, read, java.nio.charset.StandardCharsets.UTF_8));
                }
            }

            JSONObject release = new JSONObject(body.toString());
            if (release.optBoolean("draft") || release.optBoolean("prerelease")) return null;

            String tag = release.optString("tag_name", "");
            Matcher matcher = Pattern.compile("^android-v\\d+\\.\\d+\\.(\\d+)$").matcher(tag);
            if (!matcher.matches()) return null;

            int versionCode = Integer.parseInt(matcher.group(1));
            String versionName = tag.substring("android-".length());
            JSONArray assets = release.optJSONArray("assets");
            if (assets == null) return null;

            for (int i = 0; i < assets.length(); i++) {
                JSONObject asset = assets.optJSONObject(i);
                if (asset == null || !RELEASE_ASSET_NAME.equals(asset.optString("name"))) continue;
                String downloadUrl = asset.optString("browser_download_url", "");
                if (!downloadUrl.startsWith(TRUSTED_RELEASE_PREFIX)) return null;
                return new ReleaseInfo(versionCode, versionName, downloadUrl);
            }
        } catch (Exception ignored) {
            // Si GitHub no está disponible, la web sigue abriéndose normalmente.
        } finally {
            if (connection != null) connection.disconnect();
        }
        return null;
    }

    private int installedVersionCode() {
        try {
            PackageInfo info = getPackageManager().getPackageInfo(getPackageName(), 0);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                return (int) info.getLongVersionCode();
            }
            return info.versionCode;
        } catch (Exception ignored) {
            return 1;
        }
    }

    private void showUpdateDialog(ReleaseInfo release) {
        updateDialogVisible = true;
        statusText.setText("Hay una actualización disponible: " + release.versionName);
        new AlertDialog.Builder(this)
            .setTitle("Actualización disponible")
            .setMessage("Hay una nueva versión de Masjid Al-Sunnah (" +
                release.versionName + "). Puedes instalarla encima de la actual; no hace falta desinstalar.")
            .setCancelable(false)
            .setPositiveButton("Descargar y actualizar", (dialog, which) -> {
                updateDialogVisible = false;
                pendingApkUrl = release.downloadUrl;
                downloadAndInstall(release.downloadUrl);
            })
            .setNegativeButton("Más tarde", (dialog, which) -> {
                updateDialogVisible = false;
                statusText.setText("Abriendo la mezquita…");
                openWebsite();
            })
            .show();
    }

    private void downloadAndInstall(String downloadUrl) {
        if (!downloadUrl.startsWith(TRUSTED_RELEASE_PREFIX)) {
            Toast.makeText(this, "El enlace de actualización no es válido.", Toast.LENGTH_LONG).show();
            openWebsite();
            return;
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O &&
            !getPackageManager().canRequestPackageInstalls()) {
            pendingApkUrl = downloadUrl;
            new AlertDialog.Builder(this)
                .setTitle("Permitir actualizaciones")
                .setMessage("Android necesita que autorices a Masjid Al-Sunnah a instalar actualizaciones descargadas desde esta aplicación.")
                .setPositiveButton("Abrir ajustes", (dialog, which) -> {
                    Intent settings = new Intent(
                        Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                        Uri.parse("package:" + getPackageName())
                    );
                    startActivityForResult(settings, INSTALL_PERMISSION_REQUEST);
                })
                .setNegativeButton("Ahora no", (dialog, which) -> openWebsite())
                .show();
            return;
        }

        try {
            statusText.setText("Descargando la actualización…");
            progress.setVisibility(View.VISIBLE);
            openButton.setEnabled(false);
            updateButton.setEnabled(false);

            DownloadManager manager =
                (DownloadManager) getSystemService(Context.DOWNLOAD_SERVICE);
            DownloadManager.Request request =
                new DownloadManager.Request(Uri.parse(downloadUrl));
            request.setTitle("Actualización de Masjid Al-Sunnah");
            request.setDescription("Descargando la nueva versión");
            request.setMimeType("application/vnd.android.package-archive");
            request.setNotificationVisibility(
                DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED
            );
            request.setAllowedOverMetered(true);
            request.setAllowedOverRoaming(false);
            request.setDestinationInExternalFilesDir(
                this, Environment.DIRECTORY_DOWNLOADS, RELEASE_ASSET_NAME
            );

            activeDownloadId = manager.enqueue(request);
            monitorDownload(manager, activeDownloadId);
        } catch (Exception error) {
            resetDownloadUi("No se pudo iniciar la descarga. " + error.getMessage());
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == INSTALL_PERMISSION_REQUEST) {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O ||
                getPackageManager().canRequestPackageInstalls()) {
                String url = pendingApkUrl;
                pendingApkUrl = null;
                if (url != null) downloadAndInstall(url);
            } else {
                Toast.makeText(this,
                    "No se concedió permiso para instalar la actualización.",
                    Toast.LENGTH_LONG).show();
                openWebsite();
            }
        }
    }

    private void monitorDownload(DownloadManager manager, long downloadId) {
        handler.postDelayed(new Runnable() {
            @Override
            public void run() {
                if (activeDownloadId != downloadId) return;

                DownloadManager.Query query = new DownloadManager.Query().setFilterById(downloadId);
                try (Cursor cursor = manager.query(query)) {
                    if (cursor == null || !cursor.moveToFirst()) {
                        resetDownloadUi("No se encontró la descarga.");
                        return;
                    }

                    int statusColumn = cursor.getColumnIndex(DownloadManager.COLUMN_STATUS);
                    int status = cursor.getInt(statusColumn);

                    if (status == DownloadManager.STATUS_FAILED) {
                        int reasonColumn = cursor.getColumnIndex(DownloadManager.COLUMN_REASON);
                        int reason = cursor.getInt(reasonColumn);
                        resetDownloadUi("La descarga ha fallado (código " + reason + ").");
                        return;
                    }

                    if (status == DownloadManager.STATUS_SUCCESSFUL) {
                        installDownloadedApk(manager, downloadId);
                        return;
                    }
                } catch (Exception error) {
                    resetDownloadUi("No se pudo comprobar la descarga.");
                    return;
                }

                handler.postDelayed(this, 650);
            }
        }, 650);
    }

    private void installDownloadedApk(DownloadManager manager, long downloadId) {
        try {
            Uri downloadedUri = manager.getUriForDownloadedFile(downloadId);
            if (downloadedUri == null) throw new IllegalStateException("El archivo descargado no está disponible.");

            File updateDirectory = new File(getCacheDir(), "updates");
            if (!updateDirectory.exists() && !updateDirectory.mkdirs()) {
                throw new IllegalStateException("No se pudo preparar el archivo de instalación.");
            }
            File apkFile = new File(updateDirectory, RELEASE_ASSET_NAME);

            try (InputStream input = getContentResolver().openInputStream(downloadedUri);
                 FileOutputStream output = new FileOutputStream(apkFile)) {
                if (input == null) throw new IllegalStateException("No se pudo leer el APK.");
                byte[] buffer = new byte[8192];
                int read;
                while ((read = input.read(buffer)) != -1) output.write(buffer, 0, read);
            }

            Uri contentUri = FileProvider.getUriForFile(
                this, getPackageName() + ".fileprovider", apkFile
            );
            Intent install = new Intent(Intent.ACTION_VIEW);
            install.setDataAndType(contentUri, "application/vnd.android.package-archive");
            install.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            activeDownloadId = -1L;
            progress.setVisibility(View.GONE);
            openButton.setEnabled(true);
            updateButton.setEnabled(true);
            startActivity(install);
            statusText.setText("Confirma la instalación en Android para terminar la actualización.");
        } catch (Exception error) {
            resetDownloadUi("No se pudo abrir el instalador: " + error.getMessage());
        }
    }

    private void resetDownloadUi(String message) {
        activeDownloadId = -1L;
        progress.setVisibility(View.GONE);
        openButton.setEnabled(true);
        updateButton.setEnabled(true);
        statusText.setText(message);
        Toast.makeText(this, message, Toast.LENGTH_LONG).show();
    }

    private void openWebsite() {
        if (websiteOpened) return;
        websiteOpened = true;
        progress.setVisibility(View.GONE);
        statusText.setText("Abriendo la mezquita…");
        try {
            CustomTabsIntent customTabs = new CustomTabsIntent.Builder()
                .setShowTitle(true)
                .setToolbarColor(Color.rgb(10, 77, 44))
                .build();
            customTabs.launchUrl(this, Uri.parse(WEBSITE_URL));
        } catch (Exception error) {
            Intent browser = new Intent(Intent.ACTION_VIEW, Uri.parse(WEBSITE_URL));
            startActivity(browser);
        }
    }

    private int dp(int value) {
        return Math.round(value * getResources().getDisplayMetrics().density);
    }

    private static final class ReleaseInfo {
        final int versionCode;
        final String versionName;
        final String downloadUrl;

        ReleaseInfo(int versionCode, String versionName, String downloadUrl) {
            this.versionCode = versionCode;
            this.versionName = versionName;
            this.downloadUrl = downloadUrl;
        }
    }
}
