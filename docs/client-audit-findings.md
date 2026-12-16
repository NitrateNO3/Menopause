# Client audit findings: verified against code and production

**Site:** https://www.themenopauseindia.com/
**Audited:** 16 December 2026
**Code audited:** `recovery/production-baseline` (`e009981`). This branch is byte-identical to production; see `production-baseline-recovery.md`.

> **Source of findings.** The client report `MenopauseIndiaAudit.pdf` (2 pages, 15 checklist items) has been reconciled line by line against this document: see `audit-resolution-tracker.md` → *Cross-check against the client PDF*. Each finding was reproduced against the live site. Additional issues found during the audit are marked **[NEW]**.
>
> **Items the PDF raised beyond the engagement brief:**
> - Guest credits and video links on content that draws on an interview. The two skin and hair guides are based on Dr. Jaishree Sharad's episode.
> - Short Learn answers linking to the detailed blogs on signs, stages and sleep.
> - A shared tracker linking each episode to its articles, search clicks and indexing status.
> - The specific expansion topics: Indian diets, weight, strength training, mood, smoking, hormone therapy and intimate health.
>
> All four are listed as 3.12–3.15 below.

Severity: **Critical** (breaks indexing, leads or data), **High** (material SEO or analytics impact), **Medium**, **Low**.

## 0. Pre-condition: production source not in Git **[NEW], Critical**

| | |
|---|---|
| Evidence | Live bundle has 12 blogs, 3 guides, GTM and `/api/contact`. GitHub `main` has 4 blogs and none of the others. The domain belongs to a Vercel account this team cannot access. |
| Root cause | The 5 Dec 2026 deploy was made from an unpushed local copy into a different Vercel account. |
| Status | Frontend recovered byte-identical (`recovery/production-baseline`). The `/api/contact` function source is still missing. |

## 1. Technical SEO

| # | Finding | Reproduced on live | Root cause | Severity |
|---|---|---|---|---|
| 1.1 | Sitemap URLs use the wrong domain | All 24 `<loc>` entries are `https://www.menopauseindia.com/...` | `scripts/generate-sitemap.mjs` falls back to `menopauseindia.com` when `VITE_SITE_URL` is unset, and it was unset in production | Critical |
| 1.2 | `robots.txt` points to the wrong sitemap | `Sitemap: https://www.menopauseindia.com/sitemap.xml` | Same fallback | Critical |
| 1.3 | Canonical URLs are wrong | After JS runs, `<link rel=canonical>` is `https://www.menopauseindia.com/...`. In raw HTML there is no canonical at all | `site.config.js` uses the same wrong fallback. Canonical exists only client-side | Critical |
| 1.4 | OG / Twitter / article metadata are wrong or unfinished | Raw HTML has `og:image` = `%VITE_SITE_URL%/brand/og-image.png` (literal placeholder). There is no `og:title`, `og:url`, `twitter:title`, `twitter:image` or `article:*` tags. JS-rendered tags point to the wrong domain | Vite only substitutes `%VITE_*%` when the variable is defined. Per-page tags are client-side only | Critical |
| 1.5 | Placeholder URLs, logos and sharing images | Organization JSON-LD in raw HTML has `"url": "%VITE_SITE_URL%"` and `"logo": "%VITE_SITE_URL%/brand/brandmark.png"` | Same | High |
| 1.6 | Titles and descriptions are not unique | Every URL returns the identical HTML: title "Menopause India — Menopause support…" and the same description | SPA: one `index.html` for all routes | Critical |
| 1.7 | Article content needs JavaScript | `curl /learn/signs-of-perimenopause` returns an empty `<div id="root">`. No headings or body | Client-side rendering only, with no SSR or prerender | Critical |
| 1.8 | Non-existent pages return 200 | `/this-page-does-not-exist` and `/learn/nonexistent` return **200** | `vercel.json` rewrites every path to `/index.html`. `NotFound` is client-side only (soft 404) | High |
| 1.9 | Structured data | Organization JSON-LD has placeholders. Article and BlogPosting JSON-LD exist only after JS and name an Organization as author, with no `datePublished`, `image` or `dateModified`. FAQPage is fine on blogs | As above, plus no date or author data in content | High |
| 1.10 | Internal linking | 8 internal blog→blog links, all valid. There are **no** links blog↔Learn, content→podcast episodes or content→guides. The 3 homepage stage cards all go to `/learn` | Content model has no related-content field | Medium |
| 1.11 | WhatsApp share and Copy Link on the 7 Learn pages | Both buttons work. **But** the shared URL is `https://www.menopauseindia.com/learn/...` (wrong domain), and WhatsApp's preview scraper gets the generic home metadata with a broken `%VITE_SITE_URL%` image | Wrong `site.url`; no per-page OG in raw HTML | High |
| 1.12 **[NEW]** | Duplicate URLs with trailing slash | `/about/` returns 200 (same content as `/about`) | No `trailingSlash` setting | Low |
| 1.13 **[NEW]** | Duplicate head tags after JS | Template `description` and `og:*` stay alongside the React-hoisted per-page tags, so there are two descriptions | Static tags in `index.html` duplicate the ones in `Seo.jsx` | Medium |

