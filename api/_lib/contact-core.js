// Core logic for /api/contact: validation, spam checks, rate limiting and lead delivery.
// Kept separate from the handler so it can be unit-tested (files under api/_lib are not deployed as functions).
//
// Delivery goes to whichever destinations the production project already uses, chosen by environment
// variables. Nothing new is created:
//   LEADS_SHEET_WEBHOOK_URL   Google Apps Script web app that appends rows to the leads Google Sheet
//                             (see docs/google-sheets-leads.gs, the site's original lead destination)
//   RESEND_API_KEY            Resend API key for the already-verified themenopauseindia.com domain
//   LEADS_EMAIL_TO            Comma-separated inbox(es) that receive a notification for each lead
//   LEADS_EMAIL_FROM          Sender, e.g. "Menopause India <leads@themenopauseindia.com>"
//   ALLOWED_ORIGINS           Optional extra comma-separated origins allowed to post (the site's own
//                             domains and this deployment's Vercel URLs are always allowed)
// A submission succeeds only when every configured destination accepts it. Retries reuse the same
// submissionId, which is the idempotency key for Resend and for the Sheet script, so a retry never
// creates a second email or row.

export const LIMITS = { bodyBytes: 8 * 1024, field: 200, rateWindowMs: 10 * 60 * 1000, ratePerWindow: 10, minFillMs: 1500 }
const SITE_ORIGINS = ['https://www.themenopauseindia.com', 'https://themenopauseindia.com']
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const EMAIL = /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[a-z]{2,}$/i
const YES_NO = new Set(['yes', 'no'])

export class LeadError extends Error {
  constructor(status, message, code) {
    super(message)
    this.status = status
    this.code = code
  }
}

// Strip control characters, collapse whitespace, cap length. Everything is treated as plain text.
const clean = (v, max = LIMITS.field) =>
  typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : ''

function indianMobile(v) {
  const digits = v.replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, '')
  return /^[6-9]\d{9}$/.test(digits) ? `+91 ${digits}` : null
}
function intlPhone(v) {
  const digits = v.replace(/\D/g, '')
  return digits.length >= 7 && digits.length <= 15 ? `+${digits}` : null
}

export function leadTypeOf(lead) {
  if (lead.type === 'newsletter') return 'newsletter'
  return lead.guide === 'yes' || lead.source.startsWith('learn-guide:') ? 'guide_download' : 'care_enquiry'
}

// Returns a normalised lead, throws LeadError(400) with a message safe to show the visitor,
// or returns { spam: true } for honeypot hits (answered with a silent success).
export function validateLead(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new LeadError(400, 'Invalid request.', 'bad_body')
  if (clean(body.mi_hp)) return { spam: true }

  const type = clean(body.type, 20)
  if (type !== 'phone' && type !== 'newsletter') throw new LeadError(400, 'Invalid form type.', 'bad_type')

  const submissionId = clean(body.submissionId, 40)
  if (!UUID.test(submissionId)) throw new LeadError(400, 'Invalid request.', 'bad_submission_id')

  const elapsed = Number(body.elapsedMs)
  if (Number.isFinite(elapsed) && elapsed >= 0 && elapsed < LIMITS.minFillMs) {
    throw new LeadError(400, 'That was quick! Please wait a moment and try again.', 'too_fast')
  }

  const email = clean(body.email, 254).toLowerCase()
  if (!EMAIL.test(email)) throw new LeadError(400, 'Please enter a valid email address.', 'bad_email')

  const lead = {
    type,
    submissionId,
    email,
    name: clean(body.name, 80),
    source: clean(body.source, 80) || type,
    page: clean(body.page, 200),
    submittedAt: new Date().toISOString(),
    clientSubmittedAt: clean(body.submittedAt, 40),
    consent: YES_NO.has(body.consent) ? body.consent : 'no',
    updates: YES_NO.has(body.updates) ? body.updates : 'no',
    guide: body.guide === 'yes' ? 'yes' : 'no',
    region: body.region === 'international' ? 'international' : 'india',
    phone: '',
    whatsapp: '',
  }

  if (type === 'phone') {
    const phone = clean(body.phone, 25)
    if (lead.region === 'india') {
      lead.phone = indianMobile(phone)
      if (!lead.phone) throw new LeadError(400, 'Please enter a valid 10-digit Indian mobile number.', 'bad_phone')
      const wa = clean(body.whatsapp, 25)
      if (wa) {
        lead.whatsapp = indianMobile(wa)
        if (!lead.whatsapp) throw new LeadError(400, 'Please enter a valid WhatsApp number, or leave it blank.', 'bad_whatsapp')
      }
    } else if (phone) {
      // Outside India the phone is optional: email alone is enough to get a guide.
      lead.phone = intlPhone(phone)
      if (!lead.phone) throw new LeadError(400, 'Please enter a valid phone number with country code, or leave it blank.', 'bad_phone')
    }
    if (lead.consent !== 'yes') throw new LeadError(400, 'Please tick the box so we have your permission to contact you.', 'no_consent')
  } else {
    lead.consent = 'yes' // subscribing is the consent; the form says so next to the button
  }

  lead.leadType = leadTypeOf(lead)
  return lead
}

