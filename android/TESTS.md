# CartWatch Android 0.2 · Verification report

**Build passed. Device testing is pending.**

Artifact: CartWatch-Android-debug.apk, 46447 bytes. SHA-256
`6c0710011e293be2b014e4b2a87c6db3911f65cc66a6783d079d324e75ee545b`

## Checks performed

- Compiled native Java and Android resources against API 35 with OpenJDK 21 and Android Build Tools 35.0.0. AAPT2, javac, D8, zipalign and apksigner completed. Compiler warnings concerned Java 8 compatibility flags and deprecated APIs.
- Verified APK v2 and v3 signatures using apksigner, 4-byte alignment with zipalign, archive integrity with unzip and native activity references in classes.dex using dexdump.
- Inspected the compiled manifest. Package in.cartwatch.mobile, min SDK 26, target SDK 35, MAIN / LAUNCHER and SEND / text/plain. Only POST_NOTIFICATIONS is declared. The APK is debuggable and signed for testing.
- Confirmed packaged launcher, radar illustration, six tiles and three navigation icons. CartWatch-Logo.png and Artwork.png are vector artwork renders, not Android screenshots.
- Java assertions passed on a desktop JVM using the same compiled Rules class used for dex. Covered Myntra, India Amazon and Flipkart full links, four short-link forms, removal of tracking parameters, rejection of seven unsafe or unsupported inputs, currency conversion, invalid amounts, case/spacing and distinct variants. Tested the alert decision for a qualifying drop, disabled alerts, pause, first save, unchanged amount, increase and above-target price.
- The initial test caught a rejected Flipkart /s/ short link. Fixed and reran the complete test set against the final source.

## Still to verify on Android

This environment had no Android emulator, hardware virtualisation device or connected phone. No installation, Android UI execution, actual retailer share, external navigation, process restart, runtime notification prompt or delivery was verified. The Gradle build path was not exercised. No order data or live store data was used.

Suggested device smoke test using fictional entries:

1. Install the debug APK in a test profile. Verify icon, opening view and all three bottom tabs. Check narrow screens and larger text.
2. Share each full link in RulesTest.java as plain text. Check the draft, cancel once, then confirm a fictional variant for ₹899 with a ₹750 target. Confirm the first save is silent. Try rotation and relaunch.
3. Follow its category in Deals. Turn on alerts, grant permission if prompted, then record ₹704. Check a ₹195 drop, the Deals card and one local notification.
4. Repeat ₹704, then pause and record ₹690. Neither action should notify. Resume and check the feed. Verify a different variant stays separate.
5. Deny notifications, clear local data, relaunch and verify an empty watchlist. Check that invalid share text cannot save an item by itself.

Version 0.2 adds JVM assertions for percentage rounding, tiny savings and price increases. All assertions passed. The signer certificate SHA-256 matches v0.1. On device, also check event persistence, store and event filters and followed plans after relaunch. No Android emulator or device was available.
