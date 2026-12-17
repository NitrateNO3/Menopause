# The Menopause India: website audit remediation report

**Prepared by:** Quenchmark Technologies
**Date:** 16 December 2026
**Site:** https://www.themenopauseindia.com
**Audit reconciled against:** `MenopauseIndiaAudit.pdf` (2 pages, 15 checklist items)
**Repository:** `NitrateNO3/Menopause`
**Branches:**
- `recovery/production-baseline`: a byte-identical copy of what is live today.
- `fix/client-website-seo-audit`: all fixes. Not merged into `main` and not deployed to production.

## 1. Summary

Every item in the client's audit PDF was reproduced on the live site, cross-checked against the code and either fixed or prepared for approval. **11 further issues** were found during the work, marked [NEW] in the tracker.

The most serious problems were:
1. **Search engines and social apps saw an empty page.** All 24 URLs sent the same HTML, with no content, no unique title and a placeholder share image.
2. **The site pointed Google to a different website** (`www.menopauseindia.com`) in the sitemap, robots.txt and canonical tags.
3. **Lead numbers were unreliable.** Leads were counted before the form had actually submitted, and again on retry. Every visit also recorded two page views.
4. **The code in GitHub was not the code that is live.** The 12 blogs, 3 guides, GTM and the form API on the live site were not in the repository.

All four are fixed in the branch and verified. For item 4, the form API code is still missing (section 5). The release is ready for production **once the two blockers in section 5 are cleared and you approve the deploy**.

## 2. The PDF checklist, item by item

The PDF's 15 checklist items are listed below; its access-and-tracker item is split into two rows (9 and 10).

