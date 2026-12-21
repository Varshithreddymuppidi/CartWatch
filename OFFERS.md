# Optional merchant files

CartWatch 0.11 has no linked live feed. Use only an export you have permission to use. The local adapter accepts a normalized subset inspired by the [merchant sale price fields](https://support.google.com/merchants/answer/6324471?hl=en). It does not download data, authenticate the sender or establish a merchant partnership.

Under Deals → Import store offers, check the source permission box and select a UTF-8 JSON file up to 100,000 bytes. A valid file replaces the previous file’s local rows. An invalid file leaves the previous rows intact. Clear offers deletes those rows. No alerts, automatic shopping actions or changes to price history result from importing. Existing category counts still use their own CSV importer.

Each of 1–80 objects in the top-level array must have exactly these keys.

| Field | Required value |
| --- | --- |
| title, variant | Plain text, 1–100 and 1–80 characters respectively |
| category | Footwear, Tops, Bottoms, Dresses, Bags or Accessories |
| link | Canonical HTTPS product URL. www.myntra.com public product path ending in /ID/buy, www.amazon.in/dp/ASIN or www.flipkart.com/slug/p/id with optional uppercase alphanumeric pid. No affiliate tags, redirectors or fragments |
| price, sale_price | Positive integers in paise up to 1,000,000,000. The source's reference price must exceed its sale price |
| currency, availability | INR and in_stock |
| checked_at, starts_at, ends_at | UTC Unix milliseconds. Use the source's actual check time and offer window. No future checks. End must follow start and check |
| event | Empty string, Diwali, Festive season, Republic Day, Holi or Onam. Only use an event explicitly identified in authorized source data |

Links and variants must be unique as a pair. The adapter excludes offers more than six hours old, future offers and expired rows. The interface counts them separately. Dates and availability come from your file and remain unverified. Confirm the exact product, price, stock, conditions and eligibility at the retailer.

Follows and personal plans are preferences, never evidence that a merchant is running a festival promotion. The desktop product tracker remains specific to Myntra. Amazon and Flipkart are supported only in the local file viewer.
