# CartWatch v0.14.0

The illustrated welcome screen introduces the price watch. Try demo to see the chart draw using fictional prices. Settings → Animations follows the device’s reduced-motion preference by default. Choose Off to disable motion in CartWatch.

Run `node motion-fixture.cjs` with playwright-core and @sparticuz/chromium to check animation playback, saved preferences and reduced motion with simulated Chrome APIs.

[Android 0.2 source and build instructions](android/README.md) · [Android test report](android/TESTS.md)

Desktop Chrome, opt-in Myntra shopping companion. No account, telemetry, checkout access, affiliate links, automated browsing or all-sites permission.

[Windows update and shopping button instructions](WINDOWS.md). Choose View Deal to open a retailer product in a new tab. Open CartWatch full dashboard opens a dedicated extension page.


## Previous orders first

1. Open your Myntra Orders list in a regular Chrome tab. From that tab, open the CartWatch **toolbar popup → Deals → Previous orders → Read Myntra orders**. Review the suggested product types, uncheck anything you do not want saved, then choose **Use selected types**. The dashboard can show the results but cannot read another tab. Use **Forget order scan** to remove the scan.
2. The one-time reader supports public product links inside visibly delivered order cards on www.myntra.com/my/orders or /orders. It ignores hidden or ambiguous cards and counts each product once. There is no paging or automatic sync. Tested with synthetic cards only. Actual retailer markup may differ. If nothing is recognised, mark a watchlist item bought or choose **Import previous purchases** and a minimal CSV. Supported headers are product_type,quantity and product_type,quantity,status. Only Delivered or Completed rows in the latter count. Use a supported label such as Running shoes, Shirts or Bags. Do not include order IDs or personal data.
3. Open **CartWatch full dashboard**. Exact previous types rank above related categories, followed by all other eligible results. Product-type matching uses title and product-path words. For each type we take the largest count across confirmations, order scan and CSV to reduce overlap. Repeating an import replaces its own source. Within a tier, stronger purchase matches, followed events, followed categories, percentage reduction, freshness and rupee savings determine the order.

## Deals and festival plans

Start on Watchlist. Choose an optional festival for each saved variant. Open Deals to follow Diwali, Festive season, Republic Day, Holi or Onam, then filter by store, category or event. Event follows apply within each order priority group. No sale dates or prices are assumed.

A recorded drop compares the latest amount against the preceding distinct price of the same variant. Percentages round down to one decimal. The latest confirmation time, previous observation and target are shown. This is a difference between observations, not a guaranteed checkout saving. Paused and purchased entries are excluded from Deals. Optional desktop alerts apply to a newly recorded target crossing, never file imports or festival follows. Alerts include product details and your planning label if selected.

[Merchant file format](OFFERS.md) covers opt-in local offer imports. No live promotion provider is connected.

For the missing shopping button, open a supported public www.myntra.com product tab. In CartWatch → Settings turn Shopping button on and grant site access. Choose Check placement. If blocked, close overlays, refresh the product and retry. This checks the right edge of the active tab. Actual store changes or Chrome policies can still affect placement.

## Interests
Read PRIVACY.md before enabling learning. The manual watchlist works with learning off.

1. Save a variant in Track. Check its suggested type on the watchlist and change the dropdown if needed. Unsupported links default to Unclassified.
2. In Deals → Manage interests select one or more types. Click a selected type again to unfollow it.
3. Optional learning needs its own Enable learning action and Chrome site access. Load a supported product page in an active tab, then reopen CartWatch. The worker only recognises a subset of URL patterns on www.myntra.com. Background tabs, single-page route changes without a completed load and unknown categories may be missed. Use Clear views to reset or Turn off & clear to stop.
4. Use Record price on that same variant. The digest lists active variants whose latest distinct observed price fell from the prior price and is at or below target. This secondary digest uses the same purchase priority and also includes followed and recently viewed types. Reconfirming the same amount updates the check time without adding a chart point. No live deal feed or automatic price polling.
5. Mark bought records your confirmation and pauses that variant. Undo bought leaves the watch status unchanged. Resume to watch again. Removing the row removes its purchase label too. The shopping profile counts distinct purchased listings per category, recalculated from current local confirmations. Paused items can be updated manually and remain accessible under All items. They are excluded from target counts, the digest and new alerts.

