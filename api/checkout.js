import Stripe from 'stripe'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY)

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end()

  const { userId, email } = req.body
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
