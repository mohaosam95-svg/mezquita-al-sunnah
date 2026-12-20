import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const read = path => readFileSync(join(root, path), "utf8");

test("la APK mantiene un identificador Android estable y usa Chrome Custom Tabs", () => {
  const gradle = read("android/app/build.gradle");
  const activity = read("android/app/src/main/java/org/alsunnah/masjid/MainActivity.java");
  const manifest = read("android/app/src/main/AndroidManifest.xml");
  assert.match(gradle, /applicationId 'org\.alsunnah\.masjid'/);
  assert.match(gradle, /versionCode =/);
  assert.match(gradle, /versionName =/);
  assert.match(activity, /CustomTabsIntent/);
  assert.match(activity, /https:\/\/mohaosam95-svg\.github\.io\/mezquita-al-sunnah\//);
  assert.match(manifest, /android\.permission\.INTERNET/);
  assert.doesNotMatch(activity, /android\.webkit\.WebView/);
});

test("el actualizador comprueba versiones, descarga el APK y solicita instalación sobre la app", () => {
  const activity = read("android/app/src/main/java/org/alsunnah/masjid/MainActivity.java");
  const manifest = read("android/app/src/main/AndroidManifest.xml");
  assert.match(activity, /releases\/latest/);
  assert.match(activity, /versionCode > installedVersionCode\(\)/);
  assert.match(activity, /DownloadManager/);
  assert.match(activity, /FileProvider\.getUriForFile/);
  assert.match(activity, /ACTION_VIEW/);
  assert.match(activity, /canRequestPackageInstalls/);
  assert.match(manifest, /REQUEST_INSTALL_PACKAGES/);
  assert.match(manifest, /androidx\.core\.content\.FileProvider/);
});

test("las compilaciones de release usan una firma externa y una versión creciente", () => {
  const gradle = read("android/app/build.gradle");
  const workflow = read(".github/workflows/android-apk.yml");
  const keyScript = read("scripts/generate-android-signing-key.sh");
  assert.match(gradle, /ANDROID_KEYSTORE_PATH/);
  assert.match(gradle, /ANDROID_KEYSTORE_PASSWORD/);
  assert.match(gradle, /ANDROID_KEY_ALIAS/);
  assert.match(gradle, /ANDROID_KEY_PASSWORD/);
  assert.match(workflow, /github\.run_number/);
  assert.match(workflow, /Masjid-Al-Sunnah\.apk/);
  assert.match(workflow, /gh release create/);
  assert.match(keyScript, /keytool -genkeypair/);
  assert.match(keyScript, /base64 -w 0/);
  assert.match(read(".gitignore"), /\*\.jks/);
  assert.match(read(".gitignore"), /\*\.base64/);
});


test("el widget Android muestra la próxima oración y se actualiza al recalcular horarios", () => {
  const provider = read("android/app/src/main/java/org/alsunnah/masjid/PrayerWidgetProvider.java");
  const scheduler = read("android/app/src/main/java/org/alsunnah/masjid/PrayerAlarmScheduler.java");
  const manifest = read("android/app/src/main/AndroidManifest.xml");
  const layout = read("android/app/src/main/res/layout/prayer_widget.xml");
  const compactLayout = read("android/app/src/main/res/layout/prayer_widget_small.xml");
  const info = read("android/app/src/main/res/xml/prayer_widget_info.xml");
  assert.match(provider, /AppWidgetProvider/);
  assert.match(provider, /widget_prayer_schedule/);
  assert.match(provider, /getLaunchIntentForPackage/);
  assert.match(scheduler, /PrayerWidgetProvider\.refreshAll/);
  assert.match(manifest, /PrayerWidgetProvider/);
  assert.match(layout, /widget_schedule/);
  assert.match(compactLayout, /widget_next_name/);
  assert.match(compactLayout, /widget_next_time/);
  assert.match(provider, /OPTION_APPWIDGET_MIN_WIDTH/);
  assert.match(provider, /R\.layout\.prayer_widget_small/);
  assert.match(info, /android:minWidth="110dp"/);
  assert.match(info, /appwidget-provider/);
});