| # | Audit item | Result | Evidence |
|---|---|---|---|
| 1 | Use www.themenopauseindia.com throughout; fix the sitemap and robots.txt | ✅ Completed | Sitemap went from 24 wrong-domain URLs to 40 correct ones; robots.txt fixed |
| 2 | Canonicals, article details, social previews; replace placeholders | ✅ Completed (article dates need your input, see 6.B) | Full tags on all 40 pages; 0 placeholders |
| 3 | Test WhatsApp and Copy Link on all 7 Learn pages | ✅ Completed | 7/7 pass |
| 4 | Article text, headings, title and description in the server HTML | ✅ Completed | 40 prerendered pages; readable with JavaScript off |
| 5 | Real 404 for missing pages | ✅ Completed | 200 → 404 on the preview |
| 6 | Submit the sitemap in GSC, inspect a blog and a Learn page, check mobile speed | ✅ Mobile speed measured · 🔑 GSC needs account access | Section 4; analytics report §6 |
| 7 | Count a lead only after success; failure + retry = 1; separate guide, subscription and enquiry events | ✅ Completed | Failure + retry went from 2 leads to 1 |
| 8 | Contact permissions unticked; email-only guides for women outside India | ✅ Completed | Tests 2, 10, 11, 14 |
| 9 | Team access to GSC, GA and GTM; review search pages, queries and genuine enquiries | 🔑 Needs account access | Analytics report §6 |
| 10 | Shared tracker: episode → articles → search clicks → indexing status | ✅ Tracker built · 🔑 search data needs GSC access | `docs/trackers/*.csv` |
| 11 | A page per full episode: video, credentials, key questions, chapters, edited transcript, related links | ✅ 15 pages built · 📝 transcripts and credential confirmation need approval | `/podcast/…` |
| 12 | Website link in YouTube descriptions and pinned comments; guest credits and video links on articles that draw on an interview | ✅ Site side done (guides credit Dr. Jaishree Sharad's episode) · 📝 YouTube copy and blog sources need approval | Content plan §5 |
| 13 | Feature the latest full interview (the button opened a 26-second clip); footer → channel; update the About link | ✅ Completed | Tests 18, 20, 21 |
| 14 | Expand coverage of Indian diets, weight, strength training, mood, smoking, hormone therapy and intimate health | 📝 Plan ready, needs writing and medical review | Content plan §4 |
| 15 | Learn answers → detailed blogs on signs, stages and sleep; 3 specific stage links; update existing articles | ✅ Completed | Tests 19, 23 |
| 16 | Author, date and clinical reviewer; corrections policy; recheck sources, including the 404 nutrition PDF | ✅ Sources fixed; byline support built · 📝 names, dates and policy need approval | 53 sources checked, 0 broken |

✅ = completed and verified in the branch · 🔑 = needs access to an external account · 📝 = needs client or content approval

## 3. Completed fixes (implemented and verified)

### Recovering the real production code
GitHub `main` had 4 of the 12 blogs. The live site was rebuilt from its published files and verified **byte-for-byte identical** to production. Every content field of the 12 blogs and 7 Learn pages matches. The only change is the broken reference this audit asked us to fix. The 3 guide PDFs are identical to the live files. The full investigation is in `production-baseline-recovery.md`.

### Search and sharing
- **Every page is pre-built as complete HTML:** 40 pages, including 15 new podcast pages. No new services or costs, and no redesign.
- **Correct domain** in the sitemap, robots.txt, canonicals and share links.
- **Unique title and description** on every page. The build refuses to publish duplicates or placeholders.
- **Full social-preview tags** on every page.
- **Real 404s** for missing pages. Duplicate URLs such as `/about/` redirect to the clean address.
- **Structured data:** organisation, articles, FAQs, podcast series and episodes, videos with chapters, breadcrumbs.
- **WhatsApp and Copy Link** work on all 7 Learn pages, and now on the blogs too.

### Sign-ups and reporting
- A lead counts **only after a confirmed successful submission**, and **exactly once**.
- **Guide downloads, newsletter sign-ups and care enquiries are tracked as separate events.**
- The duplicate page view is gone.
- **Consent boxes start unticked.**
- **Women outside India can get guides with an email address only.**
- The existing GTM container and GA4 property are unchanged. The GTM snippet is on all 41 pages.

### Podcast and articles
- **15 episode pages.** Each has the video, guest credentials as published on YouTube, key questions, clickable chapters, a space for an approved transcript, and links to related articles and guides.
- **Homepage, footer and About links fixed.** The homepage features the latest full episode, the footer links to the YouTube channel, and About links to the latest episode.
- **Guest credits.** The *Skin & Hair After 40* and *Hair Care Pyramid* guides now credit and link Dr. Jaishree Sharad's episode, using the wording printed in each PDF. Her episode page lists both guides. Every "related interview" card shows the guest's name and credentials.
- **Internal links:**
  - Learn → detailed blogs for signs, stages and sleep.
  - Three distinct homepage stage links.
  - Two-way links between blogs, Learn pages, episodes and guides.
- **Sources.** All 53 references checked. The broken nutrition PDF in *Foods for Healthy Skin and Hair* was replaced with the official ICMR-NIN guidelines page.
- **Author, date and clinical reviewer** fields are supported in the byline and in Google's structured data. They stay hidden until real details are supplied.
- **Shared tracker.** `npm run trackers` produces two spreadsheets (CSV, ready for Google Sheets):
  - each episode → its page, articles, guides, YouTube link status, transcript status and Search Console columns;
  - all 40 URLs with Search Console columns.

## 4. Test results

| Measure | Before (live) | After (branch) |
|---|---|---|
| Pages whose content crawlers can read without JavaScript | 0 of 24 | 40 of 40 |
| Pages with a unique title and description | 1 template | 40 |
| Sitemap URLs on the correct domain | 0 of 24 | 40 of 40 |
| HTTP status for a missing page | 200 | 404 |
| Leads from 1 failed + 1 successful submission | 2 | 1 |
| Page views per landing | 2 | 1 |
| Consent box on load | Ticked | Unticked |
| Guide without an Indian mobile number | Not possible | Email only |
| Podcast episode pages | 0 | 15 |
| Broken external references | 1 of 53 | 0 of 53 |
| Broken internal links | 0 | 0 (41 pages crawled) |
| Console errors on the home page | 1 | 0 |
| Mobile (375 px) and tablet (768 px) layout | — | 41/41 pages without horizontal scroll |
| Automated browser tests | — | **31 of 31 pass** (with the real contact handler) |
| Contact API unit/integration tests | — | **22 of 22 pass** |
| GA4 hits with a test email or phone (real container, hits blocked) | — | 0 |
| Preview/test hits flagged as internal traffic | — | 12 of 12 (0 on the live hostname) |

**Lighthouse.** Measured like-for-like on the same local server for both builds:
- Desktop: performance 100, best practices 100, SEO 100.
- Mobile: performance 91–95, best practices 100, SEO 100.
- Performance is unchanged from the original site, even though every page now carries its full content.
- Best practices on the home page went from 96 to 100.
- Accessibility: 96 before; with the approved Option A, 96–100, with only the exempt logo wordmark flagged.

Mobile speed on the live site, measured on Google's network, can be checked in Search Console once the site is deployed.

Full evidence is in `seo-validation-report.md`, `analytics-validation-report.md` and `audit-resolution-tracker.md`. The tracker gives before/after evidence for every item.

## 5. Blockers before production deploy

1. **The contact form API (`/api/contact`).** Its original source isn't in GitHub or in any account we can access (it lives in another Vercel account, and the domain's Resend account is also separate). A **compatible replacement is now built and tested** (`contact-api-recovery.md`). It keeps the same form contract, delivers to the *existing* Google Sheet and/or Resend inbox, accepts international email-only sign-ups, and adds validation, spam protection, rate limiting and duplicate protection. It cannot be configured or proven against the real lead destinations until we have access (A1). Deploying before that would break the forms, so the plan backs up the original first (`deployment-and-rollback-plan.md`).
2. **Production Vercel access and your explicit approval to deploy.**

