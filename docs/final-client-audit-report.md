# The Menopause India: website audit remediation report

**Prepared by:** Quenchmark Technologies
**Date:** 16 December 2026
**Site:** https://www.themenopauseindia.com
**Repository:** `NitrateNO3/Menopause`
**Branches:**
- `recovery/production-baseline`: a byte-identical copy of what is live today.
- `fix/client-website-seo-audit`: all fixes. Not merged into `main` and not deployed to production.

## 1. Summary

The client's audit findings were each reproduced on the live site, together with **11 additional issues** found during the audit. Every technical fix that could safely be made in code has been implemented and tested in the feature branch.

The most serious problems were:
1. **Search engines and social apps saw an empty page.** Every URL returned the same HTML, with no content, no unique title and a placeholder share image.
2. **The site told Google its address was a different domain** (`menopauseindia.com`) in the sitemap, robots.txt and canonical tags.
3. **Lead conversions were over-counted.** They fired before the form had actually submitted, and again on retry. Every visit also recorded two page views.
4. **The code in GitHub was not the code that is live.** The live site had 12 blogs, 3 guides, GTM and a form API that were not in the repository.

All four have been fixed in the branch and verified. Item 4 is fixed for the website itself; the form API is still missing (see section 4). The release is ready for production **once the two blockers in section 4 are cleared and you approve the deploy**.

## 2. What was done

### Step 0: Recovering the real production code
GitHub `main` had 4 blogs, while the live site has 12. No branch, tag, pull request or accessible Vercel deployment held the newer code, so it was reconstructed from the live site's published files.

The rebuilt site was verified **byte-for-byte identical** to production (same JavaScript and CSS fingerprints, the same 3 guide PDFs), so no live content was lost. The full investigation is in `production-baseline-recovery.md`.

### Technical SEO (all fixed and verified)
- **Server-rendered content.** Every page (40 in total, including 15 new podcast pages) is now pre-built as complete HTML at build time, then made interactive in the browser. No new services or costs, and no redesign.
- **Correct domain** everywhere: sitemap (now 40 URLs), robots.txt, canonicals, share links.
- **Unique title and description** on every page. The build now refuses to publish duplicates or placeholders.
- **Full social-share metadata** (Open Graph and Twitter) on every page, so WhatsApp, Facebook and LinkedIn previews show the right title, description and image.
- **Real 404 pages.** Unknown addresses now return "not found" instead of a blank copy of the home page. Duplicate URLs such as `/about/` redirect to the clean URL.
- **Structured data** for Google: organisation, articles, blog FAQs, podcast series and episodes, videos with chapters, breadcrumbs.
- **Internal links** connect blogs, Learn pages, podcast episodes and guides in both directions.
- **Share buttons:** WhatsApp and Copy Link tested on all 7 Learn pages, and added to the blogs.

### Analytics (code fixed and verified; account settings for you to change)
- A lead now counts **only after a successful submission**, and **exactly once**: in testing, one failure followed by one successful retry gave 1 conversion.
- Guide downloads, newsletter sign-ups and care enquiries are tracked as **separate events**.
- The duplicate page view is gone.
- Consent boxes are **unticked by default**.
- Visitors outside India can get guides **with an email address only**.
- The existing GTM container and GA4 property are unchanged.

### Podcast and content
- **The podcast section is built:** a podcast index page and **15 episode pages**, each with:
  - the video and a link to YouTube;
  - guest names and credentials as published on YouTube;
  - key questions and clickable chapters;
  - a space for an approved transcript;
  - related reading.
- **Links fixed:**
  - The home "Watch the podcast" button now opens the latest full episode, never a Short.
  - The footer links to the YouTube channel.
  - The About page links to the latest episode.
  - The three homepage stage cards go to three different pages.
  - The one broken reference link (ICMR-NIN) was replaced with the official page.
- **Authors, dates and clinical reviewers** are supported throughout. They appear only once you supply real details; **nothing has been invented**.
- **Drafts for your approval:** a review and corrections policy, a 10-topic content expansion plan, and YouTube description and pinned-comment copy.

