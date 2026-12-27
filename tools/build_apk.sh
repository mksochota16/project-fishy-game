#!/usr/bin/env bash
# Build the Android app (dist/fishy-lagoon.apk) without Gradle or Node.
# Needs: Android SDK (build-tools + a platform), JDK 11+, Python 3 with Pillow.
# The signing key is created once at ~/.android/fishy-lagoon.keystore.
# KEEP THAT FILE: updates must be signed with the same key to install over
# the old app (uninstalling the app deletes its save).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SDK="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-$HOME/Android/Sdk}}"
BT="${BUILD_TOOLS:-$(ls -d "$SDK"/build-tools/* | sort -V | head -n1)}"
PLATFORM="${PLATFORM:-$(ls -d "$SDK"/platforms/android-* | sort -V | grep -m1 android-34 || ls -d "$SDK"/platforms/android-* | sort -V | tail -n1)}"
if [ -d "$HOME/.local/opt/jdk-17/bin" ]; then export PATH="$HOME/.local/opt/jdk-17/bin:$PATH"; fi

KEYSTORE="${KEYSTORE:-$HOME/.android/fishy-lagoon.keystore}"
KS_PASS="${KS_PASS:-fishylagoon}"
OUT="$ROOT/dist/fishy-lagoon.apk"
B="$ROOT/android/build"

echo "SDK build-tools: $BT"
echo "Platform:        $PLATFORM"

rm -rf "$B"
mkdir -p "$B"/{assets/www,res,compiled,classes,dex,gen} "$ROOT/dist"

# 1. game files
cp "$ROOT"/index.html "$ROOT"/styles.css "$ROOT"/manifest.webmanifest "$B/assets/www/"
cp -r "$ROOT"/src "$ROOT"/icons "$B/assets/www/"

# 2. resources + launcher icons generated from icons/icon-512.png
cp -r "$ROOT"/android/res/. "$B/res/"
python3 - "$ROOT/icons/icon-512.png" "$B/res" <<'PY'
import sys, os
from PIL import Image
src, res = sys.argv[1], sys.argv[2]
img = Image.open(src).convert('RGBA')
for name, px in [('mdpi', 48), ('hdpi', 72), ('xhdpi', 96), ('xxhdpi', 144), ('xxxhdpi', 192)]:
    d = os.path.join(res, f'mipmap-{name}')
    os.makedirs(d, exist_ok=True)
    img.resize((px, px), Image.LANCZOS).save(os.path.join(d, 'ic_launcher.png'))
PY

VERSION_CODE=$(( $(date +%s) / 60 - 29000000 ))   # minutes, grows with every build
VERSION_NAME="1.0.$(git -C "$ROOT" rev-list --count HEAD 2>/dev/null || echo 0)"

"$BT/aapt2" compile --dir "$B/res" -o "$B/compiled/res.zip"
"$BT/aapt2" link -o "$B/unsigned.apk" \
  -I "$PLATFORM/android.jar" \
  --manifest "$ROOT/android/AndroidManifest.xml" \
  --min-sdk-version 24 --target-sdk-version 34 \
  --version-code "$VERSION_CODE" --version-name "$VERSION_NAME" \
  -A "$B/assets" \
  --java "$B/gen" \
  "$B/compiled/res.zip"

# 3. code
javac --release 11 -nowarn -d "$B/classes" -cp "$PLATFORM/android.jar" \
  "$B"/gen/com/fishylagoon/app/R.java \
  "$ROOT"/android/src/com/fishylagoon/app/*.java
"$BT/d8" --min-api 24 --lib "$PLATFORM/android.jar" --output "$B/dex" \
  $(find "$B/classes" -name '*.class')
(cd "$B/dex" && zip -q -j "$B/unsigned.apk" classes.dex)

# 4. align + sign
if [ ! -f "$KEYSTORE" ]; then
  echo "Creating signing key at $KEYSTORE (back this file up!)"
  mkdir -p "$(dirname "$KEYSTORE")"
  keytool -genkeypair -keystore "$KEYSTORE" -alias fishy -keyalg RSA -keysize 2048 \
    -validity 10000 -storepass "$KS_PASS" -keypass "$KS_PASS" \
    -dname "CN=Fishy Lagoon" >/dev/null
fi
"$BT/zipalign" -f -p 4 "$B/unsigned.apk" "$B/aligned.apk"
"$BT/apksigner" sign --ks "$KEYSTORE" --ks-key-alias fishy \
  --ks-pass "pass:$KS_PASS" --key-pass "pass:$KS_PASS" \
  --out "$OUT" "$B/aligned.apk"
"$BT/apksigner" verify "$OUT"

echo "Built $OUT ($VERSION_NAME, code $VERSION_CODE, $(du -h "$OUT" | cut -f1))"
