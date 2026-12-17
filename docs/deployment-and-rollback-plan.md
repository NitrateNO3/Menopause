# Production deployment and rollback plan

**Nothing here has been run against production.** Every step marked 🔒 needs the client's explicit
approval at that moment. Branch `fix/client-website-seo-audit`, draft PR #1.

## 0. Readiness status

| Check | Status | Evidence |
|---|---|---|
| All existing content and assets preserved | ✅ | 12/12 blogs and 7/7 Learn articles field-identical to production (except the intended NIN reference fix); 3 guide PDFs SHA-identical to live; 0 public assets removed (`public/` diff: `_redirects` only); 40 pages + 404 prerendered |
| No existing functionality lost | ✅ | Every route 200 on the preview; same form flows, popup, guide gate, newsletter, share, podcast; e2e 31/31 |
| All automated tests pass | ✅ | `npm test` 22/22 (contact API); browser e2e 31/31 (real contact handler, local upstream stand-ins); head-tag, crawl and JSON-LD validators clean; build clean |
| Analytics events correctly generated | ✅ (local, real container, hits blocked) | 2 leads → 2 `generate_lead`, retries de-duplicated, 0 PII, test hits flagged `traffic_type=internal` |
| Existing analytics integration preserved | ✅ | GTM/GA4 snippet unchanged vs production; no account settings touched. GA4/GTM/Search Console administration is handled by the client's SEO team and is **not** a release step |
| Forms work against a real, authorised backend | ⛔ the only blocker | Needs the production Vercel project (§1); verified on a preview before release (§2) |
| Existing lead delivery remains functional | ⛔ same | Preferred path keeps the original function and its configuration (§1, path A) |
| No unreviewed medical content or unverified credentials | ✅ | This phase changed no medical copy. Guest credits use only the wording in the client's own guide PDFs; no reviewer, transcript or date invented (`review-and-corrections-policy.md`) |
| Brand colours | ✅ logo pink unchanged | Approved Option A contrast fixes applied (`brand-contrast-proposal.md`) |

## 1. Before deploy (needs access)

**Why this matters:** a Vercel deployment is a complete snapshot. Releasing this site into the
production project replaces every function in it, including the current `/api/contact`, unless that
function's source is part of the release.

1. Get **Member** access to the Vercel team that owns the production project (the one listing
   `www.themenopauseindia.com` under Settings → Domains).
2. **Back up the current production deployment.**
   * Record its deployment ID and URL: Deployments → the one marked *Current*. This is the
     rollback target.
   * Download its **Source** (Deployment → Source, or `vercel api /v6/deployments/<id>/files`), in
     particular `api/contact*` and anything it imports.
   * Note the *names* of the project's environment variables. No values are needed.
3. **Path A: keep the existing integration (preferred).** If the original function is in the
   source:
   * Put it in the repository in place of the replacement (`api/contact.js`, and remove
     `api/_lib/contact-core.js` and `tests/contact.test.mjs` if unused).
   * Check that it accepts what the forms now send:
     * an **empty `phone` with `region: "international"`**, so guides can be sent outside India;
     * international numbers such as `+447700900123`;
     * extra fields it can ignore: `region`, `submissionId`, `mi_hp`, `elapsedMs`.
   * Only if it rejects the first two: the smallest patch to its phone check, nothing else.
   * Its existing environment variables keep working. **No new configuration.**
     * Add the **Preview** scope to them if they are Production-only, so the preview can be verified.
4. **Path B: use the replacement** (only if the original can't be retrieved). Set the variables in
   `website-handover.md` (Lead delivery) to the *same* destinations production uses today. At
   least one is required: the Resend trio or the Sheet URL. If the Sheet is used, update its Apps
   Script to `docs/google-sheets-leads.gs` (*edit the existing deployment → New version*, same URL).
5. 🔒 Optional: Vercel → Firewall → add a rate-limit rule for `/api/contact`, for example 20
   requests per minute per IP.

## 2. Deploy to a preview in the production project

1. `vercel link` to the production project, then `vercel deploy` (preview, **not** `--prod`) from
   this branch.
   * Alternatively, connect the project to `NitrateNO3/Menopause` and let the branch build a
     preview. 🔒 That changes the project's Git settings.
2. Smoke tests on the preview URL:
   * every route 200;
   * `GET /api/contact` → 405;
   * a `POST` without origin → 403.
3. 🔒 **One labelled test lead per form type** (name "TEST – Quenchmark QA", a test inbox address).
   * Confirm the row in the Sheet and the notification email.
   * The client deletes or keeps those rows.
   * These are the only writes to the production lead store, and only with approval.
4. **Release gate:** every test lead has arrived where leads arrive today. No release before this, and before the client's approval.

## 3. 🔒 Promote to production (only after written approval)

1. Vercel → the tested preview deployment → **Promote to Production**. This promotes the same
   build, with no rebuild.
2. Immediately after (≈10 min):
   * live routes 200;
   * `/sitemap.xml` 40 URLs;
   * `GET /api/contact` 405;
   * one 🔒 approved real-form check, or watch the first organic lead in Vercel → Logs
     (`"event":"delivered"`);
   * the GTM tag loads on the live pages (browser network tab).
3. Tell the SEO team the release is live (sitemap submission and analytics settings are theirs; `website-handover.md`).
4. Watch for 48 h: Vercel → Logs filtered on `api/contact` for any `delivery_failed` or `not_configured`.

## 4. Rollback

| Trigger | Action | Time |
|---|---|---|
| Any form error, missing leads, broken page, or an analytics regression | Vercel → Deployments → the backed-up previous production deployment → **Instant Rollback** (or `vercel rollback <deployment-id>`) | < 1 min, no rebuild, DNS untouched |
| Only the contact function misbehaves | Same Instant Rollback (it restores the old function together with the old pages). Then fix on the branch and re-preview. | < 1 min |
| Sheet script problem | Apps Script → Manage deployments → select the previous version | < 2 min |

* Rollback does not touch leads already delivered: they stay in the Sheet/inbox.
* Environment variables added for the replacement are harmless to the old deployment, because it
  never reads them.
* Instant Rollback turns off automatic production promotion until re-enabled. Re-enable it only
  after the fix is verified.