## 2. Analytics and lead tracking

| # | Finding | Reproduced | Root cause | Severity |
|---|---|---|---|---|
| 2.1 | Lead conversion fires before submission succeeds | `submitForm()` calls `track('generate_lead')` **before** `fetch('/api/contact')`. Failed submissions still count | Event placement in `src/lib/forms.js` | Critical |
| 2.2 | Duplicate conversions on retry or repeat | 1 failure + 1 successful retry = **2** `generate_lead` events. There is no idempotency guard. The button is disabled while sending, but an Enter-key resubmit can race it | Same | Critical |
| 2.3 | Guide downloads, newsletter and enquiries are not separated | Every form sends the same `generate_lead`, differing only in `form_type` (`phone`/`newsletter`). The guide gate is indistinguishable from the phone form, because both are `type: 'phone'` | Single generic event | High |
| 2.4 **[NEW]** | Duplicate `page_view` | Live landing page sends **2** `page_view` hits to GA4 `G-LZX7JEBMTK`, measured in the browser | The Google tag's enhanced measurement (history page views) plus the app's manual `trackPageView()` | High |
| 2.5 **[NEW]** | Enhanced-measurement `form_submit` fires on failed or invalid submits | Container has `__ccd_em_form` enabled | GA4 data-stream setting | Medium (client action) |
| 2.6 **[NEW]** | `generate_lead` is not a key event | Container conversion rules mark only `purchase` | GA4 admin setting | High (client action) |
| 2.7 **[NEW]** | Automatic user-provided-data (email/phone) collection is ON | `__ogt_1p_data_v2` with auto email/phone/address enabled | GA4 setting. It needs a privacy-policy disclosure and consent review | Medium (client/legal) |
| 2.8 | Consent checkbox pre-ticked | "I agree to Menopause India contacting me…" defaults to **checked** (`useState(true)`) | `PhoneForm.jsx` | High (compliance) |
| 2.9 | International users can't get guides | The guide gate requires a valid 10-digit **Indian** mobile (`normaliseIndianMobile`) | `PhoneForm.jsx` validation | High |
| 2.10 | Search Console | No `google-site-verification` meta and no DNS TXT record (DNS is on Vercel DNS). It may be verified through GA/GTM; this cannot be confirmed without account access | `VITE_GSC_VERIFICATION` unset | Medium (client access) |
| 2.11 **[NEW]** | `/api/episodes` returns 502 on every home load (console error) | YouTube's RSS endpoint now returns 503 for this channel | External feed deprecated or blocked | Medium |

## 3. Podcast and content

