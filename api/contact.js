// Vercel serverless function: receives the site's lead forms (guide requests, care enquiries and
// newsletter sign-ups) and delivers each lead to the destinations configured for the production project.
// Contract used by src/lib/forms.js: POST JSON → 200 { success: true } on delivery; otherwise a non-2xx
// status with { success: false, message } (the message is safe to show the visitor).
// See api/_lib/contact-core.js for validation, spam checks, rate limiting and delivery details.
import {
  LIMITS,
  LeadError,
  clientIp,
  configuredDestinations,
  createRateLimiter,
  deliverByEmail,
  deliverToSheet,
  originAllowed,
  validateLead,
} from './_lib/contact-core.js'

// CONTACT_RATE_LIMIT overrides attempts per IP per 10 minutes (default 10); only raised for local test runs.
const rateLimit = createRateLimiter(process.env.CONTACT_RATE_LIMIT ? { max: Number(process.env.CONTACT_RATE_LIMIT) } : {})
const delivered = new Map() // submissionId → time, so an instant retry of a delivered lead is answered without re-sending

const send = (res, status, body, headers = {}) => {
  for (const [k, v] of Object.entries(headers)) res.setHeader(k, v)
  res.setHeader('Cache-Control', 'no-store')
  return res.status(status).json(body)
}
// Logs never contain names, emails or phone numbers.
const log = (event, fields) => console.log(JSON.stringify({ at: 'api/contact', event, ...fields }))

export default async function handler(req, res, deps = {}) {
  const env = deps.env || process.env
  const fetchImpl = deps.fetch || fetch
  if (req.method !== 'POST') return send(res, 405, { success: false, message: 'Method not allowed' }, { Allow: 'POST' })

  if (!originAllowed(req.headers, env)) {
    log('rejected', { reason: 'origin' })
    return send(res, 403, { success: false, message: 'Forbidden' })
  }

  const limited = (deps.rateLimit || rateLimit)(clientIp(req.headers))
  if (!limited.ok) {
    log('rejected', { reason: 'rate_limit' })
    return send(res, 429, { success: false, message: 'Too many attempts. Please try again in a few minutes.' }, { 'Retry-After': String(limited.retryAfter) })
  }

  let body = req.body
  try {
    if (typeof body === 'string') body = JSON.parse(body)
  } catch {
    return send(res, 400, { success: false, message: 'Invalid request.' })
  }
  if (JSON.stringify(body ?? {}).length > LIMITS.bodyBytes) return send(res, 413, { success: false, message: 'Request too large.' })

  let lead
  try {
    lead = validateLead(body)
  } catch (err) {
    if (err instanceof LeadError) {
      log('rejected', { reason: err.code })
      return send(res, err.status, { success: false, message: err.message })
    }
    throw err
  }
  if (lead.spam) {
    log('rejected', { reason: 'honeypot' })
    return send(res, 200, { success: true }) // don't tell bots they were caught
  }

  const destinations = configuredDestinations(env)
  if (!destinations.length) {
    log('error', { reason: 'not_configured', submissionId: lead.submissionId })
    return send(res, 503, { success: false, message: 'Our form is temporarily unavailable. Please try again later.' })
  }

  if (delivered.has(lead.submissionId)) return send(res, 200, { success: true })

  const results = await Promise.allSettled(
    destinations.map((d) => (d === 'sheet' ? deliverToSheet(lead, env, fetchImpl) : deliverByEmail(lead, env, fetchImpl))),
  )
  const failed = destinations.filter((_, i) => results[i].status === 'rejected')
  if (failed.length) {
    log('error', { reason: 'delivery_failed', failed, errors: results.filter((r) => r.status === 'rejected').map((r) => String(r.reason?.message || r.reason)), submissionId: lead.submissionId, type: lead.leadType })
    return send(res, 502, { success: false, message: 'Something went wrong. Please try again in a moment.' })
  }

  delivered.set(lead.submissionId, Date.now())
  if (delivered.size > 2000) delivered.delete(delivered.keys().next().value)
  log('delivered', { submissionId: lead.submissionId, type: lead.leadType, region: lead.region, destinations })
  return send(res, 200, { success: true })
}
