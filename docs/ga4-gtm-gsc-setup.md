# GA4, Google Tag Manager and Search Console — configuration steps

The existing setup is preserved. GTM container `GTM-MRN4WNCB` (a Google tag for GA4 `G-LZX7JEBMTK`)
is loaded by the same snippet at the top of `<head>` on all 41 pages. The only addition is one line,
explained in §3, that does nothing on the live domain.

## 1. Mark `generate_lead` as the key event (GA4, needs Editor)

1. GA4 → **Admin** (gear) → property *Menopause India* (`G-LZX7JEBMTK`).
2. **Data display → Key events → New key event**, enter `generate_lead` exactly, **Save**.
   This works before the event has been received.
   Once it has been received, it also appears under **Data display → Events**, where its star/toggle is on.
3. Counting method: open the ⋮ menu on the key event → **Change counting method → Once per event**
   (the default). The site already de-duplicates (below), so each event is one real lead.
4. Do **not** also mark `guide_lead`, `newsletter_signup` or `care_enquiry` as key events. They fire
   alongside `generate_lead` for the same lead, and marking them would double-count. To report by
   type, use the `lead_type` parameter:
5. **Data display → Custom definitions → Create custom dimension** (Scope: Event), one each for
   `lead_type`, `form_type`, `source`, `guide_slug`, `region`. Do not register `submission_id`
   (unique per lead; it is only for de-duplication checks in DebugView/BigQuery).
6. Optional: `purchase` is currently the only key event and the site has no purchases. Leave it
   unless the client wants it removed.

## 2. Conversion de-duplication: what was verified

* `generate_lead` fires **only after** the server confirms the lead (`{success:true}`), at most once
  per `submissionId`. The ID is reused across retries, and double clicks are blocked while the
  request is in flight.
* Evidence, browser e2e with GTM stubbed: fail followed by retry gives exactly 1 `generate_lead`
  (guide, contact, newsletter); a failed submission gives 0.
* Evidence, **real GTM container**, with every Google hit intercepted and blocked so nothing
  reached GA4: 2 leads produced exactly 2 `generate_lead`, 1 `guide_lead`, 1 `care_enquiry`. Each
  carries `lead_type, submission_id, form_type, source, guide_slug?, region`.

## 3. No PII to GA, and isolated test traffic

**PII audit, real container, hits blocked:**

* Test email and phone values typed into the forms appeared in **0** GA4 requests (URLs and bodies).
* **0** hits carried hashed user data.
* `page_location` values were plain paths: forms POST with `fetch`, so nothing reaches the URL.

**Recommendation (client decision):** the container has *automatic user-provided data
collection* switched on. It scans pages for emails and phone numbers for enhanced conversions.
It attached nothing in our test, but turning it off removes the risk entirely:

* GA4 **Admin → Data collection and modification → Data collection → User-provided data
  collection** → turn off "Automatically detect user-provided data".
* Alternatively, add the exclusion selectors `.form, .newsletter`.
* Keep it on only if Google Ads enhanced conversions are in use.

**Isolated testing.** `index.html` adds, *before* `gtag('js')`:

```js
if (!/^(www\.)?themenopauseindia\.com$/.test(location.hostname)) gtag('set', { traffic_type: 'internal' });
```

* Every hit from previews, `*.vercel.app` URLs and local runs carries `traffic_type=internal`.
  The test showed **12/12 hits flagged**, including the first page view and automatic events.
  Verified: the same build served under the production hostname sends **no** flag.
* This only takes effect once the client switches GA4's built-in filter on:
  **Admin → Data collection and modification → Data filters → "Internal Traffic"** (created
  automatically). It must match the parameter value `internal`. Set **Filter state: Active**.
  * Testing state first is fine. Matching events then get the dimension "Test data filter name"
    instead of being dropped.
  * Active filters exclude data permanently, so only preview/test hits are affected. The live
    domain never sets the flag.
* Automated tests never load GTM at all: the local test server stubs it.
* To watch preview events live, open the preview through **Tag Assistant**
  (tagassistant.google.com), which shows them in GA4 **DebugView**.

**GTM container changes:** none required. Publish access is needed only if the client wants changes
made inside the container. Read access is enough to audit it.

## 4. Search Console

**Existing verification (checked 16 Dec 2026, read-only):**

* No `google-site-verification` TXT record on `themenopauseindia.com`, `www.` or `_google.`.
* No verification `<meta>` tag in the live HTML, and no `google*.html` file.

So the property is either verified through **Google Analytics or Google Tag Manager**, or
unverified. A Domain property can't be in use, because it needs a TXT record that doesn't exist.
Both GA and GTM methods depend on the GTM snippet in `<head>`, which is unchanged and still the
first element in `<head>`. `VITE_GSC_VERIFICATION` remains available if an HTML-tag method is
preferred later. Nothing that could hold a verification record is removed by this branch
(`public/` diff: only `_redirects`).

**Sitemap ready for submission after deploy:**

* `https://www.themenopauseindia.com/sitemap.xml` has 40 canonical URLs, with no redirects, 404s
  or noindex pages.
* `robots.txt` points to it.

Right after deploy:

1. GSC → property → **Sitemaps** → submit `sitemap.xml`. Remove an old sitemap entry if it points
   to a different file.
2. **URL Inspection** → request indexing for `/`, `/learn`, `/podcast`, `/blogs`.
3. Re-check **Pages** after 3–7 days.

**Permissions needed:**

| Service | Who | Exact permission |
|---|---|---|
| Search Console | property `https://www.themenopauseindia.com/` (or `sc-domain:themenopauseindia.com`) | **Full user**: submit sitemaps, inspect URLs, see reports. **Owner** only if a property must be created/verified or users added. |
| GA4 | property `G-LZX7JEBMTK` | **Editor**: key events, custom dimensions, data filter, user-provided-data setting |
| GTM | container `GTM-MRN4WNCB` | **Read** for audit; **Publish** only if container changes are wanted |
| If no verified GSC property exists | — | Owner verifies via the GTM method: needs GTM **Publish** (or GA **Editor** for the GA method) |
