#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
B="${BUILD_TOOLS:-$ANDROID_HOME/build-tools/35.0.0}"
J="${ANDROID_JAR:-$ANDROID_HOME/platforms/android-35/android.jar}"
A=app/src/main
D=$(mktemp -d)
mkdir -p "$D"/{gen,classes,dex,tests}
sed 's/<manifest /<manifest package="in.cartwatch.mobile" /;s/<application /<application android:debuggable="true" /' "$A/AndroidManifest.xml" > "$D/AndroidManifest.xml"
"$B/aapt2" compile --dir "$A/res" -o "$D/res.zip"
"$B/aapt2" link -I "$J" -o "$D/base.apk" --manifest "$D/AndroidManifest.xml" --min-sdk-version 26 --target-sdk-version 35 --version-code 2 --version-name 0.2 --java "$D/gen" "$D/res.zip"
java com.sun.tools.javac.Main -encoding UTF-8 -source 8 -target 8 -bootclasspath "$J:$B/core-lambda-stubs.jar" -d "$D/classes" $(find "$A/java" "$D/gen" -name '*.java')
java com.sun.tools.javac.Main -cp "$D/classes" -d "$D/tests" RulesTest.java
java -ea -cp "$D/classes:$D/tests" in.cartwatch.mobile.RulesTest
"$B/d8" --min-api 26 --lib "$J" --output "$D/dex" $(find "$D/classes" -name '*.class')
zip -qj "$D/base.apk" "$D/dex/classes.dex"
"$B/zipalign" -f 4 "$D/base.apk" "$D/aligned.apk"
K="${DEBUG_KEY:-$D/debug.jks}"
if [ ! -f "$K" ]; then keytool -genkeypair -keystore "$K" -storepass android -keypass android -alias androiddebugkey -keyalg RSA -keysize 2048 -validity 3650 -dname "CN=Android Debug,O=CartWatch,C=IN"; fi
APK=CartWatch-Android-debug.apk
"$B/apksigner" sign --ks "$K" --ks-pass pass:android --ks-key-alias androiddebugkey --out "$APK" "$D/aligned.apk"
"$B/apksigner" verify --verbose "$APK"
"$B/zipalign" -c 4 "$APK"
"$B/aapt2" dump badging "$APK" | head -30 || true
sha256sum "$APK"
