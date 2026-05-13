import { createClient } from '@supabase/supabase-js'

const supabaseAdmin = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end()

  const token = req.headers.authorization?.replace('Bearer ', '')
  if (!token) return res.status(401).json({ error: 'Unauthorized' })

  const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(token)
  if (authError || !user) return res.status(401).json({ error: 'Unauthorized' })

  try {
    // Delete owned products and their storage images
    const { data: ownedProducts } = await supabaseAdmin
      .from('products').select('id').eq('owner_id', user.id)
    if (ownedProducts?.length) {
      for (const { id } of ownedProducts) {
        const { data: files } = await supabaseAdmin.storage
          .from('product-images').list(id)
        if (files?.length) {
          await supabaseAdmin.storage
            .from('product-images').remove(files.map(f => `${id}/${f.name}`))
        }
      }
      await supabaseAdmin.from('products')
        .delete().eq('owner_id', user.id)
    }

    await supabaseAdmin.from('saved_items').delete().eq('user_id', user.id)
    await supabaseAdmin.from('body_twins').delete().eq('user_id', user.id)
    await supabaseAdmin.from('profiles').delete().eq('user_id', user.id)
    await supabaseAdmin.from('subscriptions').delete().eq('user_id', user.id)

    const { error } = await supabaseAdmin.auth.admin.deleteUser(user.id)
    if (error) return res.status(500).json({ error: error.message })
    res.status(200).json({ success: true })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
}
