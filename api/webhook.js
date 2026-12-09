import Stripe from 'stripe'
import { createClient } from '@supabase/supabase-js'

export const config = { api: { bodyParser: false } }

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY)
const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

function getRawBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []
    req.on('data', c => chunks.push(c))
    req.on('end', () => resolve(Buffer.concat(chunks)))
    req.on('error', reject)
  })
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end()

  const rawBody = await getRawBody(req)
  const sig = req.headers['stripe-signature']

  let event
  try {
    event = stripe.webhooks.constructEvent(rawBody, sig, process.env.STRIPE_WEBHOOK_SECRET)
  } catch (err) {
    return res.status(400).json({ error: `Webhook error: ${err.message}` })
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object
    // Never turn a seller or staff account into a member.
    const { data: current } = await supabase.from('subscriptions').select('plan').eq('user_id', session.metadata.supabase_uid).maybeSingle()
    if (current?.plan && !['free', 'member'].includes(current.plan)) {
      console.error('[webhook] skipped plan change for', current.plan, session.metadata.supabase_uid)
      return res.status(200).json({ received: true, skipped: true })
    }
    const { error } = await supabase.from('subscriptions').upsert({
      user_id: session.metadata.supabase_uid,
      stripe_customer_id: session.customer,
      stripe_subscription_id: session.subscription,
      plan: 'member',
      status: 'active',
      updated_at: new Date().toISOString(),
    }, { onConflict: 'user_id' })
    if (error) {
      console.error('[webhook] subscription upsert failed:', error)
      return res.status(500).json({ error: 'Subscription sync failed' })
    }
  }

  if (event.type === 'customer.subscription.deleted') {
    const { error } = await supabase.from('subscriptions')
      .update({ plan: 'free', status: 'cancelled', updated_at: new Date().toISOString() })
      .eq('stripe_customer_id', event.data.object.customer).eq('plan', 'member')
    if (error) {
      console.error('[webhook] subscription update failed:', error)
      return res.status(500).json({ error: 'Subscription sync failed' })
    }
  }

  res.status(200).json({ received: true })
}