// Origin check: browsers always send Origin on fetch POSTs, so a missing or foreign origin is not our form.
export function originAllowed(headers, env = process.env) {
  const origin = headers.origin || (headers.referer ? safeOrigin(headers.referer) : '')
  if (!origin) return false
  const allowed = new Set([
    ...SITE_ORIGINS,
    ...[env.VERCEL_URL, env.VERCEL_BRANCH_URL, env.VERCEL_PROJECT_PRODUCTION_URL].filter(Boolean).map((h) => `https://${h}`),
    ...(env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean),
  ])
  if (env.VERCEL_ENV !== 'production' && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return true
  return allowed.has(origin)
}
const safeOrigin = (url) => {
  try {
    return new URL(url).origin
  } catch {
    return ''
  }
}

// Best-effort per-IP limit kept in the function instance's memory (no database). Vercel reuses warm
// instances, so this stops bursts; a Vercel Firewall rate-limit rule is the recommended outer layer.
export function createRateLimiter({ windowMs = LIMITS.rateWindowMs, max = LIMITS.ratePerWindow, now = () => Date.now() } = {}) {
  const hits = new Map()
  return (key) => {
    const t = now()
    const recent = (hits.get(key) || []).filter((ts) => t - ts < windowMs)
    if (recent.length >= max) {
      hits.set(key, recent)
      return { ok: false, retryAfter: Math.ceil((windowMs - (t - recent[0])) / 1000) }
    }
    recent.push(t)
    hits.set(key, recent)
    if (hits.size > 5000) hits.delete(hits.keys().next().value)
    return { ok: true }
  }
}

export const clientIp = (headers) => String(headers['x-forwarded-for'] || headers['x-real-ip'] || 'unknown').split(',')[0].trim()

export function configuredDestinations(env = process.env) {
  const out = []
  if (env.LEADS_SHEET_WEBHOOK_URL) out.push('sheet')
  if (env.RESEND_API_KEY && env.LEADS_EMAIL_TO && env.LEADS_EMAIL_FROM) out.push('email')
  return out
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
const LABELS = { guide_download: 'Guide request', care_enquiry: 'Care enquiry / updates', newsletter: 'Newsletter sign-up' }

export function leadEmail(lead, env = process.env) {
  const rows = [
    ['Lead type', LABELS[lead.leadType]],
    ['Name', lead.name],
    ['Email', lead.email],
    ['Phone', lead.phone],
    ['WhatsApp', lead.whatsapp],
    ['Region', lead.region === 'international' ? 'Outside India' : 'India'],
    ['Consent to contact', lead.consent],
    ['Wants updates', lead.updates],
    ['Guide', lead.guide],
    ['Form', lead.source],
    ['Page', lead.page],
    ['Received', lead.submittedAt],
    ['Submission ID', lead.submissionId],
  ].filter(([, v]) => v)
  return {
    from: env.LEADS_EMAIL_FROM,
    to: env.LEADS_EMAIL_TO.split(',').map((s) => s.trim()).filter(Boolean),
    reply_to: lead.email,
    subject: `New lead: ${LABELS[lead.leadType]}${lead.name ? ` from ${lead.name}` : ''}`,
    text: rows.map(([k, v]) => `${k}: ${v}`).join('\n'),
    html: `<table cellpadding="6" style="font-family:Arial,sans-serif;font-size:14px;border-collapse:collapse">${rows
      .map(([k, v]) => `<tr><td style="color:#666">${esc(k)}</td><td><strong>${esc(v)}</strong></td></tr>`)
      .join('')}</table>`,
  }
}

async function withTimeout(promise, ms, signal) {
  const timer = setTimeout(() => signal.abort(), ms)
  try {
    return await promise
  } finally {
    clearTimeout(timer)
  }
}

// Sheet row: the original script's columns plus the new ones (the updated script appends missing headers).
export function sheetPayload(lead) {
  const { type, submittedAt, name, phone, email, whatsapp, consent, updates, guide, page, source, region, submissionId, leadType } = lead
  return { type, submittedAt, name, phone, email, whatsapp, consent, updates, guide, message: '', page, source, region, submissionId, leadType }
}

export async function deliverToSheet(lead, env = process.env, fetchImpl = fetch) {
  const ctrl = new AbortController()
  const res = await withTimeout(
    fetchImpl(env.LEADS_SHEET_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(sheetPayload(lead)),
      redirect: 'follow', // Apps Script answers with a redirect to the script's output
      signal: ctrl.signal,
    }),
    8000,
    ctrl,
  )
  const text = (await res.text()).trim()
  if (!res.ok || !(/^(ok|duplicate)$/i.test(text) || /"ok"\s*:\s*true/.test(text))) throw new Error(`sheet ${res.status}`)
}

export async function deliverByEmail(lead, env = process.env, fetchImpl = fetch) {
  const ctrl = new AbortController()
  const res = await withTimeout(
    fetchImpl(`${env.RESEND_API_URL || 'https://api.resend.com'}/emails`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': `lead-${lead.submissionId}`,
      },
      body: JSON.stringify(leadEmail(lead, env)),
      signal: ctrl.signal,
    }),
    8000,
    ctrl,
  )
  if (!res.ok) throw new Error(`email ${res.status}`)
}
