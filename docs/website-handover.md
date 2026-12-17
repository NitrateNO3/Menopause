# The Menopause India website: handover

For the client team and their SEO team. Branch `fix/client-website-seo-audit`, PR #1.

## What the release contains

* **Search-ready pages.**
  * All 40 pages are served as finished HTML, each with its own title, description, canonical URL,
    social preview and structured data.
  * The sitemap and `robots.txt` are on `https://www.themenopauseindia.com`.
  * Missing pages return a real 404, and `/about/` and `/index.html` redirect to the clean URL.
* **Podcast.** A page for each of the 15 full episodes, linked to the related articles and guides.
  The home page button opens the latest full interview.
* **Linking.**
  * "Keep exploring" links on every article, episode and guide.
  * Learn answers link to the detailed blogs.
  * The guides credit the episode they come from.
* **Forms.**
  * Consent boxes start unticked.
  * Visitors outside India can get a guide with just an email address.
  * A lead is counted only after it has been delivered, and once only, even if the visitor retries.
  * The forms have server-side checks, spam protection and rate limiting.
* **Sharing.** WhatsApp share and Copy Link work on all Learn pages and blogs.
* **Accessibility.** The approved contrast changes are in. The logo pink is unchanged.
* **Preserved.**
  * All 12 blogs, 7 Learn pages, 3 guide PDFs and images, unchanged; one broken reference was corrected.
  * The fonts, layout and branding.
  * The existing Google Tag Manager / Google Analytics tag (`GTM-MRN4WNCB`, `G-LZX7JEBMTK`), with no
    account settings changed.

## For the SEO team (no website changes needed)

| Item | Where |
|---|---|
| Sitemap to submit after launch | `https://www.themenopauseindia.com/sitemap.xml` (40 URLs) |
| Lead event | `generate_lead`, fired once per delivered lead, with parameter `lead_type` = `guide_download`, `newsletter` or `care_enquiry` (also `form_type`, `source`, `guide_slug`, `region`). Companion events: `guide_lead`, `newsletter_signup`, `care_enquiry`. Mark only `generate_lead` as a key event, to avoid double counting. |
| Other events | `resource_gate_open`, `resource_download`, `share`, `podcast_play`, `lead_popup_shown` |
| Test traffic | Previews and non-live hosts tag their hits `traffic_type=internal`. GA4's built-in *Internal Traffic* data filter excludes them once set to Active. The live domain never sets it. |
| Personal data | No name, email or phone number is sent to Analytics. The container's *automatic user-provided data collection* setting is the team's decision. |
| Search Console verification | No DNS, meta-tag or file verification exists today. The GTM/GA tag that a GA/GTM verification relies on is unchanged. |
| Trackers | `docs/trackers/*.csv` (episodes → articles, and pages with blank search columns). Regenerate with `npm run trackers`. |
| Setup detail | `docs/ga4-gtm-gsc-setup.md` |

## Editing content

The content lives in `src/content/`:

| What | File |
|---|---|
| Blogs | `blogs.js` |
| Learn pages | `articles.js` |
| Episodes | `episodes.js` |
| Guides | `guides.js` |
| Related links | `related.js` |

Publication dates, authors and clinical reviewers appear automatically once they are filled in.
Medical content should only be published after review (`docs/review-and-corrections-policy.md`).

## Lead delivery and environment variables

The forms post to `/api/contact`. The release keeps the current lead delivery wherever possible; see
`docs/deployment-and-rollback-plan.md` §1. If the replacement function in this repository is used,
it needs these Vercel environment variables. They are server-side only, and must be set for the
**Production and Preview** scopes, marked Sensitive:

| Variable | Value | Needed for |
|---|---|---|
| `RESEND_API_KEY` | A Resend API key (`re_…`) with *Sending access*, restricted to `themenopauseindia.com`, created in the Resend account where that domain is already verified | Email delivery |
| `LEADS_EMAIL_TO` | The inbox address(es) that should receive leads, comma-separated | Email delivery |
| `LEADS_EMAIL_FROM` | A sender on the verified domain, e.g. `Menopause India <leads@themenopauseindia.com>` | Email delivery |
| `LEADS_SHEET_WEBHOOK_URL` | The Apps Script web-app URL (`https://script.google.com/macros/s/…/exec`) of the leads Google Sheet, running `docs/google-sheets-leads.gs` | Google Sheet delivery |

* At least one destination is required: the three email variables, the Sheet URL, or both.
* With none set, the forms show "temporarily unavailable" rather than silently losing leads.
* Vercel's "Automatically expose System Environment Variables" must stay on (the default).
* Logs (Vercel → Logs, filter `api/contact`) show `delivered` / `delivery_failed` per lead, without
  personal data.

## Release and rollback

See `docs/deployment-and-rollback-plan.md`:

* preview first, inside the production project;
* one approved test lead per form, confirmed in the inbox/Sheet;
* then **Promote to Production**.

Rollback is Vercel → Deployments → previous production deployment → **Instant Rollback** (under a
minute, no data affected).