## 3. Results

| Measure | Before | After |
|---|---|---|
| Pages with content visible to crawlers without JavaScript | 0 | 40 |
| Pages with a unique title and description | 1 template | 40 |
| Sitemap URLs on the correct domain | 0 of 24 | 40 of 40 |
| Status for a non-existent page | 200 | 404 |
| Conversions from 1 failed + 1 successful submission | 2 | 1 |
| Page views per landing | 2 | 1 |
| Podcast episode pages | 0 | 15 |
| Broken external references | 1 of 53 | 0 of 53 |
| Console errors on the home page | 1 (`/api/episodes` 502) | 0 |
| Lighthouse best practices (home) | 96 | 100 |
| Lighthouse performance | unchanged (±1–2 points) | |
| Lighthouse accessibility | 96 | 96 (the remaining issue is a brand colour, see section 5) |
| Automated browser tests | — | 22 of 22 pass |

Full evidence is in `seo-validation-report.md`, `analytics-validation-report.md` and `audit-resolution-tracker.md`.

## 4. Blockers before production deploy

1. **The contact form API (`/api/contact`).** It runs on the live site, but its source code is not in GitHub or in any account we can access. Deploying without it would **break every lead form**. Please ask the original developer for the file, or give us access to the Vercel account that hosts `themenopauseindia.com`, so it can be restored. Requirements for it are in the analytics report, §5.
2. **Access to the production Vercel project.** The live domain is in a Vercel account we can't access. The preview was built on our linked project. Production deployment needs access, or a hand-over, plus **your explicit approval**.

## 5. Decisions and approvals needed from you

| # | Item | Where to find it |
|---|---|---|
| 1 | Approve the production deploy (after the blockers are cleared) | — |
| 2 | GA4: mark `generate_lead` as a key event; register `lead_type`, `source` and `region`; review "form interactions" and automatic user-data collection | analytics report §6 |
| 3 | Search Console: confirm ownership; after deploy, submit the new sitemap and inspect key URLs | analytics report §6 |
| 4 | Confirm guest names and credentials. Specifically: "Simran" vs "Simrun" Chopra, and a credential for Shwetambari Shetty | content plan §1 |
| 5 | Supply real publication dates, authors and (once reviewed) clinical reviewers for the 12 blogs and 7 Learn pages | content plan §2 |
| 6 | Approve the review and corrections policy and name the medical reviewer(s) | `review-and-corrections-policy.md` |
| 7 | Approve the YouTube description and pinned-comment copy | content plan §5 |
| 8 | Which episode the home "Watch the podcast" button should feature (it currently shows the latest) | content plan §1 |
| 9 | **Brand colour:** the brand pink `#ef5da2` is below the WCAG contrast minimum for small text. Option: use the existing deeper brand pink for small text only | SEO report §10 |
| 10 | Approve transcripts before publishing (none were auto-generated) | content plan §1 |
| 11 | Share `MenopauseIndiaAudit.pdf`, so any item not in the brief can be reconciled | tracker, last row |

## 6. What was deliberately not done
- No redesign. Colours, fonts and layout are unchanged, and new pages reuse existing styles.
- No medical content written or edited. No credentials, reviewers, dates or transcripts invented.
- No changes to GA4, GTM, Search Console, YouTube, DNS or any production data.
- No merge into `main` and no production deployment.

## 7. Documents
- `client-audit-findings.md`: every finding, with evidence and root cause.
- `implementation-plan.md`: the checklist and acceptance criteria.
- `production-baseline-recovery.md`: how the live code was recovered and verified.
- `seo-validation-report.md`: SEO test results and Lighthouse before and after.
- `analytics-validation-report.md`: event reference, tests and GA4/GSC actions.
- `content-improvement-plan.md`: episode audit, content plan and YouTube copy.
- `review-and-corrections-policy.md`: draft policy.
- `audit-resolution-tracker.md`: one row per finding, with status and evidence.
