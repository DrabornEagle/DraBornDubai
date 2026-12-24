#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
sdk="${ANDROID_HOME:?Set ANDROID_HOME}"
bt="${BUILD_TOOLS:-$sdk/build-tools/36.0.0}"
platform="${ANDROID_JAR:-$sdk/platforms/android-36/android.jar}"
build="$(mktemp -d)"
trap 'rm -rf "$build"' EXIT
mkdir -p "$build"/{classes,dex,res/drawable-nodpi} out
cp -r android/res/* "$build/res/"
cp web/media/icon.png "$build/res/drawable-nodpi/icon.png"
"$bt/aapt2" compile --dir "$build/res" -o "$build/res.zip"
"$bt/aapt2" link -I "$platform" --manifest android/AndroidManifest.xml -A web --min-sdk-version 26 --target-sdk-version 36 -o "$build/raw.apk" "$build/res.zip"
ecj="${ECJ_JAR:-$build/ecj.jar}"
if [[ ! -f "$ecj" ]]; then
  curl --retry 3 -fsSL https://repo.maven.apache.org/maven2/org/eclipse/jdt/ecj/3.40.0/ecj-3.40.0.jar -o "$ecj"
fi
echo "05cc22a24e7982970f63a405fc6c820bc80b806f27f3c5a6236fc475f8f7152b  $ecj" | sha256sum -c -
java -jar "$ecj" -1.8 -g:none -proc:none -encoding UTF-8 -classpath "$platform" -d "$build/classes" android/src/*.java
"$bt/d8" --release --min-api 26 --lib "$platform" --output "$build/dex" $(find "$build/classes" -name '*.class')
(cd "$build/dex"; zip -Xq -0 ../raw.apk classes.dex)
"$bt/zipalign" -f -P 16 4 "$build/raw.apk" out/DraBornDubai-unsigned.apk
"$bt/aapt" dump badging out/DraBornDubai-unsigned.apk > "$build/check"
head -5 "$build/check"
grep -q "package: name='com.draborneagle.draborndubai'" "$build/check"
