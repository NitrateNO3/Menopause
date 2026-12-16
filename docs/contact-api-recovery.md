# Contact API (`/api/contact`) — recovery investigation and replacement backend

Status: **replacement built and tested locally; not live.** It cannot go live until the production
Vercel project's owner gives access (see §6). The live site keeps using its current function.

## 1. What the live site does today

| Item | Finding | Evidence |
|---|---|---|
| Endpoint | `POST /api/contact`, JSON body | Production JS bundle (`recovery/production-baseline` branch, `src/lib/forms.js`) |
| Runtime | Vercel Node.js serverless function, region `iad1` | `GET/OPTIONS/HEAD` → `405 {"success":false,"message":"Method not allowed"}`; `x-vercel-id: bom1::iad1::…`; Node-style weak ETag |
| Contract | `200 {success:true}` on success, otherwise `{success:false, message}` | Client code throws unless `res.ok && result.success` |
| Forms using it | Guide gate / Starter Guide popup / contact page (`type: "phone"`) and footer newsletter (`type: "newsletter"`) | `PhoneForm.jsx`, `NewsletterForm.jsx` |
| Email service | **Resend**, domain `themenopauseindia.com` verified | DNS: `resend._domainkey` DKIM TXT; `send.` MX + SPF `include:_spf.forge.rmta.net` |
| Inbound mail | Resend receiving, region ap-northeast-1 | Root MX `10 receive-apne1.forge.rmta.net` |
| Older lead store | Google Sheet via Apps Script, one tab per form type | Git `main`: `VITE_FORMS_ENDPOINT` + `docs/google-sheets-leads.gs` |
| Database | None found: no DB client or URL in the bundle, Git history or DNS | — |

Only non-mutating requests (`GET`, `OPTIONS`, `HEAD`) were sent to the live endpoint. No test lead
was posted to production, because a test post could add a row to the client's real lead store.

## 2. Where the original source is (and why it could not be recovered)

* **Git:** `api/contact.js` has never been committed; only `api/episodes.js` ever existed in
  `NitrateNO3/Menopause`. Production is not built from this repository's `main`; see
  `production-baseline-recovery.md`.
* **Vercel (the account available to us, team `hiringquenchmark-1423s-projects`):** project
  `menopause` (`prj_ZYxH…`). It has no environment variables, no custom domain (only
  `menopause-tau.vercel.app`), and every deployment was built from Git without `api/contact`. **The
  production domain is attached to a project in a different Vercel account**, which is the only
  place the function's source and environment variables exist.
* **Resend (the account available to us):** `themenopauseindia.com` is not in it, so production
  sends from a different Resend account.
* **Local machine:** no copy (search of `~/Projects`, `~/Desktop`, `~/Documents` and `~/Downloads`).
* The repository's commit history points to the original developer as the likely owner of those
  accounts.

**The original cannot be recovered without the owner of the production Vercel project.** The
first-choice path stays recovery (§6, step 1). The replacement below exists so the site is not
blocked if recovery fails, and it can also serve as a reference for reviewing the original.

## 3. Replacement backend (in this branch)

`api/contact.js` (handler) + `api/_lib/contact-core.js` (logic; `_lib` is not deployed as a function).

**Same contract as the live function.** `405 {"success":false,"message":"Method not allowed"}` for
non-POST, `{success:true}` on delivery, `{success:false, message}` otherwise. The message is safe
to show the visitor. No client change is needed beyond two hidden spam fields.

**Lead destinations: the existing ones, no new database.** Each is enabled by a server-side
environment variable holding the client's existing credentials:

| Destination | Variables | Behaviour |
|---|---|---|
| Existing Google Sheet (Apps Script web app) | `LEADS_SHEET_WEBHOOK_URL` | Appends a row on the same tab and in the same first 10 columns as before; adds `source, region, submissionId, leadType` on the right. Updated script: `docs/google-sheets-leads.gs` (same deployment, same URL). |
| Existing Resend account / verified domain | `RESEND_API_KEY`, `LEADS_EMAIL_TO`, `LEADS_EMAIL_FROM` | Sends one notification email per lead, `reply_to` set to the visitor. |

Configure whichever of these production uses today. If the original source shows a different or
additional destination, it is added the same way before go-live (§6). A lead counts as successful
only when **every** configured destination accepts it. Otherwise the visitor sees "please try
again", and the retry is de-duplicated (below).