| # | Finding | Reproduced | Root cause | Severity |
|---|---|---|---|---|
| 3.1 | 15 full-length episodes have no pages on the site | @MenopauseIndia has exactly **15** long-form videos (4 Apr to 12 Dec 2026) and 48 Shorts. The site has no episode pages, and the `Podcast.jsx` file is empty | Never built | High |
| 3.2 | Homepage podcast button opens a short clip | Hero "Watch the podcast" opens `latest.youtubeId` from `/api/episodes`. That uses the **channel** RSS feed, which includes Shorts, so "latest" was often a Short. The value is cached in `localStorage` | Feed is channel-wide, not full-episodes only | High |
| 3.3 | Footer YouTube link | Footer "Podcast on YouTube" links to one old video (`0l94cxdrNzM`), not the channel | `Footer.jsx` uses `episodes[0]` | Medium |
| 3.4 | Outdated episode links on About | "Watch the latest episode" goes to `0l94cxdrNzM` (26 Sep). Seven episodes have been published since | Static `episodes[0]` | Medium |
| 3.5 | Missing internal links between blogs, Learn, podcast and guides | See 1.10 | | Medium |
| 3.6 | Homepage stage links all go to `/learn` | All 3 stage cards link to `/learn` | Hard-coded | Medium |
| 3.7 | Broken external reference links | Checked 53 references: **1 broken** (ICMR-NIN Dietary Guidelines PDF, 404). 1 is bot-protected but valid (NIH ODS, Cloudflare challenge). 4 PubMed links return 203 (valid) | External site moved the file | Medium |
| 3.8 | No authors, dates or clinical reviewers | No content has author, publication date or reviewer fields. The byline is "By the Menopause India team" | Content model | High (E-E-A-T, YMYL) |
| 3.9 | Review and corrections policy | None exists | | Medium (client approval) |
| 3.10 | Content expansion | Topics are to be taken from the PDF. Plan prepared from the current gap analysis | | Low |
| 3.11 | YouTube descriptions and pinned comments should link back to the site | Episode descriptions link only to Instagram | | Medium (client action) |
| 3.12 | (PDF) Guest credits and video links on content that draws on an interview | Both skin and hair guide PDFs credit Dr. Jaishree Sharad's episode; the Hair Care Pyramid is "adapted from" it. The site showed no credit, and the related-content map linked the Pyramid to a different episode (Dr. Geetika Mittal Gupta's) | No credit or source field in the content model | Medium |
| 3.13 | (PDF) Short Learn answers should link to the detailed blogs on signs, stages and sleep | The links existed only in the "Keep exploring" cards at the foot of the page | No direct Learn → blog link | Low |
| 3.14 | (PDF) Shared tracker linking each episode to its articles, search clicks and indexing status | None existed | | Medium |
| 3.15 | (PDF) Expand coverage of Indian diets, weight changes, strength training, mood, smoking, hormone therapy and intimate health; update existing articles where they already answer the question | 7 of 12 blogs are skin, hair or related nutrition (confirmed) | Content gap | Low (content) |

## 4. Performance and quality (Lighthouse baseline, production)

| Page | Device | Perf | A11y | BP | SEO | LCP | CLS | TBT |
|---|---|---|---|---|---|---|---|---|
| `/` | mobile | 77 | 96 | 96 | 100 | 4.9 s | 0 | 110 ms |
| `/` | desktop | 97 | 96 | 96 | 100 | 1.2 s | 0.001 | 0 ms |
| `/learn/signs-of-perimenopause` | mobile | 88 | 96 | 100 | 100 | 3.6 s | 0 | 30 ms |
| `/learn/signs-of-perimenopause` | desktop | 100 | 96 | 100 | 100 | 0.4 s | 0.003 | 0 ms |
| `/blogs/perimenopause-vs-menopause` | mobile | 97 | 96 | 100 | 100 | 2.0 s | 0.011 | 40 ms |
| `/blogs/perimenopause-vs-menopause` | desktop | 100 | 96 | 100 | 100 | 0.4 s | 0.008 | 0 ms |

Lighthouse SEO shows 100 because Lighthouse executes JavaScript; non-JS crawlers and social scrapers see an empty page (1.7).

Issues found **[NEW]**:

- Render-blocking CSS (about 560 ms on mobile).
- No preconnect to `i.ytimg.com`.
- Colour-contrast failures (`.bubble--2`, `.logo__top`, `.chapters__num`).
- `label-content-name-mismatch` on the logo link and shelf books.
- Console error from `/api/episodes` (502).
