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
| Analytics in live reporting | ⏳ client | Key event + Internal-traffic filter to be switched on (`ga4-gtm-gsc-setup.md` §1, §3) |
| Forms work against a real, authorised backend | ⛔ blocked | Needs the production Vercel project and the existing Resend / Sheet credentials (`contact-api-recovery.md` §6) |
| Existing lead delivery remains functional | ⛔ blocked | Same: cannot be proven until the current destinations are known and configured |
| No unreviewed medical content or unverified credentials | ✅ | This phase changed no medical copy. Guest credits use only the wording in the client's own guide PDFs; no reviewer, transcript or date invented (`review-and-corrections-policy.md`) |
| Brand colours | ✅ logo pink unchanged | Approved Option A contrast fixes applied (`brand-contrast-proposal.md`) |

## 1. Before deploy (needs access)

1. Get **Member** access to the Vercel team that owns the production project (the one listing
   `www.themenopauseindia.com` under Settings → Domains).
2. **Back up the current production deployment.**
   * Record its deployment ID and URL: Deployments → the one marked *Current*.
   * Download its **Source** tab: for CLI deployments Vercel keeps the uploaded files, including
     `api/contact`. That gives us the original backend. If it is there, compare it with
     `api/contact.js` and keep any behaviour ours lacks (auto-reply, Resend audience, extra destination).
   * Note the *names* of its environment variables (Settings → Environment Variables).
3. Map the existing destinations onto the replacement's variables: `LEADS_SHEET_WEBHOOK_URL`,
   `RESEND_API_KEY`, `LEADS_EMAIL_TO`, `LEADS_EMAIL_FROM`.
   * The owner enters the values for the **Production and Preview** scopes.
   * The Resend key should be a *Sending access* key restricted to `themenopauseindia.com`.
4. If the Sheet is used: the owner updates the Apps Script (`docs/google-sheets-leads.gs`, *edit
   the existing deployment → New version*, same URL).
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
4. Tag Assistant on the preview: confirm `generate_lead` + `traffic_type=internal` in DebugView.

## 3. 🔒 Promote to production (only after written approval)

1. Vercel → the tested preview deployment → **Promote to Production**. This promotes the same
   build, with no rebuild.
2. Immediately after (≈10 min):
   * live routes 200;
   * `/sitemap.xml` 40 URLs;
   * `GET /api/contact` 405;
   * one 🔒 approved real-form check, or watch the first organic lead in Vercel → Logs
     (`"event":"delivered"`);
   * GA4 Realtime shows `page_view` without the internal flag.
3. Submit the sitemap in Search Console and request indexing (`ga4-gtm-gsc-setup.md` §4).
4. Watch for 48 h:
   * Vercel → Logs filtered on `api/contact`: any `delivery_failed` or `not_configured`;
   * GA4 `generate_lead` count vs Sheet rows / emails;
   * GSC Pages report after 3–7 days.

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
