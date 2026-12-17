# Analytics validation report

**Branch:** `fix/client-website-seo-audit` (`3baa0e7`)
**Tested:** 16 December 2026
**Properties preserved:**
- GTM container `GTM-MRN4WNCB`. The snippet in `index.html` is unchanged.
- This container is a Google-tag container for the GA4 measurement ID **`G-LZX7JEBMTK`**.

No new analytics tools, properties or paid services were added.

## 1. Current setup (audited from the live container)

| Item | Live configuration |
|---|---|
| Tag loading | `index.html` loads `gtm.js?id=GTM-MRN4WNCB`. The site pushes events to `window.dataLayer` |
| GA4 enhanced measurement | On: page views on history change, scrolls, outbound clicks, file downloads, form interactions and video engagement |
| Automatic user-provided data collection | **On** (email, phone, address detection) |
| Key events (conversions) | Only `purchase`. **`generate_lead` is not marked as a key event** |
| Search Console verification | No `google-site-verification` meta tag and no DNS TXT record found. It may be verified through the GA4/GTM link or a domain property; this needs account access to confirm |

## 2. Defects found and fixed in code

| # | Defect (before) | Fix (after) | File |
|---|---|---|---|
| 2.1 | `generate_lead` was pushed **before** `fetch('/api/contact')`, so failed submissions counted as leads | `submitForm()` now resolves only when the API returns `ok` **and** `{success: true}`. Tracking runs only after that | `src/lib/forms.js` |
| 2.2 | A failure followed by a successful retry gave **2** conversions, and fast repeat submits could race | Each form instance creates a `submissionId` (UUID), **reused across retries** and sent to the API. `trackLeadSuccess()` keeps a set of tracked ids and never fires twice for one id. An in-flight ref guard blocks concurrent submits | `src/lib/analytics.js`, `PhoneForm.jsx`, `NewsletterForm.jsx` |
| 2.3 | Guide downloads, newsletter sign-ups and care enquiries were one indistinguishable event | One `generate_lead` (for the key event) **plus** a type-specific event. See the event reference below | `analytics.js`, forms, `Learn.jsx`, `LeadModal.jsx` |
| 2.4 | **2 `page_view` hits per landing** (enhanced measurement plus the app's manual `trackPageView`) | Manual `page_view` removed. GA4 enhanced measurement (history change) sends exactly one per load and per route change | `RouteEffects.jsx`, `analytics.js` |
| 2.5 | Consent checkbox pre-ticked (`useState(true)`) | Unticked by default. The user must actively tick it | `PhoneForm.jsx` |
| 2.6 | Guides required a 10-digit Indian mobile, so international visitors couldn't get one | An "Outside India? Continue with email only" toggle. Email is required, phone is optional (any country code), and the WhatsApp field is hidden. The payload carries `region: "international"` | `PhoneForm.jsx`, `forms.js` |
| 2.7 | `/api/episodes` 502 on every home load (console error, plus a wasted request) | Episodes come from curated build-time data, with no runtime feed | `useEpisodes.js`, `content/episodes.js` |

## 3. Event reference (after)

| Event | When it fires | Key parameters |
|---|---|---|
| `generate_lead` | Once per **successful** submission of any lead form | `lead_type` (`guide_download` / `newsletter` / `care_enquiry`), `submission_id`, `form_type`, `source`, `region` |
| `guide_lead` | Together with `generate_lead` when the form gates a guide | as above + `guide_slug` |
| `newsletter_signup` | Together with `generate_lead` for the newsletter form | as above |
| `care_enquiry` | Together with `generate_lead` for the phone and updates forms that are not guide gates (contact page, lead modal without a guide) | as above |
| `resource_gate_open` | The guide's gate modal is opened | `title`, `slug` |
| `resource_download` | The guide PDF link is clicked (after the gate, or directly for returning leads) | `title`, `slug`, `file_name` |
| `share` | WhatsApp or Copy Link share button on Learn and blog pages | `method`, `item_id` |
| `podcast_play` | The embedded episode video is played | `video_id`, `video_title` |
| `lead_popup_shown` | The timed lead modal is shown | — |
| `page_view` | Sent by GA4 enhanced measurement only | — |

Personal data (name, email, phone) is **never** put in dataLayer events.

## 4. Test evidence (automated browser suite: tests 1–22 below; the full suite is 28/28, with tests 23–28 in `seo-validation-report.md` §13)

Tests were run with headless Chrome (`puppeteer-core`) against the production build served by a local server that emulates the Vercel routing rules.

**Test setup:**
- **GA4 isolation:** GTM is replaced by a stub, so **no test hits reached the real GA4 property**.
- **Mock `/api/contact`:** it can be set to fail N times, to test retries.
- **Event capture:** events are read from `window.dataLayer`.

| # | Test | Result |
|---|---|---|
| 1 | All 41 pages load with 0 console or hydration errors, and exactly 1 title, 1 description and 1 canonical | Pass |
| 2 | Contact page: consent checkboxes unticked by default | Pass (`[false, false]`) |
| 3 | Failed submission fires **no** `generate_lead` | Pass (`[]`) |
| 4 | Fail, then successful retry → **exactly 1** `generate_lead` | Pass |
| 5 | Care enquiry tracked as `care_enquiry` with `lead_type=care_enquiry` | Pass |
| 6 | Server received exactly 1 successful submission | Pass |
| 7 | Same `submissionId` reused across the retry, so the backend can deduplicate | Pass |
| 8 | 5 rapid submits → 1 request and 1 `generate_lead` | Pass (`requests=1`) |
| 9 | Newsletter: fail + retry → 1 `generate_lead` + 1 `newsletter_signup` | Pass |
| 10 | Guide gate: consent unticked by default | Pass |
| 11 | International visitor gets the guide with **email only** | Pass (download link `/guides/menopause-101-starter-guide.pdf` shown) |
| 12 | Guide lead → `generate_lead(lead_type=guide_download)` + `guide_lead` + `resource_gate_open` | Pass |
| 13 | Guide download click → `resource_download` | Pass |
| 14 | Server payload for an international lead: `phone: ""`, `region: "international"` | Pass |
| 15 | An invalid Indian mobile is still rejected, with a hint pointing to the email-only option | Pass |
| 16 | The app pushes no manual `page_view` | Pass |
| 17 | WhatsApp share and Copy Link correct on all 7 Learn pages | Pass |
| 18 | Home "Watch the podcast" → latest full episode page | Pass (`/podcast/supplements-protein-strength-training-after-40`) |
| 19 | Home stage links → 3 distinct destinations | Pass |
| 20 | Footer YouTube link → channel `@MenopauseIndia` | Pass |
| 21 | About "Watch the latest episode" → latest episode page | Pass |
| 22 | JavaScript disabled: blog content renders and is visible | Pass |

**Before (production, measured in the browser):**
- Landing sent 2 `page_view` hits.
- `generate_lead` was pushed before the network request.
- The consent box was pre-ticked.
- The guide gate rejected non-Indian numbers.

## 5. Backend requirement: `/api/contact` (blocker)

The `/api/contact` serverless function runs on production, but **its source is not in the repository or in any account we can access**. Before deploying this branch to production, the client or the original developer must supply it, or restore it to `api/contact.js`. Without it, **every lead form fails**.

Once supplied, check that it:
1. Accepts `phone: ""` when `region: "international"` and an email is present. Validation must not reject international leads.
2. Accepts and ideally stores the new `submissionId`, `region` and `lead_type`-related fields. Using `submissionId` as an idempotency key prevents duplicate rows on a retry.
3. Returns JSON `{ "success": true }` on success and a non-2xx status on failure. The client relies on this contract.

## 6. Manual actions in GA4, GTM and Search Console (client, needs account access)

| # | Action | Where | Why |
|---|---|---|---|
| M1 | Mark **`generate_lead`** as a key event. Optionally also `guide_lead`, `newsletter_signup` and `care_enquiry`, if they should be reported as separate conversions | GA4 → Admin → Events / Key events | Today only `purchase` is a key event, so leads are not reported as conversions |
| M2 | Register custom dimensions: `lead_type`, `source`, `region` (event scope) | GA4 → Admin → Custom definitions | To break leads down in reports |
| M3 | Consider turning **off** "Form interactions" in enhanced measurement | GA4 → Data streams → Enhanced measurement | Its automatic `form_submit` fires on every submit attempt, including failed ones, which duplicates the accurate custom events |
| M4 | Review **automatic user-provided data collection**, and disclose it in the privacy policy if kept | GA4 → Data streams → Configure tag settings → User-provided data | It collects hashed email and phone automatically; this needs a consent and legal review under India's DPDP Act |
| M5 | Confirm Search Console ownership of `https://www.themenopauseindia.com`. A Domain property is preferred. If a meta tag is needed, set `VITE_GSC_VERIFICATION` in Vercel and redeploy | Search Console | No verification signal was found in the HTML or DNS |
| M6 | After the production deploy, **submit** `https://www.themenopauseindia.com/sitemap.xml` and remove any old sitemap on the wrong domain | Search Console → Sitemaps | The old sitemap listed `menopauseindia.com` URLs |
| M7 | After deploy, use **URL Inspection** on 3–4 key URLs and request indexing. Check the "Pages" report for soft-404 and duplicate-canonical items clearing over the following weeks | Search Console | To confirm Google sees the new canonicals and content |
| M8 | Test in GA4 **DebugView** on production after deploy. Expect 1 `page_view` per navigation and 1 `generate_lead` per successful lead | GA4 → DebugView | Final confirmation on the real property |
