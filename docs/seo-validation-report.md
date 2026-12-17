# SEO validation report

**Branch:** `fix/client-website-seo-audit` (`3baa0e7`)
**Preview deployment:** `https://menopause-q9umtgh3t-hiringquenchmark-1423s-projects.vercel.app` (Vercel, *Preview* target, protected by Vercel SSO)
**Tested:** 16 December 2026
**Baseline for comparison:** live production (`https://www.themenopauseindia.com`) and a local build of `recovery/production-baseline`. The local build is byte-identical to production.

> The preview is on the `hiringquenchmark-1423s-projects/menopause` Vercel project. That project is linked to `NitrateNO3/Menopause`, with `main` as its production branch. It is **not** the project serving the live domain, which sits in a Vercel account we have no access to. Nothing was deployed to production.

## 1. Build output

| Check | Result |
|---|---|
| Pages prerendered | 40 routes (6 static, 7 Learn, 12 blogs, 15 podcast episodes) + `404.html` |
| Vercel build log | `prerendered 40 pages + 404.html for https://www.themenopauseindia.com; sitemap.xml has 40 URLs` |
| Unique `<title>` per page | 40/40. The build **fails** on a duplicate or missing title or description |
| Unique meta description per page | 40/40 |
| `%VITE_*` placeholders in output | 0 (the build fails if any remain) |
| Domain occurrences in `dist/` | 577. All are `themenopauseindia.com`; there are 0 `menopauseindia.com` |
| JSON-LD blocks | 36, all of which parse. No placeholders |

## 2. HTTP status codes (preview deployment, fetched via `vercel curl`)

| URL | Before (production) | After (preview) |
|---|---|---|
| `/`, `/about`, `/learn`, `/blogs`, `/contact` | 200 | 200 |
| `/podcast` | 200 (empty soft page) | 200 |
| `/learn/signs-of-perimenopause`, `/learn/perimenopause-menopause-postmenopause` | 200 | 200 |
| `/blogs/perimenopause-vs-menopause`, `/blogs/signs-of-perimenopause-after-40` | 200 | 200 |
| `/podcast/hair-fall-hair-thinning-after-40`, `/podcast/supplements-protein-strength-training-after-40` | 200 (soft 404) | 200 |
| `/about/` (trailing slash) | **200** (duplicate) | **308 → `/about`** |
| `/index.html`, `/about.html` | 200 | **308 → `/`, `/about`** |
| `/this-page-does-not-exist` | **200** | **404** |
| `/learn/nonexistent`, `/blogs/nope`, `/podcast/nope` | **200** | **404** |
| `/sitemap.xml`, `/robots.txt` | 200 | 200 |
| `/guides/menopause-101-starter-guide.pdf` | 200 | 200 |
| `/api/contact` | 405 on GET (function exists) | **404: function source not in repository** (see the blocker in `final-client-audit-report.md`) |

The local emulation server reproduced the same results for all 41 HTML files and 44 internal hrefs, with 0 non-200 internal links.

## 3. Sitemap and robots.txt

| | Before | After |
|---|---|---|
| Sitemap URLs | 24, all on `https://www.menopauseindia.com` (wrong domain) | 40, all on `https://www.themenopauseindia.com` |
| Episode pages in sitemap | 0 | 15 |
| `lastmod` | One build date on every URL (`2026-12-05`) | Only where a real date exists: episodes use the YouTube publish date, and `/podcast` uses the latest episode date. Blogs and Learn pages have no `lastmod` until real publication dates are supplied |
| robots.txt `Sitemap:` | `https://www.menopauseindia.com/sitemap.xml` | `https://www.themenopauseindia.com/sitemap.xml` |

## 4. Canonical and social metadata

Raw HTML from the preview for `/blogs/perimenopause-vs-menopause`, fetched without JavaScript:

```html
<title data-ssr="">Perimenopause vs Menopause: Difference, Age and What to Expect | Menopause India</title>
<meta data-ssr="" name="description" content="Confused about perimenopause vs menopause? Learn the difference, …"/>
<link data-ssr="" rel="canonical" href="https://www.themenopauseindia.com/blogs/perimenopause-vs-menopause"/>
<meta … property="og:image" content="https://www.themenopauseindia.com/brand/og-image.png"/>
```

