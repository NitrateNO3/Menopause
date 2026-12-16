// Tests for /api/contact. Run: npm test (Node's built-in runner, no extra dependencies).
// Upstreams (Google Apps Script, Resend) are replaced by a recording fake fetch; nothing leaves the machine.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import handler from '../api/contact.js'
import { createRateLimiter, leadEmail, validateLead } from '../api/_lib/contact-core.js'

const ENV = {
  VERCEL_ENV: 'production',
  LEADS_SHEET_WEBHOOK_URL: 'https://script.google.com/macros/s/TEST/exec',
  RESEND_API_KEY: 're_test_key',
  LEADS_EMAIL_TO: 'leads@example.org',
  LEADS_EMAIL_FROM: 'Menopause India <leads@themenopauseindia.com>',
}
const ORIGIN = { origin: 'https://www.themenopauseindia.com', 'x-forwarded-for': '203.0.113.7' }
let n = 0
const uuid = () => `0f8fad5b-d9cb-469f-a165-70867728${String(9000 + ++n).padStart(4, '0')}`
const indian = (over = {}) => ({
  type: 'phone', name: 'Asha', phone: '+91 98765 43210', email: 'asha@example.org', whatsapp: '', consent: 'yes', updates: 'no',
  source: 'learn-guide:menopause-101-starter-guide', guide: 'yes', region: 'india', page: '/learn', submittedAt: new Date().toISOString(),
  submissionId: uuid(), elapsedMs: 9000, mi_hp: '', ...over,
})

function fakeFetch({ sheet = () => [200, 'ok'], email = () => [200, '{"id":"e1"}'] } = {}) {
  const calls = []
  const impl = async (url, init) => {
    calls.push({ url, init, body: JSON.parse(init.body) })
    const [status, text] = url.includes('script.google.com') ? sheet(calls) : email(calls)
    return { ok: status < 300, status, text: async () => text }
  }
  return { impl, calls }
}

async function call({ method = 'POST', headers = ORIGIN, body, env = ENV, fetch: f = fakeFetch(), rateLimit = () => ({ ok: true }) } = {}) {
  const res = { statusCode: 0, headers: {}, body: null, setHeader(k, v) { this.headers[k] = v }, status(c) { this.statusCode = c; return this }, json(b) { this.body = b; return this } }
  const logs = []
  const orig = console.log
  console.log = (line) => logs.push(line)
  try {
    await handler({ method, headers, body }, res, { env, fetch: f.impl, rateLimit })
  } finally {
    console.log = orig
  }
  return { res, calls: f.calls, logs }
}

test('GET answers 405 with the same JSON as the live function', async () => {
  const { res } = await call({ method: 'GET' })
  assert.equal(res.statusCode, 405)
  assert.deepEqual(res.body, { success: false, message: 'Method not allowed' })
})

test('Indian guide lead is delivered to the Sheet and by email, then answers success', async () => {
  const body = indian()
  const { res, calls } = await call({ body })
  assert.equal(res.statusCode, 200)
  assert.deepEqual(res.body, { success: true })
  const sheet = calls.find((c) => c.url.includes('script.google.com'))
  const mail = calls.find((c) => c.url.includes('resend'))
  assert.equal(sheet.body.phone, '+91 9876543210')
  assert.equal(sheet.body.submissionId, body.submissionId)
  assert.equal(sheet.body.leadType, 'guide_download')
  assert.equal(sheet.body.type, 'phone') // the Sheet tab name stays the same as before
  assert.equal(mail.init.headers['Idempotency-Key'], `lead-${body.submissionId}`)
  assert.equal(mail.init.headers.Authorization, 'Bearer re_test_key')
  assert.equal(mail.body.reply_to, 'asha@example.org')
  assert.match(mail.body.subject, /Guide request/)
})

test('International visitor: email only, no phone → accepted with region international', async () => {
  const { res, calls } = await call({ body: indian({ region: 'international', phone: '', whatsapp: '' }) })
  assert.equal(res.statusCode, 200)
  const sheet = calls.find((c) => c.url.includes('script.google.com'))
  assert.equal(sheet.body.phone, '')
  assert.equal(sheet.body.region, 'international')
})

test('International phone with country code is normalised', async () => {
  const { res, calls } = await call({ body: indian({ region: 'international', phone: '+44 7700 900123' }) })
  assert.equal(res.statusCode, 200)
  assert.equal(calls[0].body.phone, '+447700900123')
})

test('Newsletter sign-up is accepted with email only', async () => {
  const { res, calls } = await call({ body: { type: 'newsletter', email: 'reader@example.org', consent: 'yes', source: 'footer', submissionId: uuid(), elapsedMs: 5000 } })
  assert.equal(res.statusCode, 200)
  assert.equal(calls.find((c) => c.url.includes('script.google.com')).body.leadType, 'newsletter')
})

