#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
bt="${BUILD_TOOLS:-${ANDROID_HOME:?}/build-tools/36.0.0}"
unsigned=out/DraBornDubai-unsigned.apk
version="$(sed -n 's/.*android:versionName="\([^"]*\)".*/\1/p' android/AndroidManifest.xml)"
target="out/DraBornDubai-v$version.apk"
"$bt/apksigner" sign --ks "${DBD_KEYSTORE:?}" --ks-key-alias draborndubai --ks-pass env:DBD_STORE_PASS --v4-signing-enabled false --out "$target" "$unsigned"
"$bt/apksigner" verify --verbose --print-certs "$target" | tee out/verification.txt
grep -q 'Signer #1 certificate SHA-256 digest: e39924e2890c4b4d0f76fd77eac4c5b1ebdf77453ec14da9f9a75ca6bced1ab9' out/verification.txt
"$bt/zipalign" -c -P 16 4 "$target"
