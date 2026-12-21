# Upgrade CartWatch to 0.14.0 in Windows Chrome

Version 0.6 has no shopping button. Check the installed version first.

1. Open chrome://extensions, enable Developer mode, and find CartWatch. Note its ID and open Details to locate the existing unpacked folder. Leave the extension installed. Do not clear its storage.
2. Extract the Windows install ZIP to a temporary folder. The ZIP contains manifest.json at its root. Copy **all** extracted files into the existing folder that already contains CartWatch’s manifest.json. Replace matching files. Do not put them in an extra nested folder. If using GitHub’s source ZIP, copy the contents of extension/ only.
3. Click Reload on the existing CartWatch card. Verify version 0.14.0, the same ID and the saved list. For a first installation only, use Load unpacked and select the folder directly containing manifest.json. A different path can create a second identity and an empty watchlist.
4. Refresh an ordinary public product page at https://www.myntra.com in a regular Chrome window. Open CartWatch from Chrome’s Extensions menu. Choose Settings → Shopping button → On and allow access to www.myntra.com. This is separate from category learning.
5. Click Check placement and close the popup. Look for the lime tag and dark chart near the upper third of the right edge. If covered, close overlays. Check the extension’s site access, refresh the product tab and retry. Login, bag, checkout, payment and order pages are intentionally excluded.
6. Click the tag for a price check or the chart for Deals. **View Deal** opens the listed product in a new retailer tab. **Open CartWatch full dashboard** opens an extension tab. If no price drops are recorded, use Visit a store, or add an item to Watchlist and record a subsequent lower observation. No automatic price collection.

Chrome may open the dashboard directly if it cannot open an action popup. The toolbar remains available if the site button cannot be injected. If placement still fails, report the version, Check placement message and a public product path without query parameters. Never share sign-in, order or checkout details.
