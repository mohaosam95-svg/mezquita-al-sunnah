package org.alsunnah.masjid;

import android.Manifest;
import android.app.Activity;
import android.app.AlarmManager;
import android.app.AlertDialog;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.location.Criteria;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.view.Gravity;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;

import java.util.List;

public class AdhanSetupActivity extends Activity {
    private static final int REQUEST_NOTIFICATIONS = 8201;
    private static final int REQUEST_LOCATION = 8202;
    private static final int REQUEST_EXACT_ALARM = 8203;

    private final Handler handler = new Handler(Looper.getMainLooper());
    private TextView statusText;
    private String selectedVoice = "mishary_dubai";
    private double latitude = Double.NaN;
    private double longitude = Double.NaN;
    private int selectedMethod = 3;
    private int selectedSchool = 0;
    private boolean notificationPrompted = false;
    private boolean exactAlarmPrompted = false;
    private LocationManager locationManager;
    private LocationListener locationListener;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        buildScreen();
        readIntent(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        readIntent(intent);
    }

    private void buildScreen() {
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setGravity(Gravity.CENTER_HORIZONTAL);
        root.setPadding(dp(24), dp(34), dp(24), dp(24));
        root.setBackgroundColor(0xFFF3F6F3);

        TextView logo = new TextView(this);
        logo.setText("🕌");
        logo.setTextSize(52);
        logo.setGravity(Gravity.CENTER);
        root.addView(logo, new LinearLayout.LayoutParams(-1, dp(82)));

        TextView title = new TextView(this);
        title.setText("Adhan nativo · Masjid Al-Sunnah");
        title.setTextSize(22);
        title.setTextColor(0xFF0A4D2C);
        title.setGravity(Gravity.CENTER);
        title.setTypeface(null, android.graphics.Typeface.BOLD);
        root.addView(title, new LinearLayout.LayoutParams(-1, dp(58)));

        TextView details = new TextView(this);
        details.setText("La APK puede reproducir la grabación completa aunque cierres la web. Se programan Fajr, Dhuhr, Asr, Maghrib e Isha con la ubicación, el método y la escuela jurídica elegidos en la web. Necesita conexión a Internet para transmitir el audio. Si también mantienes activo el aviso push «al entrar el horario» de la web, recibirás ambos avisos; desactívalo en Ajustes de la web si quieres evitar el duplicado.");
        details.setTextSize(15);
        details.setTextColor(0xFF4F6254);
        details.setGravity(Gravity.CENTER);
        root.addView(details, new LinearLayout.LayoutParams(-1, dp(132)));

        statusText = new TextView(this);
        statusText.setText("Muazzin seleccionado: " + PrayerAlarmScheduler.voiceName(selectedVoice));
        statusText.setTextSize(14);
        statusText.setTextColor(0xFF34483A);
        statusText.setGravity(Gravity.CENTER);
        LinearLayout.LayoutParams statusParams = new LinearLayout.LayoutParams(-1, dp(76));
        statusParams.topMargin = dp(12);
        root.addView(statusText, statusParams);

        Button activate = new Button(this);
        activate.setText("Activar Adhan en segundo plano");
        activate.setAllCaps(false);
        activate.setOnClickListener(v -> beginActivation());
        LinearLayout.LayoutParams activateParams = new LinearLayout.LayoutParams(-1, dp(56));
        activateParams.topMargin = dp(18);
        root.addView(activate, activateParams);

        Button disable = new Button(this);
        disable.setText("Desactivar Adhan nativo");
        disable.setAllCaps(false);
        disable.setOnClickListener(v -> {
            PrayerAlarmScheduler.disable(this);
            statusText.setText("Adhan nativo desactivado. Ya no se reproducirán alarmas.");
            Toast.makeText(this, "Alarmas de Adhan desactivadas.", Toast.LENGTH_SHORT).show();
        });
        LinearLayout.LayoutParams disableParams = new LinearLayout.LayoutParams(-1, dp(52));
        disableParams.topMargin = dp(8);
        root.addView(disable, disableParams);

        Button back = new Button(this);
        back.setText("Volver a la mezquita");
        back.setAllCaps(false);
        back.setOnClickListener(v -> {
            androidx.browser.customtabs.CustomTabsIntent tabs =
                new androidx.browser.customtabs.CustomTabsIntent.Builder().build();
            tabs.launchUrl(this, Uri.parse("https://mohaosam95-svg.github.io/mezquita-al-sunnah/"));
            finish();
        });
        LinearLayout.LayoutParams backParams = new LinearLayout.LayoutParams(-1, dp(50));
        backParams.topMargin = dp(8);
        root.addView(back, backParams);

        setContentView(root);
    }

