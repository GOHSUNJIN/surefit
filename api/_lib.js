// Shared helpers for API routes. Prefixed with _ so Vercel does not deploy
// it as its own serverless function.
import { createClient } from '@supabase/supabase-js'

export const supabaseAdmin = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

// HTML-escape text that goes into an email.
export function esc(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

// Sale price while the sale runs, otherwise the normal price.
export function effectivePrice(prod) {
  if (prod.sale_price !== null && prod.sale_price !== undefined) {
    if (!prod.sale_ends_at || new Date(prod.sale_ends_at) > new Date()) return prod.sale_price
  }
  return prod.price
}

// One email to one address. Returns { ok, error }.
export async function sendEmail(to, subject, html, text, { replyTo } = {}) {
  if (!process.env.RESEND_API_KEY || !to) return { ok: false, error: 'Email service not configured' }
  try {
    const resp = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: process.env.FROM_EMAIL || 'orders@surefit.co',
        to, subject, html, text,
        ...(replyTo ? { reply_to: replyTo } : {}),
      }),
    })
    if (!resp.ok) return { ok: false, error: `Email failed (${resp.status})` }
    return { ok: true }
  } catch (err) {
    console.error('[sendEmail]', err)
    return { ok: false, error: 'Email failed' }
  }
}

// shortcut: in-memory limit per server copy. Good enough for light abuse;
// move to the database if real attacks show up.
const buckets = new Map()
export function rateLimit(key, max = 20, windowMs = 60_000) {
  const now = Date.now(); const e = buckets.get(key)
  if (!e || now - e.t > windowMs) { buckets.set(key, { n: 1, t: now }); return false }
  if (e.n >= max) return true
  e.n++; return false
}

export function clientIp(req) {
  return (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown'
}

// Signed-in user from the Authorization header, or null.
export async function getUser(req) {
  const token = req.headers.authorization?.replace('Bearer ', '')
  if (!token) return null
  const { data: { user }, error } = await supabaseAdmin.auth.getUser(token)
  return error ? null : user || null
}

export async function getPlan(userId) {
  const { data } = await supabaseAdmin.from('subscriptions').select('plan').eq('user_id', userId).single()
  return data?.plan || 'free'
}

// Every auth user, page by page (the API returns at most 1000 at a time).
export async function listAllUsers() {
  const all = []
  for (let page = 1; page <= 50; page++) {
    const { data, error } = await supabaseAdmin.auth.admin.listUsers({ page, perPage: 1000 })
    if (error) throw error
    const users = data?.users || []
    all.push(...users)
    if (users.length < 1000) break
  }
  return all
}

// Orders still waiting on a seller, or confirmed but not shipped. A person
// with any of these can't delete their account.
export const OPEN_ORDER_STATUSES = ['pending', 'confirmed']
