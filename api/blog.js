import { createClient } from '@supabase/supabase-js'

const supabaseAdmin = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

async function verifyAdmin(token) {
  if (!token) return null
  const { data: { user }, error } = await supabaseAdmin.auth.getUser(token)
  if (error || !user) return null
  const { data: sub } = await supabaseAdmin.from('subscriptions').select('plan').eq('user_id', user.id).single()
  return (sub?.plan === 'admin' || sub?.plan === 'master') ? user : null
}

export default async function handler(req, res) {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '')

    if (req.method === 'GET') {
      const admin = await verifyAdmin(token)
      let query = supabaseAdmin.from('blog_posts').select('*').order('created_at', { ascending: false })
      if (!admin) query = query.eq('published', true)
      const { data, error } = await query
      if (error) return res.status(500).json({ error: error.message })
      return res.status(200).json({ posts: data })
    }

    const admin = await verifyAdmin(token)
    if (!admin) return res.status(403).json({ error: 'Forbidden' })

    if (req.method === 'POST') {
      const { title, slug, excerpt, content, cover_image_url, published, author } = req.body
      if (!title || !slug) return res.status(400).json({ error: 'Title and slug are required' })
      const { data, error } = await supabaseAdmin.from('blog_posts').insert({
        title, slug,
        excerpt: excerpt || '',
        content: content || '',
        cover_image_url: cover_image_url || null,
        published: published ?? false,
        author: author || null,
      }).select().single()
      if (error) {
        if (error.code === '23505') return res.status(409).json({ error: `The slug "${slug}" is already in use. Choose a different one.` })
        return res.status(500).json({ error: error.message })
      }
      return res.status(201).json({ post: data })
    }

    if (req.method === 'PATCH') {
      const { id, ...rest } = req.body
      if (!id) return res.status(400).json({ error: 'id required' })
      const allowed = ['title', 'slug', 'excerpt', 'content', 'cover_image_url', 'published', 'author']
      const updates = Object.fromEntries(Object.entries(rest).filter(([k]) => allowed.includes(k)))
      updates.updated_at = new Date().toISOString()
      const { error } = await supabaseAdmin.from('blog_posts').update(updates).eq('id', id)
      if (error) {
        if (error.code === '23505') return res.status(409).json({ error: `The slug "${updates.slug}" is already in use. Choose a different one.` })
        return res.status(500).json({ error: error.message })
      }
      return res.status(200).json({ success: true })
    }

    if (req.method === 'DELETE') {
      const { id } = req.body
      if (!id) return res.status(400).json({ error: 'id required' })
      const { error } = await supabaseAdmin.from('blog_posts').delete().eq('id', id)
      if (error) return res.status(500).json({ error: error.message })
      return res.status(200).json({ success: true })
    }

    res.status(405).end()
  } catch (err) {
    res.status(500).json({ error: err.message || 'Internal server error' })
  }
}