for (const [label, over, message] of [
  ['invalid email', { email: 'not-an-email' }, /valid email/],
  ['invalid Indian mobile', { phone: '12345' }, /10-digit Indian mobile/],
  ['missing consent', { consent: 'no' }, /permission/],
  ['bad submission id', { submissionId: 'x' }, /Invalid request/],
  ['unknown form type', { type: 'admin' }, /Invalid form type/],
  ['submitted faster than a person can type', { elapsedMs: 300 }, /wait a moment/],
]) {
  test(`Rejects ${label} with 400 and a visitor-safe message, delivering nothing`, async () => {
    const { res, calls } = await call({ body: indian(over) })
    assert.equal(res.statusCode, 400)
    assert.equal(res.body.success, false)
    assert.match(res.body.message, message)
    assert.equal(calls.length, 0)
  })
}

test('Honeypot filled → silent success, nothing delivered', async () => {
  const { res, calls } = await call({ body: indian({ mi_hp: 'http://spam.example' }) })
  assert.equal(res.statusCode, 200)
  assert.equal(calls.length, 0)
})

test('Foreign or missing Origin is refused with 403', async () => {
  for (const headers of [{ origin: 'https://evil.example' }, {}]) {
    const { res, calls } = await call({ headers, body: indian() })
    assert.equal(res.statusCode, 403)
    assert.equal(calls.length, 0)
  }
})

test('Preview deployment origin is allowed via Vercel system env', async () => {
  const env = { ...ENV, VERCEL_ENV: 'preview', VERCEL_URL: 'menopause-abc123-team.vercel.app' }
  const { res } = await call({ env, headers: { origin: 'https://menopause-abc123-team.vercel.app' }, body: indian() })
  assert.equal(res.statusCode, 200)
})

test('Rate limit: the 11th attempt from one IP in 10 minutes gets 429 with Retry-After', async () => {
  const limiter = createRateLimiter({ now: () => 1_000_000 })
  let last
  for (let i = 0; i < 11; i++) last = await call({ body: indian(), rateLimit: limiter })
  assert.equal(last.res.statusCode, 429)
  assert.ok(Number(last.res.headers['Retry-After']) > 0)
})

test('Not configured → 503, so a misconfigured deploy fails loudly instead of losing leads', async () => {
  const { res } = await call({ env: { VERCEL_ENV: 'production' }, body: indian() })
  assert.equal(res.statusCode, 503)
  assert.equal(res.body.success, false)
})

test('One destination failing → 502; the retry (same submissionId) succeeds without a second email', async () => {
  const body = indian()
  let emailAttempts = 0
  const flaky = fakeFetch({ email: () => (++emailAttempts === 1 ? [500, 'error'] : [200, '{"id":"e2"}']) })
  const first = await call({ body, fetch: flaky })
  assert.equal(first.res.statusCode, 502)
  assert.match(first.res.body.message, /try again/)
  const second = await call({ body, fetch: flaky })
  assert.equal(second.res.statusCode, 200)
  const keys = flaky.calls.filter((c) => c.url.includes('resend')).map((c) => c.init.headers['Idempotency-Key'])
  assert.deepEqual(new Set(keys), new Set([`lead-${body.submissionId}`])) // Resend dedupes on this key
  const sheetIds = flaky.calls.filter((c) => c.url.includes('script.google.com')).map((c) => c.body.submissionId)
  assert.ok(sheetIds.every((id) => id === body.submissionId)) // the Sheet script ignores the repeat
})

test('A repeat of an already delivered submission is answered without delivering again', async () => {
  const body = indian()
  const f = fakeFetch()
  await call({ body, fetch: f })
  const before = f.calls.length
  const again = await call({ body, fetch: f })
  assert.equal(again.res.statusCode, 200)
  assert.equal(f.calls.length, before)
})

test('Sheet answering something other than ok counts as a failure', async () => {
  const { res } = await call({ body: indian(), fetch: fakeFetch({ sheet: () => [200, '<html>Sign in</html>'] }) })
  assert.equal(res.statusCode, 502)
})

test('Logs never contain names, emails or phone numbers', async () => {
  const { logs } = await call({ body: indian({ name: 'Priyanka', email: 'priyanka@example.org', phone: '9123456789' }) })
  const all = logs.join('\n')
  assert.ok(all.length > 0)
  for (const pii of ['Priyanka', 'priyanka@example.org', '9123456789']) assert.ok(!all.includes(pii), `log leaked ${pii}`)
})

test('Email body escapes HTML from visitor input', () => {
  const lead = validateLead(indian({ name: '<script>alert(1)</script>' }))
  const mail = leadEmail(lead, ENV)
  assert.ok(!mail.html.includes('<script>'))
  assert.ok(mail.html.includes('&lt;script&gt;'))
})

test('Oversized bodies are refused with 413', async () => {
  const { res } = await call({ body: indian({ name: 'x'.repeat(20000) }) })
  assert.equal(res.statusCode, 413)
})