    private void readIntent(Intent intent) {
        if (intent == null || intent.getData() == null) return;
        Uri data = intent.getData();
        String voice = data.getQueryParameter("voice");
        if (PrayerAlarmScheduler.isSupportedVoice(voice)) selectedVoice = voice;
        try {
            String method = data.getQueryParameter("method");
            String school = data.getQueryParameter("school");
            if (method != null) {
                int parsedMethod = Integer.parseInt(method);
                if (parsedMethod >= 0 && parsedMethod <= 99) selectedMethod = parsedMethod;
            }
            if (school != null) {
                int parsedSchool = Integer.parseInt(school);
                if (parsedSchool == 0 || parsedSchool == 1) selectedSchool = parsedSchool;
            }
            String lat = data.getQueryParameter("lat");
            String lon = data.getQueryParameter("lon");
            if (lat != null && lon != null) {
                double parsedLat = Double.parseDouble(lat);
                double parsedLon = Double.parseDouble(lon);
                if (parsedLat >= -90 && parsedLat <= 90 && parsedLon >= -180 && parsedLon <= 180) {
                    latitude = parsedLat;
                    longitude = parsedLon;
                }
            }
        } catch (NumberFormatException ignored) {
            latitude = Double.NaN;
            longitude = Double.NaN;
        }
        statusText.setText("Muazzin seleccionado: " + PrayerAlarmScheduler.voiceName(selectedVoice)
            + (hasCoordinates() ? "\nUbicación recibida correctamente." : "\nSe solicitará la ubicación del dispositivo."));
    }

