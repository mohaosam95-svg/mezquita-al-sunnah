#!/usr/bin/env bash
set -Eeuo pipefail

ALIAS="alsunnah-release"
OUT_DIR="${HOME}/.config/masjid-al-sunnah"
KEYSTORE="${OUT_DIR}/release.jks"
BASE64_FILE="${OUT_DIR}/release-keystore.base64"

fail() { printf 'ERROR: %s\n' "$*" >&2; exit 1; }
command -v keytool >/dev/null 2>&1 || fail "No se encuentra keytool. Instala OpenJDK en Termux: pkg install openjdk-17"
command -v base64 >/dev/null 2>&1 || fail "No se encuentra base64."

if [[ -e "$KEYSTORE" || -e "$BASE64_FILE" ]]; then
  printf 'Ya existe una clave de firma en %s\n' "$OUT_DIR"
  printf 'No la sobrescribo: perderla impediría actualizar la APK firmada.\n'
  exit 1
fi

mkdir -p "$OUT_DIR"
chmod 700 "$OUT_DIR"
umask 077
printf 'Crear clave permanente de firma Android para Masjid Al-Sunnah\n'
printf 'Alias: %s\n' "$ALIAS"
printf 'La contraseña debe tener al menos 6 caracteres. No la envíes por chat.\n\n'
read -r -s -p "Contraseña del almacén (ANDROID_KEYSTORE_PASSWORD): " STORE_PASS; printf '\n'
[[ ${#STORE_PASS} -ge 6 ]] || fail "La contraseña del almacén debe tener al menos 6 caracteres."
read -r -s -p "Repite la contraseña del almacén: " STORE_PASS_CONFIRM; printf '\n'
[[ "$STORE_PASS" == "$STORE_PASS_CONFIRM" ]] || fail "Las contraseñas no coinciden."
read -r -s -p "Contraseña de la clave (ANDROID_KEY_PASSWORD, puede ser la misma): " KEY_PASS; printf '\n'
[[ ${#KEY_PASS} -ge 6 ]] || fail "La contraseña de la clave debe tener al menos 6 caracteres."
read -r -s -p "Repite la contraseña de la clave: " KEY_PASS_CONFIRM; printf '\n'
[[ "$KEY_PASS" == "$KEY_PASS_CONFIRM" ]] || fail "Las contraseñas no coinciden."

keytool -genkeypair -v -keystore "$KEYSTORE" -storetype JKS -storepass "$STORE_PASS" -keypass "$KEY_PASS" -alias "$ALIAS" -keyalg RSA -keysize 3072 -validity 10000 -dname "CN=Masjid Al-Sunnah, OU=Android, O=Masjid Al-Sunnah, L=Valdepenas, ST=Ciudad Real, C=ES" >/dev/null
keytool -list -keystore "$KEYSTORE" -storepass "$STORE_PASS" -alias "$ALIAS" >/dev/null || fail "No se pudo verificar la clave recién creada."
base64 < "$KEYSTORE" | tr -d '\n' > "$BASE64_FILE"
chmod 600 "$KEYSTORE" "$BASE64_FILE"

printf '\nClave creada y verificada.\n'
printf 'Archivo privado: %s\n' "$KEYSTORE"
printf 'Base64 para GitHub Secret: %s\n' "$BASE64_FILE"
printf 'Alias: %s\n' "$ALIAS"
printf '\nCrea estos secretos en GitHub > Settings > Secrets and variables > Actions:\n'
printf 'ANDROID_KEYSTORE_BASE64 = contenido completo del archivo %s\n' "$BASE64_FILE"
printf 'ANDROID_KEYSTORE_PASSWORD = contraseña del almacén que acabas de introducir\n'
printf 'ANDROID_KEY_ALIAS = %s\n' "$ALIAS"
printf 'ANDROID_KEY_PASSWORD = contraseña de la clave que acabas de introducir\n'
printf '\nNo subas los archivos .jks ni .base64 al repositorio. Guarda una copia cifrada de la clave .jks.\n'
unset STORE_PASS STORE_PASS_CONFIRM KEY_PASS KEY_PASS_CONFIRM
