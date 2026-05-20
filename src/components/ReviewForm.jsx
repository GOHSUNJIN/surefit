import { useState, useRef } from 'react'
import { supabase } from '../lib/supabase.js'
import { Stars } from './Stars.jsx'

export default function ReviewForm({ productId, user, onSubmitted, initialRating = 0, initialBody = '', initialImageUrl = null, isEdit = false }) {
  const [rating, setRating] = useState(initialRating)
  const [body, setBody] = useState(initialBody)
  const [imageFile, setImageFile] = useState(null)
  const [imagePreview, setImagePreview] = useState(initialImageUrl)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const fileRef = useRef(null)

  const handleImage = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setImageFile(file)
    setImagePreview(URL.createObjectURL(file))
  }

  const removeImage = () => { setImageFile(null); setImagePreview(null); if (fileRef.current) fileRef.current.value = '' }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!rating) return
    setLoading(true); setError(null)
    let image_url = initialImageUrl
    if (imageFile) {
      const ext = imageFile.name.split('.').pop()
      const path = `${productId}/${user.id}.${ext}`
      const { error: upErr } = await supabase.storage.from('review-images').upload(path, imageFile, { upsert: true, contentType: imageFile.type })
      if (upErr) { setError('Image upload failed'); setLoading(false); return }
      image_url = supabase.storage.from('review-images').getPublicUrl(path).data.publicUrl
    } else if (imagePreview === null) {
      image_url = null
    }
    const { error: err } = await supabase.from('reviews').upsert(
      { product_id: productId, user_id: user.id, rating, body: body.trim() || null, image_url: image_url || null },
      { onConflict: 'product_id,user_id' }
    )
    setLoading(false)
    if (err) { setError(err.message); return }
    onSubmitted()
  }

  return (
    <form onSubmit={handleSubmit} className="pp-review-form">
      <div>
        <div className="product-page__label" style={{ marginBottom: 10 }}>Your rating</div>
        <Stars rating={rating} interactive onRate={setRating} size="lg" />
      </div>
      <textarea
        className="biz-form__input biz-form__textarea"
        placeholder="Share your thoughts on fit, quality, or styling…"
        value={body}
        onChange={e => setBody(e.target.value)}
        rows={4}
        style={{ resize: 'none' }}
      />
      <div>
        <div className="product-page__label" style={{ marginBottom: 8 }}>Photo <span style={{ color: 'var(--ink-3)', fontWeight: 400 }}>· optional</span></div>
        {imagePreview ? (
          <div style={{ position: 'relative', display: 'inline-block' }}>
            <img src={imagePreview} alt="Review" style={{ width: 96, height: 96, objectFit: 'cover', borderRadius: 4, border: '1px solid var(--hairline)', display: 'block' }} />
            <button type="button" onClick={removeImage} style={{ position: 'absolute', top: -8, right: -8, width: 20, height: 20, borderRadius: '50%', background: 'var(--ink)', color: 'var(--surface)', border: 'none', cursor: 'pointer', fontSize: 13, lineHeight: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>×</button>
          </div>
        ) : (
          <button type="button" className="pp-photo-upload-btn" onClick={() => fileRef.current?.click()}>
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" aria-hidden="true"><rect x="1" y="3" width="14" height="11" rx="1.5"/><circle cx="8" cy="8.5" r="2.3"/><path d="M5 3l1-2h4l1 2"/></svg>
            Add photo
          </button>
        )}
        <input ref={fileRef} type="file" accept="image/*" onChange={handleImage} style={{ display: 'none' }} />
      </div>
      {error && <div style={{ fontSize: 12, color: 'red' }}>{error}</div>}
      <button type="submit" className="btn btn--solid" disabled={loading || !rating} style={{ alignSelf: 'flex-start' }}>
        {loading ? 'Submitting…' : isEdit ? 'Update review' : 'Post review'}
      </button>
    </form>
  )
}
