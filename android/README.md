# CartWatch for Android · 0.2

Separate native Java prototype. Android 8.0 (API 26) through the Android 15 target (API 35). No dependency on Chrome, a desktop extension, an account or a server.

## First run

On a test device, open the signed debug APK with Android’s package installer if local testing is permitted. This build is for evaluation. A different signing key may require uninstalling the previous build, which removes its local data.

1. On a product in Myntra, Amazon or Flipkart, choose Share and CartWatch. If the app shares a format Android does not send as plain text, use Add product and paste the HTTPS link instead.
2. Check the link, name, exact variant, observed price, target and product type. Prices are in INR. An incoming share only fills a draft. Cancel discards it.
3. Use Record price to enter the next observation for that exact link and variant. A quantity, model or colour change should be a separate entry.
4. Follow categories in Deals. It lists active items with lower prices filtered by store, category or event. Pause and Resume control eligibility.
5. Settings offers optional local notifications. A first save, unchanged price, increase, paused item or above-target price produces no notification. The alert setting applies to all active items. Disabling alerts in CartWatch does not revoke the Android permission.
6. Use Remove for one variant or Settings → Clear local data to erase all items and preferences.

## Supported links

Common Myntra /ID/buy paths, Amazon India and US /dp/ASIN, /gp/product/ASIN and /gp/aw/d/ASIN paths, and Flipkart /p/ product paths including a pid are supported. Prices are entered in rupees even for Amazon.com. The parser strips fragments and query tracking. Selected short links on amzn.in, amzn.to, a.co, fkrt.it, dl.flipkart.com, myntr.it and myntra.app.link are retained as opaque links. They are not resolved or verified. Check the destination when you open one. Prefer the full product URL. Other formats may be rejected. A short link and a full URL can create separate entries.

## Privacy and limitations

App-private preferences hold product links, names, variants, category choices, timestamps, current / previous distinct / lowest prices, targets, paused state and alert preference. These are not an encrypted vault. Android backup is disabled in the manifest. Draft values may survive activity recreation. Opening a store sends the link to an external app. Device notification settings determine what others can see. There is no Internet permission, broad file access, order import, account login, advertising, analytics, price polling or automatic product scraping.

## Build

Open this directory in Android Studio with JDK 17 or 21, SDK 35 and Gradle 8.9 for Android Gradle Plugin 8.7.3. There is no bundled Gradle wrapper. Alternatively on Linux with JDK 21, zip and Android SDK Build Tools 35.0.0 installed, set ANDROID_HOME and run `bash build-debug.sh`. The latter path was used for the distributed APK. Override BUILD_TOOLS and ANDROID_JAR with absolute paths if necessary. It compiles resources, runs Java assertions, compiles dex, aligns and signs a debug APK. Set DEBUG_KEY to a persistent private debug keystore path to reuse that signing identity for your own test updates. The distributed build’s private key is excluded. Never use the debug key for production.

CartWatch.svg contains the original editable artwork. The matching adaptive launcher layers are in app/src/main/res. See TESTS.md for test coverage.

## Festival plans

Tag a variant in the watchlist or editor and follow events in Deals. Followed plans appear first. Amounts are compared to the last different price you saved, with percentages rounded down to tenths. Your shopping tags do not assert any merchant promotion. Android has no merchant feed importer or automatic scanner. Open store launches your saved URL in an external app.
