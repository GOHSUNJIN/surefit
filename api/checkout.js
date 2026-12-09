import Stripe from 'stripe'
import { createClient } from '@supabase/supabase-js'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY)
const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end()

  const token = req.headers.authorization?.replace('Bearer ', '')
  if (!token) return res.status(401).json({ error: 'Unauthorized' })
  const { data: { user }, error: authErr } = await supabase.auth.getUser(token)
  if (authErr || !user) return res.status(401).json({ error: 'Unauthorized' })

  // Cancel subscription
  if (req.body?.action === 'cancel') {
    const { data: sub } = await supabase
      .from('subscriptions')
      .select('stripe_subscription_id')
      .eq('user_id', user.id)
      .single()

    if (!sub?.stripe_subscription_id) {
      return res.status(400).json({ error: 'No active subscription found.' })
    }

    try {
      await stripe.subscriptions.cancel(sub.stripe_subscription_id)
      await supabase.from('subscriptions')
        .update({ plan: 'free', status: 'cancelled', updated_at: new Date().toISOString() })
        .eq('user_id', user.id).eq('plan', 'member')
      supabase.from('activity_logs').insert({
        actor_id: user.id, actor_email: user.email, actor_plan: 'member',
        action: 'user.subscription.cancelled', target_type: 'user',
        target_id: user.id, target_name: user.email,
        metadata: { stripe_subscription_id: sub.stripe_subscription_id },
      }).then(() => {}).catch(err => console.error('[activity_log]', err))
      return res.status(200).json({ ok: true })
    } catch (err) {
      return res.status(500).json({ error: err.message })
    }
  }

  // Create checkout session
  const { userId, email } = req.body
  if (!userId || !email) return res.status(400).json({ error: 'Missing userId or email' })
  if (user.id !== userId) return res.status(403).json({ error: 'Forbidden' })

  // Block duplicate subscriptions
  const { data: existingSub } = await supabase
    .from('subscriptions')
    .select('plan')
    .eq('user_id', userId)
    .single()
  if (existingSub?.plan === 'member') {
    return res.status(400).json({ error: 'You are already a member.' })
  }
  if (existingSub?.plan && existingSub.plan !== 'free') {
    return res.status(400).json({ error: 'Seller and staff accounts already have full access.' })
  }

  const appUrl = process.env.VITE_APP_URL || 'http://localhost:5173'

  try {
    const existing = await stripe.customers.list({ email, limit: 1 })
    let customer = existing.data[0]
    if (!customer) {
      customer = await stripe.customers.create({
        email,
        metadata: { supabase_uid: userId },
      })
    }

    const session = await stripe.checkout.sessions.create({
      customer: customer.id,
      mode: 'subscription',
      payment_method_types: ['card'],
      line_items: [{ price: process.env.STRIPE_MEMBER_PRICE_ID, quantity: 1 }],
      success_url: `${appUrl}?checkout=success`,
      cancel_url: `${appUrl}/#pricing`,
      metadata: { supabase_uid: userId },
    })

    res.status(200).json({ url: session.url })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
}