## 6. Pending items

### A. Needs access to an external account
| # | Item | Details |
|---|---|---|
| A1 | Production Vercel team: **Member** access to the project that owns `www.themenopauseindia.com` (to back up the original `/api/contact`, read env var names, deploy a preview, promote, roll back). The Resend account for `themenopauseindia.com`: an invite or a *Sending access* key entered by the owner, plus the inbox(es) that receive leads. The leads Google Sheet / Apps Script (if used): Editor | `contact-api-recovery.md` §6 |
| A2 | *Handled by the client's SEO team, not a release blocker.* GA4 (**Editor** on `G-LZX7JEBMTK`): mark `generate_lead` as a key event, add custom dimensions, set the *Internal Traffic* data filter to Active, decide on automatic user-provided data | `ga4-gtm-gsc-setup.md` §1–3 |
| A3 | *Handled by the client's SEO team, not a release blocker.* Search Console (**Full user**; Owner only if a property must be created): confirm ownership; after deploy, submit the sitemap and request indexing | `ga4-gtm-gsc-setup.md` §4 |
| A4 | *Handled by the client's SEO team, not a release blocker.* Team access to Search Console, Google Analytics and Tag Manager; fill in the search columns of the shared tracker | `docs/trackers/` |
| A5 | YouTube Studio: paste the approved description and pinned-comment links | Content plan §5 |

### B. Needs client or content approval
| # | Item | Details |
|---|---|---|
| B1 | Approve the production deploy | — |
| B2 | Confirm guest credentials and spelling: "Simran" vs "Simrun" Chopra; a credential for Shwetambari Shetty | Content plan §1 |
| B3 | Real publication dates, authors and (once reviewed) clinical reviewers for the 12 blogs and 7 Learn pages | Content plan §2 |
| B4 | Approve the review and corrections policy and name the medical reviewer(s) | `review-and-corrections-policy.md` |
| B5 | Approve the YouTube description and pinned-comment copy | Content plan §5 |
| B6 | Edited transcripts, approved by the guest or a clinician (none were auto-generated) | Content plan §1 |
| B7 | Which blogs draw on an interview, so the "Draws on our podcast conversation" credit can be switched on (nothing is assumed) | Content plan §4 |
| B8 | New and expanded articles on the 7 topics in the audit, each with medical review | Content plan §4 |
| B9 | Brand colour contrast: **Option A approved (17 Dec 2026) and applied on the branch**: text colours only, logo pink unchanged | `brand-contrast-proposal.md`, `brand-contrast/comparison.png` |
| B10 | Which episode the homepage should feature (it currently shows the latest) | Content plan §1 |

## 7. What was deliberately not done
- No redesign. Fonts and layout are unchanged and new elements reuse existing styles. The only colour changes are the approved Option A contrast fixes (logo pink unchanged).
- No medical content written or edited. No credentials, reviewers, dates or transcripts invented.
- No changes to GA4, GTM, Search Console, YouTube, DNS or any production data. No test lead was posted to the live `/api/contact`.
- No merge into `main` and no production deployment.

## 8. Documents
- `client-audit-findings.md`: every finding, with evidence and root cause.
- `implementation-plan.md`: the checklist and acceptance criteria.
- `production-baseline-recovery.md`: how the live code was recovered and verified.
- `seo-validation-report.md`: SEO tests, Lighthouse, responsive and final verification.
- `analytics-validation-report.md`: event reference, tests and GA4/GSC actions.
- `content-improvement-plan.md`: episode audit, topic plan and YouTube copy.
- `review-and-corrections-policy.md`: draft policy.
- `audit-resolution-tracker.md`: one row per finding, plus the PDF cross-check.
- `contact-api-recovery.md`: the `/api/contact` investigation and replacement backend.
- `ga4-gtm-gsc-setup.md`: key event, de-duplication, PII, test isolation, Search Console.
- `brand-contrast-proposal.md` and `brand-contrast/`: contrast options with before/after images (not applied).
- `deployment-and-rollback-plan.md`: readiness checklist, deploy and rollback steps.
- `website-handover.md`: short handover for the client and SEO team, with the lead-delivery environment variables.
- `trackers/episode-content-tracker.csv` and `trackers/page-search-tracker.csv`: shared trackers.