| Tag | Before (raw HTML) | After (raw HTML, every page) |
|---|---|---|
| `<title>` | Same home title on all URLs | Page-specific |
| `description` | Same on all URLs; duplicated after JavaScript runs | Page-specific; exactly 1 after hydration and after client navigation (browser-verified) |
| `canonical` | Missing; wrong domain after JavaScript | Absolute URL on the correct domain. `404` pages use `noindex, follow` and no canonical |
| `og:title/description/url/type/image/image:alt/locale/site_name` | Only `og:image`, as the literal `%VITE_SITE_URL%/brand/og-image.png` | All present |
| `twitter:card/title/description/image/image:alt` | Missing | All present |
| `article:published_time/modified_time/section/author` | Missing | Emitted **only** when the content has that field. Episodes have published time and section. Blogs and Learn pages have section only, until the client supplies dates and authors |

## 5. Content in the initial HTML (no JavaScript)

| Check | Before | After |
|---|---|---|
| `curl /learn/signs-of-perimenopause` | `<div id="root"></div>` (empty) | Full article: H1, headings, body |
| Browser with JavaScript **disabled**, `/blogs/perimenopause-vs-menopause` | Blank page | H1, 13 H2s, 2,110 words visible. 0 elements hidden by the `.reveal` animation, because a `<noscript>` style override covers it |
| Hydration | n/a | `hydrateRoot` on prerendered markup. 0 hydration warnings and 0 console errors across all 41 pages (automated browser run) |

## 6. Structured data

| Page type | Schema emitted |
|---|---|
| Home | `Organization` (name, url, logo, `sameAs` Instagram and YouTube) + `WebSite` |
| Learn article | `Article` + `BreadcrumbList`. Author falls back to the Organization. `datePublished`, `dateModified`, `reviewedBy` and `lastReviewed` are added only when supplied |
| Blog post | `BlogPosting` (keywords, `citation` built from the existing references) + `FAQPage` (existing) + `BreadcrumbList` |
| `/podcast` | `PodcastSeries` + `BreadcrumbList` |
| Episode | `PodcastEpisode` + `VideoObject` (thumbnail, `uploadDate`, ISO duration, `embedUrl`, `hasPart` `Clip`s from chapter timestamps) + `BreadcrumbList` |

All 36 blocks parse as JSON and contain no placeholders. **Recommended client step after deploy:** run 2–3 URLs of each type through Google's Rich Results Test. It needs a public URL, so it can't be run against the SSO-protected preview.

## 7. Internal linking

| | Before | After |
|---|---|---|
| Blog → blog | 8 links | 8 (unchanged) |
| Blog ↔ Learn, content → episodes, content → guides | 0 | Every blog, Learn and episode page has a "Keep exploring" block with at least one other content type. The mapping is two-way, in `src/content/related.js` |
| Top navigation | No podcast entry | "Podcast" added (existing nav style) |
| Home stage cards | All 3 → `/learn` | 3 distinct destinations (see the analytics report, test list) |
| Broken internal links | 0 | 0 (crawl of 41 pages, 44 unique internal hrefs) |

## 8. External references

53 unique external references were checked before and after.

| | Before | After |
|---|---|---|
| Broken | 1: the ICMR-NIN Dietary Guidelines PDF, now 404 | 0. Replaced with the official NIN guidelines page `https://www.nin.res.in/dietaryguidelines/index.html` |
| Bot-protected | NIH ODS (403 to scripts, behind a Cloudflare challenge). It opens normally in a browser | Unchanged, valid |
| 203 responses | 4 PubMed links (valid) | Unchanged |

## 9. Share buttons on the 7 Learn pages

Tested automatically in the browser on every Learn page:
- The WhatsApp button `href` contains `https://www.themenopauseindia.com/learn/<slug>`.
- Copy Link writes exactly that URL to the clipboard. A `textarea`/`execCommand` fallback was added for browsers without the async Clipboard API.

