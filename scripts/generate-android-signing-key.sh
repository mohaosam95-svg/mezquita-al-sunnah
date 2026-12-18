#!/data/data/com.termux/files/usr/bin/bash
set -euo pipefail

KEY_ALIAS="alsunnah-release"
KEYSTORE_PATH="${1:-$HOME/masjid-al-sunnah-release.jks}"
BASE64_PATH="${KEYSTORE_PATH}.base64"

if ! command -v keytool >/dev/null 2>&1; then
  echo "No encuentro keytool. Instala OpenJDK en Termux: pkg install openjdk-17"
  exit 1
fi

if [ -e "$KEYSTORE_PATH" ]; then
  echo "Ya existe $KEYSTORE_PATH. No lo voy a sobrescribir."
  echo "Guárdalo bien: es la firma permanente de todas las futuras APK."
  exit 1
fi

mkdir -p "$(dirname "$KEYSTORE_PATH")"

echo "Vas a crear la clave permanente de firma de Masjid Al-Sunnah."
echo "Cuando keytool lo solicite, utiliza una contraseña segura y guárdala."
keytool -genkeypair -v \
  -keystore "$KEYSTORE_PATH" \
  -alias "$KEY_ALIAS" \
  -keyalg RSA \
  -keysize 4096 \
  -validity 10000 \
  -dname "CN=Masjid Al-Sunnah, O=Masjid Al-Sunnah, L=Valdepenas, ST=Ciudad Real, C=ES"

base64 -w 0 "$KEYSTORE_PATH" > "$BASE64_PATH"

echo
echo "Keystore creado: $KEYSTORE_PATH"
echo "Copia el contenido de este archivo al secreto ANDROID_KEYSTORE_BASE64:"
echo "$BASE64_PATH"
echo
echo "Alias: $KEY_ALIAS"
echo "Guarda también la contraseña del almacén y la contraseña de la clave."
echo "NO subas el .jks ni el .base64 a GitHub ni los envíes por el chat."