**Validation (server-side, repeats the browser's checks):**

* `type` must be `phone` or `newsletter`.
* `submissionId` must be a UUID.
* The email must be valid.
* Each field is capped at 200 characters (name 80) and control characters are stripped.
* The whole body is limited to 8 KB.
* For `phone`, consent must be "yes".
  * Indian region: a 10-digit mobile starting with 6–9 is required, optional `+91`/`0` prefix; WhatsApp is optional.
  * International (`region: "international"`): **the phone is optional**, so email alone gets the guide. A number entered must have 7–15 digits.
* Values are normalised: `+91 9876543210`, `+447700900123`, lower-case email.

**Spam protection (no paid service, no CAPTCHA):**

* A hidden honeypot field `mi_hp`, invisible to people and screen readers. When it's filled, the
  function answers a silent `200` and delivers nothing.
* Minimum fill time: `elapsedMs` under 1.5 s is refused with a friendly message.
* Origin check: only the live domains, this deployment's own Vercel URLs and optional
  `ALLOWED_ORIGINS`. `localhost` is accepted outside production only.
* Per-IP rate limit: 10 attempts per 10 minutes per warm instance, answering `429` with
  `Retry-After`. This is best-effort in memory. A Vercel Firewall rate-limit rule (free on all plans)
  is the recommended outer layer.

**Idempotency:**

* The browser reuses one `submissionId` across retries.
* The Resend call sends `Idempotency-Key: lead-<submissionId>`, so a retry never sends a second email.
* The updated Sheet script ignores a `submissionId` it already has.
* The function also short-circuits a repeat inside the same instance.

**Error handling:**

* No destination configured → `503` (fails loudly instead of losing leads).
* An upstream failure or 8-second timeout → `502`.
* A Sheet reply other than `ok`/`duplicate` (for example a Google sign-in page) counts as a failure.
* Logs are JSON, carrying submission ID, lead type, region and failure reason, and **never a name,
  email or phone number**.

## 4. Test evidence

* `npm test`: **22/22 pass**. These are unit and integration tests with a recording fake for the
  Sheet and Resend; nothing leaves the machine. They cover:
  * the `405` contract;
  * Indian, international (email only and with a phone) and newsletter leads;
  * six validation failures;
  * honeypot, origin and rate limit;
  * `503` when not configured;
  * `502` followed by an idempotent retry, with no duplicate email;
  * repeat suppression;
  * a non-ok Sheet reply;
  * no PII in logs;
  * HTML escaping;
  * the 413 size limit.
* Browser end-to-end suite: **31/31 pass** with the *real* handler running behind the local
  Vercel-like server, against local Sheet and Resend stand-ins. It covers:
  * every form;
  * fail-then-retry, giving exactly one lead and one GA event;
  * international guide download;
  * a bot-speed submit refused;
  * honeypot and foreign origin;
  * every delivered lead reaching the Sheet once and being emailed with its idempotency key.

## 5. Risks and decisions for the client

1. **Deploying this branch to the production project replaces the current function.** Do it only
   after §6 steps 1–3, so the destinations and environment variables match what production uses today.
2. The original may do more than notify, for example an auto-reply to the visitor or a Resend
   audience/contact. That can only be confirmed from its source or the Resend dashboard. Anything it
   does that this replacement does not gets added before go-live.
3. The Sheet columns are only appended; existing rows, tabs and formulas are untouched.

## 6. What is needed to finish (owner actions)

1. **Production Vercel project** (the one with `www.themenopauseindia.com` under Settings → Domains).
   Either:
   * add our Vercel account as a **Member** of that team (Developer role at minimum; Member is
     needed to read Production environment variables); or
   * have the owner export the current `api/contact` source and the *names* of its environment
     variables. Values are not needed by us if the owner enters them.
2. **Resend account** that owns `themenopauseindia.com`: a team invite, or the owner creates a
   **Sending access** API key restricted to that domain and enters it in Vercel. We also need the
   address(es) that receive lead emails today.
3. **Leads Google Sheet** (if used): Editor access to the Sheet / Apps Script project, or the
   owner updates the script (instructions at the top of `docs/google-sheets-leads.gs`) and puts the
   web-app URL in Vercel.
4. Then follow `deployment-and-rollback-plan.md`.
