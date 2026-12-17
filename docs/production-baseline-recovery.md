# Production baseline recovery

**Date:** 16 December 2026
**Branch:** `recovery/production-baseline` (based on `main` @ `0eaa36d`)

## Why this was needed

The live site (https://www.themenopauseindia.com/) was ahead of GitHub `main`. Live had 12 blogs, 3 downloadable guides, a redesigned Contact page, a `/api/contact` form backend and a GTM container. `main` had 4 blogs, "coming soon" guide placeholders and none of the rest. Building audit fixes on `main` and deploying them would have removed that content from the live site.

## Where the production source is (investigation)

| Check | Result |
|---|---|
| GitHub branches, tags, PRs, forks (`NitrateNO3/Menopause`) | `main` only. No tags, no PRs, no forks. |
| GitHub deployment records | Last Vercel deployment from Git: `0eaa36d`, 6 Nov 2026, Vercel team `hiringquenchmark-1423s-projects`, project `menopause`. |
| Vercel CLI on this machine (`hiringquenchmark-1423` account) | Project `menopause`: latest production deployment 40 days old (6 Nov). The domain `themenopauseindia.com` is **not** attached to any project in this account (`vercel domains inspect` → no access). |
| Live `sitemap.xml` `<lastmod>` | `2026-12-05`, so production was built on 5 Dec 2026, after the last Git deployment. |
| Local directories on this Mac (Spotlight + `find` for unique strings such as `hair-care-pyramid`, `GTM-MRN4WNCB`) | No newer copy found. |
| Source maps on live (`/assets/*.js.map`) | Not published (403). |

**Conclusion:** production was deployed on about 5 Dec 2026 from a different machine, into a different Vercel account (the one that owns the custom domain). That source was never pushed to GitHub.

## How the baseline was reconstructed

1. Built `main` locally and compared its compiled bundle with the live bundle (`/assets/index-BybNnrc0.js`, `/assets/index-BauRpYIx.css`) to isolate exactly which modules changed.
2. Wrote a small Babel decompiler (compiled `jsx()` calls back to JSX) so changed modules could be read as JSX.
3. Ported each change into the existing source files:

| File | Change recovered from production |
|---|---|
| `src/content/blogs.js` | 8 extra blog posts (12 total) and the `Skin & hair` topic. Extracted as data from the live bundle. The 4 posts already in `main` came out **deep-equal** to the repo versions, which confirms the extraction method. |
| `src/components/BlogArt.jsx` | 8 new blog illustrations (`IndianWomen`, `SkinChanges`, `Acne`, `Skincare`, `HairFall`, `Collagen`, `Pigmentation`, `FoodsSkinHair`, plus the shared `Face` helper). |
| `src/pages/Learn.jsx` | 3 real downloadable guides replace the 4 "coming soon" cards. Adds the `GuideModal` lead gate and `resource_gate_open` / `resource_download` events. |
| `src/pages/Contact.jsx` | Redesigned Contact page: the message form is removed, and the page has the phone-updates card plus Instagram and YouTube tiles. |
| `src/pages/Home.jsx` | Two "ask a question" links now point to `/contact` (was `/contact#message`). |
| `src/lib/forms.js` | Forms POST JSON to `/api/contact` and throw on `{ success: false }`. This replaces the Google Apps Script endpoint. |
| `src/styles/global.css` | Contact redesign, `.resource-download` and `.guide-ready` styles. |
| `index.html` | GTM container `GTM-MRN4WNCB` snippet. |
| `public/guides/*.pdf` | The 3 guide PDFs, downloaded from production. |

## Verification (evidence)

Built with `npm run build`, no `.env`, the same as production (production clearly had no `VITE_*` variables set, because `%VITE_SITE_URL%` appears unreplaced in its HTML):

| Artifact | Result |
|---|---|
| `dist/assets/index-*.js` | **Byte-identical** to production. Same content hash `index-BybNnrc0.js`. |
| `dist/assets/index-*.css` | **Byte-identical** to production. Same content hash `index-BauRpYIx.css`. |
| `dist/index.html` | Identical to production. |
| `dist/sitemap.xml` | Same 24 URLs as production (only `<lastmod>` dates differ). |
| `dist/robots.txt` | Identical to production. |
| `public/**` (brand images, favicon, `_redirects`, 3 PDFs) | SHA-1 identical to the files served by production. |

## Not recoverable from the client side: needs the client or the original developer

1. **`api/contact.js` (or similar) serverless function.** Production answers `GET /api/contact` with `405 {"success":false,"message":"Method not allowed"}`, so a function exists. Its source, where it sends leads (email, Sheet or CRM) and its environment variables are server-side and cannot be seen from outside. **If this repo is deployed without that function, every form on the site stops working.** It must be obtained from whoever deployed on 5 Dec, or from the production Vercel project (Deployment → Source), before any production deployment.
2. **Production Vercel project and environment variables** (for example `YOUTUBE_PLAYLIST_ID` and any email or API keys used by `/api/contact`). These are in the Vercel account that owns `themenopauseindia.com`. We need access to it, or the owner must deploy for us.
3. **GTM container configuration** (`GTM-MRN4WNCB`): tags, triggers and the GA4 property are configured in the Google Tag Manager UI, not in code.