Result: **7/7 pass.** The same share row was added to the 12 blog posts.

WhatsApp shows link previews from the raw-HTML OG tags, which are now present per page. A real WhatsApp preview needs a public URL, so it should be confirmed once after the production deploy.

## 10. Lighthouse (before and after)

Two comparisons are given:
1. **Production (before)**, measured on the live CDN.
2. **Like-for-like local**: the baseline and fixed builds served by the same local Vercel-emulating server with gzip, with Google Tag Manager stubbed in both.

The preview can't be measured directly, because Lighthouse cannot pass Vercel SSO.

### Production (before)

| Page | Device | Perf | A11y | BP | SEO | LCP | CLS | TBT |
|---|---|---|---|---|---|---|---|---|
| `/` | mobile | 77 | 96 | 96 | 100 | 4.9 s | 0 | 110 ms |
| `/` | desktop | 97 | 96 | 96 | 100 | 1.2 s | 0.001 | 0 ms |
| Learn: signs of perimenopause | mobile | 88 | 96 | 100 | 100 | 3.6 s | 0 | 30 ms |
| Learn: signs of perimenopause | desktop | 100 | 96 | 100 | 100 | 0.4 s | 0.003 | 0 ms |
| Blog: perimenopause vs menopause | mobile | 97 | 96 | 100 | 100 | 2.0 s | 0.011 | 40 ms |
| Blog: perimenopause vs menopause | desktop | 100 | 96 | 100 | 100 | 0.4 s | 0.008 | 0 ms |

### Like-for-like local: baseline build → fixed build

| Page | Device | Perf | A11y | BP | SEO | LCP | CLS | TBT |
|---|---|---|---|---|---|---|---|---|
| `/` | mobile | 92 → 91 | 96 → 96 | **96 → 100** | 100 → 100 | 2.9 → 3.0 s | 0 → 0 | 10 → 20 ms |
| `/` | desktop | 100 → 100 | 96 → 96 | **96 → 100** | 100 → 100 | 0.7 → 0.6 s | 0.001 → 0.002 | 0 → 0 ms |
| Learn: signs of perimenopause | mobile | 95 → 95 | 96 → 96 | 100 → 100 | 100 → 100 | 2.6 → **2.4 s** | 0.013 → 0.013 | 0 → 0 ms |
| Learn: signs of perimenopause | desktop | 100 → 100 | 96 → 96 | 100 → 100 | 100 → 100 | 0.5 → 0.6 s | 0.003 → 0.003 | 0 → 0 ms |
| Blog: perimenopause vs menopause | mobile | 95 → 95 | 96 → 96 | 100 → 100 | 100 → 100 | 2.6 → **2.4 s** | 0.013 → 0.013 | 0 → 0 ms |
| Blog: perimenopause vs menopause | desktop | 100 → 100 | 96 → 96 | 100 → 100 | 100 → 100 | 0.6 → 0.5 s | 0.008 → 0.009 | 0 → 0 ms |
| Episode page (new) | mobile | n/a → 91 | n/a → 96 | n/a → 100 | n/a → 100 | 3.2 s | 0.008 | 10 ms |
| Episode page (new) | desktop | n/a → 100 | n/a → 96 | n/a → 100 | n/a → 100 | 0.7 s | 0.006 | 0 ms |

**Reading the results:**
- Performance is unchanged within run-to-run noise (±1–2 points), even though every page now ships its full article HTML.
- Best practices on the home page went from 96 to 100, because the `/api/episodes` 502 console error is gone.
- Article LCP improved slightly, because the text is in the HTML and doesn't wait for JavaScript.
- Lighthouse's SEO score was already 100 before, because Lighthouse runs JavaScript. The real SEO gains are in sections 2–7, for crawlers and social scrapers that don't run JavaScript.
- The remaining gap between production mobile and local mobile on `/` comes from production loading the real GTM/GA4 tag (TBT 110 ms).

### Audits still failing after the fixes