    private void beginActivation() {
        if (Build.VERSION.SDK_INT >= 33
                && ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
                    != PackageManager.PERMISSION_GRANTED
                && !notificationPrompted) {
            notificationPrompted = true;
            ActivityCompat.requestPermissions(this,
                new String[]{Manifest.permission.POST_NOTIFICATIONS}, REQUEST_NOTIFICATIONS);
            return;
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && !canScheduleExactAlarms()
                && !exactAlarmPrompted) {
            exactAlarmPrompted = true;
            new AlertDialog.Builder(this)
                .setTitle("Permitir horarios precisos")
                .setMessage("Para que el Adhan suene a la hora exacta, permite «Alarmas y recordatorios». Si lo omites, Android puede retrasar la reproducción.")
                .setPositiveButton("Abrir permiso", (dialog, which) -> {
                    try {
                        Intent settings = new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM,
                            Uri.parse("package:" + getPackageName()));
                        startActivityForResult(settings, REQUEST_EXACT_ALARM);
                    } catch (Exception error) {
                        continueActivation();
                    }
                })
                .setNegativeButton("Continuar sin precisión exacta", (dialog, which) -> continueActivation())
                .show();
            return;
        }
        continueActivation();
    }

    private boolean canScheduleExactAlarms() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) return true;
        AlarmManager alarms = (AlarmManager) getSystemService(ALARM_SERVICE);
        return alarms != null && alarms.canScheduleExactAlarms();
    }

    private void continueActivation() {
        if (hasCoordinates()) {
            activateWithLocation(latitude, longitude);
            return;
        }
        boolean fine = ContextCompat.checkSelfPermission(this, Manifest.permission.ACCESS_FINE_LOCATION)
            == PackageManager.PERMISSION_GRANTED;
        boolean coarse = ContextCompat.checkSelfPermission(this, Manifest.permission.ACCESS_COARSE_LOCATION)
            == PackageManager.PERMISSION_GRANTED;
        if (!fine && !coarse) {
            ActivityCompat.requestPermissions(this,
                new String[]{Manifest.permission.ACCESS_FINE_LOCATION,
                    Manifest.permission.ACCESS_COARSE_LOCATION}, REQUEST_LOCATION);
            return;
        }
        acquireLocation();
    }

    private void acquireLocation() {
        try {
            locationManager = (LocationManager) getSystemService(LOCATION_SERVICE);
            if (locationManager == null) {
                showLocationError();
                return;
            }
            Location best = null;
            List<String> providers = locationManager.getProviders(true);
            boolean fineGranted = ContextCompat.checkSelfPermission(this,
                Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED;
            for (String provider : providers) {
                if (!fineGranted && !LocationManager.NETWORK_PROVIDER.equals(provider)
                        && !LocationManager.PASSIVE_PROVIDER.equals(provider)) continue;
                Location candidate = locationManager.getLastKnownLocation(provider);
                if (candidate != null && (best == null || candidate.getTime() > best.getTime())) {
                    best = candidate;
                }
            }
            if (best != null && System.currentTimeMillis() - best.getTime() < 12L * 60L * 60L * 1000L) {
                activateWithLocation(best.getLatitude(), best.getLongitude());
                return;
            }
            if (providers.isEmpty()) {
                showLocationError();
                return;
            }
            statusText.setText("Obteniendo la ubicación del dispositivo…");
            locationListener = new LocationListener() {
                @Override
                public void onLocationChanged(Location location) {
                    if (location != null) {
                        latitude = location.getLatitude();
                        longitude = location.getLongitude();
                        removeLocationUpdates();
                        activateWithLocation(latitude, longitude);
                    }
                }
                @Override public void onStatusChanged(String provider, int status, Bundle extras) {}
                @Override public void onProviderEnabled(String provider) {}
                @Override public void onProviderDisabled(String provider) {}
            };
            for (String provider : providers) {
                if (!fineGranted && !LocationManager.NETWORK_PROVIDER.equals(provider)
                        && !LocationManager.PASSIVE_PROVIDER.equals(provider)) continue;
                locationManager.requestLocationUpdates(provider, 1000L, 0f, locationListener, Looper.getMainLooper());
            }
            handler.postDelayed(() -> {
                if (locationListener != null) {
                    removeLocationUpdates();
                    showLocationError();
                }
            }, 20000L);
        } catch (SecurityException error) {
            showLocationError();
        }
    }

    private void removeLocationUpdates() {
        if (locationManager != null && locationListener != null) {
            try {
                locationManager.removeUpdates(locationListener);
            } catch (SecurityException ignored) {}
        }
        locationListener = null;
    }

    private void activateWithLocation(double lat, double lon) {
        latitude = lat;
        longitude = lon;
        statusText.setText("Calculando los horarios de oración…");
        PrayerAlarmScheduler.enable(this, lat, lon, selectedVoice, selectedMethod, selectedSchool,
            message -> runOnUiThread(() -> statusText.setText(message)));
    }

    private boolean hasCoordinates() {
        return !Double.isNaN(latitude) && !Double.isNaN(longitude)
            && latitude >= -90 && latitude <= 90
            && longitude >= -180 && longitude <= 180;
    }

    private void showLocationError() {
        statusText.setText("No se pudo obtener la ubicación. Activa la ubicación del dispositivo y vuelve a intentarlo.");
        Toast.makeText(this, "Se necesita la ubicación para calcular las horas de oración.", Toast.LENGTH_LONG).show();
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == REQUEST_NOTIFICATIONS) {
            beginActivation();
        } else if (requestCode == REQUEST_LOCATION) {
            boolean granted = false;
            for (int result : grantResults) {
                if (result == PackageManager.PERMISSION_GRANTED) granted = true;
            }
            if (granted) acquireLocation();
            else showLocationError();
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == REQUEST_EXACT_ALARM) {
            if (canScheduleExactAlarms()) {
                statusText.setText("Permiso de alarmas concedido.");
            } else {
                statusText.setText("Se continuará con alarmas aproximadas; Android puede retrasarlas.");
            }
            continueActivation();
        }
    }

    @Override
    protected void onDestroy() {
        removeLocationUpdates();
        super.onDestroy();
    }

    private int dp(int value) {
        return Math.round(value * getResources().getDisplayMetrics().density);
    }
}