## Try it
1. Extract the ZIP. In desktop Chrome, go to chrome://extensions, enable Developer mode, choose Load unpacked, and select the extracted extension/ folder. If you already loaded a previous version, replace files in the existing unpacked directory and click Reload to retain its locally saved watchlist. Loading a different path may use a different extension identity.
2. Open the toolbar popup and click Try demo for a fictional price history. Try At target. Your real watchlist is not changed by the demo.
3. Visit a Myntra product page. Open the popup and choose **Track a product → Show on page** to display or dismiss the price shelf. Choose **Read Myntra tab** to prefill product details when detectable, or paste the link and enter prices. Verify the exact size and colour yourself before saving.
4. To log a new price, open the watched item and choose Record price. A notification can fire at a newly recorded drop through your target if you enable optional alerts. No automatic checks while away.

This prototype uses a small set of product-page selectors. It refuses ambiguous prices, and a prefilled price is not a verified offer for the selected variant. Size-specific offers, shipping, stock, coupons and bank discounts can change; check the merchant before buying. Myntra mobile app, native carts, other stores and automatic background price refresh are out of scope.

Tests: node --test *.test.mjs

## v0.4 interface
The illustrated welcome screen gives way to saved items and filter counts. The dashed line shows your current target across the chart. The solid line connects only recorded prices. Expand Price history for dates and amounts. Up to 60 variants and the last 40 distinct observations per variant are kept. Lowest includes the initial observation and retained history.
 
Settings lets you change the theme and turn optional desktop alerts on or off. Browser and OS notification settings also apply. Remove asks for confirmation before deleting the item and its history.

## Quick Chrome check
In a fresh Chrome test profile, load the extension as above. Try demo, filter by At target and exit. From a public Myntra product, use Track a product → Read Myntra tab. Check the details, save, close and reopen the popup and verify the saved entry. Try Show on page twice to check opening and closing. For a notification check, opt in and use a fictional manual entry with a price above target followed by Record price below target. Turn alerts off and remove the test entry.

## v0.5 branding
The editable logo is extension/logo.svg. The popup uses this file directly. The page panel includes the same geometry locally in page.mjs. Toolbar icons are rasterized at 16, 32, 48 and 128 px. Light appearance uses white, and System follows your device.

## Browser fixture
For development only, browser-fixture.cjs uses playwright-core 1.49 and @sparticuz/chromium 131 in an isolated Linux workspace. With these available, run node browser-fixture.cjs from a fresh output directory using the script's full path. It writes PNG files to the working directory. It routes popup assets locally and simulates browser APIs including host consent, tabs, storage and extension messaging. It runs the real worker module and popup code, with fictional products. This does not test Chrome's extension lifecycle, native prompts, actual notifications or live site compatibility.

## Category deal matching prototype
Specific types are inferred from a confirmed item’s supported public product path (for example Polo shirts, Running shoes). Unclear cases fall back to the broad category. This engine accepts normalized, authorized merchant offers, rejects stale/expired/out-of-stock offers, ranks by confirmed type and explicit follows, and selects opted-in, deduplicated alerts. The demo section previews fictional offers only. The independent local JSON importer labels file offers as unverified. A licensed provider and fresh data would be required for live offers. Run node --test *.test.mjs.

## v0.9 simpler navigation and imports
Three main tabs: Watchlist, Deals, Settings. Track is a button within Watchlist. In Deals → Previous orders, choose Import previous purchases, then a UTF-8 CSV with exactly product_type,quantity columns, prepared from completed purchases. It works across stores if the counts are normalized to supported types; there is no direct order syncing. Only aggregate counts are saved, replacing the last import. Clear removes counts. Matching uses the larger of imported and confirmed counts instead of assuming they are disjoint. Preview sample deals remains fictional.

## Shopping button and startup badge
Turn on Settings → Shopping button to grant optional Myntra site access. A compact launcher appears on supported public Myntra shopping/product pages, never checkout or account paths. Click the lime tag to compare the visible price with MRP. Track this product opens a review form on Chrome 127+. Use the toolbar manually if Chrome blocks the popup. The chart opens Deals. Turning off removes the widget; learning remains separate. The toolbar badge counts unpaused, unbought watchlist drops at target recorded within 24 hours, refreshed on startup and saved changes. It does not imply background checks, live merchant offers or deal discovery.

Patch: public product paths now accept plus signs and URL-encoded spaces in brand names; encoded path separators remain blocked.

The launcher is now docked near the upper third of the right edge. Opening the popup while shopping can restore the launcher and show its placement status in Settings.

The optional chrome-fixture.cjs uses CHROME_BIN pointing to Chrome for Testing and playwright-core, with a fresh temporary profile. The native site-access step needs a grant. A skipped grant is not evidence that placement works.