| Audit | Status |
|---|---|
| `errors-in-console` | **Fixed** (was failing on `/` desktop and mobile) |
| `label-content-name-mismatch` (logo link, shelf books) | **Fixed** |
| `color-contrast` | **Remaining. Needs a brand decision.** The failing elements are all the brand pink `#ef5da2` (`--rose`): the hero `<em>` on `#fff8f4` (2.95:1), white text on pink bubbles and the ribbon (3.1:1), and the WhatsApp button. WCAG AA needs 4.5:1 for small text. The brief says not to change brand colours, so these were left as they are. Options for the client: (a) use the existing deeper brand tone `--rose-deep` for small text on light backgrounds, or (b) keep the pink and accept the AA gap. `.chapters__num` already uses `--rose-deep` |

## 11. Core Web Vitals

- **Lab (Lighthouse, above):** LCP ≤ 3.2 s on throttled mobile, CLS ≤ 0.013, TBT ≤ 20 ms locally. All are within "good" for CLS and TBT.
- **Field data (CrUX):** Field data can only be judged 28 days after the production deploy; check it in Search Console → Core Web Vitals or PageSpeed Insights.

## 12. Regression checks

- **Visual:** Home, Learn, Blog, Contact and About were compared in the browser against production. Identical, apart from the intentional changes: the Podcast nav item, the byline area, "Keep exploring" cards and the share row on blogs. Rebuilt CSS uses only existing tokens and classes.
- **Content:** all 12 blogs, 7 Learn pages and 3 guide PDFs are present. The PDFs are SHA-identical to production.
- **GTM:** the container snippet `GTM-MRN4WNCB` is unchanged in `index.html`.
- **Automated browser suite:** 28/28 pass. Tests 1–22 are in `analytics-validation-report.md` §4, tests 23–28 below.

## 13. Final verification after the PDF cross-check (16 December 2026)

| Check | Result |
|---|---|
| Production build | `vite build` + SSR build + prerender: 40 pages + 404, 0 errors (only Vite's existing >500 kB chunk notice) |
| Content preserved vs production baseline | 12/12 blogs, 7/7 Learn pages, every field identical. The only change is the one replaced reference (NIN URL in *foods-for-healthy-skin-hair-after-40*). 0 public assets removed |
| Guides | 3/3 PDFs SHA-256 identical to the live files |
| GTM / GA4 | `GTM-MRN4WNCB` snippet on 41/41 HTML pages; 0 lines of the GTM snippet changed |
| Head tags (all 40 pages) | 1 title, 1 description, 1 canonical, `og:title/description/url/image` each; 0 duplicate titles, 0 duplicate descriptions; 0 wrong-domain or `%VITE` strings. 404 page is `noindex, follow` |
| Internal links | 41 HTML files, 44 unique internal hrefs, 0 not 200 |
| Structured data | 36 JSON-LD blocks, 0 invalid |
| Lighthouse (final build, local, gzip) | `/`, `/learn`, Learn article, blog, episode: desktop perf 100 / a11y 96 / BP 100 / SEO 100; mobile perf 91–95 / a11y 96 / BP 100 / SEO 100 |

New automated tests:

| # | Test | Result |
|---|---|---|
| 23 | Learn signs / stages / sleep each link to their detailed blog, and each target returns 200 | Pass (3/3) |
| 24 | Skin & Hair and Hair Care Pyramid guides credit and link Dr. Jaishree Sharad's episode; Menopause 101 has no credit; her episode page lists both guides | Pass |
| 25 | Blog related-interview card shows the guest credit ("With Dr. Jaishree Sharad, Dermatologist…") and links the episode | Pass |
| 26 | **Mobile 375 px:** all 41 pages have no horizontal scroll, the H1 is fully in view and the navigation is present | Pass (41/41) |
| 27 | **Tablet 768 px:** same checks | Pass (41/41) |
| 28 | **Mobile 375 px:** guide gate form fits the screen and the submit button is reachable | Pass |

Visual check at 375 px and 1280 px: the new guide credits, the "Want the detailed version?" note and the guest-credit cards reuse the existing card, note and link styles. Brand colours and typography are unchanged.
