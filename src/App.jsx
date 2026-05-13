import { useState, useEffect, useRef } from 'react'
import { Routes, Route } from 'react-router-dom'
import { supabase } from './lib/supabase.js'
import { useTweaks, TweaksPanel, TweakSection, TweakRadio, TweakColor, TweakButton } from './components/TweaksPanel.jsx'
import { Nav, Hero, HowItWorks, Catalog, Quote, Pricing, FAQ, CTA, Footer, Dashboard } from './components/Sections.jsx'
import AuthModal from './components/AuthModal.jsx'
import BodyTwinModal from './components/BodyTwinModal.jsx'
import AccountModal from './components/AccountModal.jsx'
import CatalogPage from './pages/CatalogPage.jsx'
import SavedPage from './pages/SavedPage.jsx'
import HistoryPage from './pages/HistoryPage.jsx'
import CartPage from './pages/CartPage.jsx'

const TWEAK_DEFAULTS = {
  theme: 'studio-k',
  accent: '#b8765e',
}

const ACCENT_OPTIONS = ['#b8765e', '#7c8a6b', '#3a3a3a', '#9c6f8b']

export default function App() {
  const [tweaks, setTweak] = useTweaks(TWEAK_DEFAULTS)
  const [authOpen, setAuthOpen] = useState(false)
  const [authMode, setAuthMode] = useState('signin')
  const [user, setUser] = useState(null)
  const [plan, setPlan] = useState('free')
  const [twinOpen, setTwinOpen] = useState(false)
  const [twinUser, setTwinUser] = useState(null)
  const [bodyTwin, setBodyTwin] = useState(null)
  const [displayName, setDisplayName] = useState('')
  const [accountOpen, setAccountOpen] = useState(false)
  const [passwordReset, setPasswordReset] = useState(false)
  const [cartItems, setCartItems] = useState([])
  const [savedItems, setSavedItems] = useState([])
  const [historyItems, setHistoryItems] = useState([])
  // cartOpen removed — cart is now a full page at /cart
  const pollRef = useRef(null)

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      const u = session?.user ?? null
      setUser(u)
      if (u) {
        setDisplayName(
          u.user_metadata?.full_name ||
          u.user_metadata?.name ||
          u.email?.split('@')[0] ||
          'there'
        )
      }
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'SIGNED_OUT') { setUser(null); return }
      if (event === 'PASSWORD_RECOVERY') {
        setUser(session?.user ?? null)
        setPasswordReset(true)
        setAccountOpen(true)
        return
      }
      if (event === 'SIGNED_IN' && session?.user) {
        const metaName = session.user.user_metadata?.full_name
        if (metaName) {
          supabase.from('profiles').upsert(
            { user_id: session.user.id, display_name: metaName, updated_at: new Date().toISOString() },
            { onConflict: 'user_id', ignoreDuplicates: true }
          ).then(() => {})
        }
        setUser(session.user)
        setAuthOpen(false)
      } else {
        setUser(session?.user ?? null)
      }
    })
    return () => subscription.unsubscribe()
  }, [])

  // Open body twin modal once the auth modal is fully closed
  useEffect(() => {
    if (!authOpen && twinUser && !twinOpen) setTwinOpen(true)
  }, [authOpen, twinUser])

  useEffect(() => {
    document.documentElement.dataset.theme = tweaks.theme || 'studio-k'
    document.documentElement.style.setProperty('--accent', tweaks.accent)
  }, [tweaks.theme, tweaks.accent])

  useEffect(() => {
    document.body.style.overflow = authOpen ? 'hidden' : ''
  }, [authOpen])

  useEffect(() => {
    if (!user) { setPlan('free'); setBodyTwin(null); setDisplayName(''); return }
    supabase.from('subscriptions').select('plan').eq('user_id', user.id).single()
      .then(({ data }) => setPlan(data?.plan || 'free'))
    supabase.from('body_twins').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(1).maybeSingle()
      .then(({ data }) => {
        setBodyTwin(data || null)
        if (!data) setTwinUser(user)
      })
    supabase.from('profiles').select('display_name').eq('user_id', user.id).maybeSingle()
      .then(({ data }) => {
        const name = data?.display_name
          || user.user_metadata?.full_name
          || user.user_metadata?.name
          || user.email?.split('@')[0]
          || 'there'
        setDisplayName(name)
      })
  }, [user])

  // Poll for membership update after returning from Stripe checkout
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (!params.has('checkout') || !user) return
    window.history.replaceState({}, '', window.location.pathname)
    setPlan('member')
    let attempts = 0
    pollRef.current = setInterval(async () => {
      attempts++
      const { data } = await supabase.from('subscriptions').select('plan').eq('user_id', user.id).single()
      if (data?.plan === 'member') {
        setPlan('member')
        clearInterval(pollRef.current)
      } else if (attempts >= 15) {
        clearInterval(pollRef.current)
      }
    }, 2000)
    return () => clearInterval(pollRef.current)
  }, [user])

  const openSignIn = () => { setAuthMode('signin'); setAuthOpen(true) }
  const openSignUp = () => { setAuthMode('signup'); setAuthOpen(true) }

  const handleUpgrade = async () => {
    if (!user) { openSignUp(); return }
    const res = await fetch('/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: user.id, email: user.email }),
    })
    const { url, error } = await res.json()
    if (url) window.location.href = url
    else console.error('Checkout error:', error)
  }

  const handleSignOut = () => {
    setUser(null)
    supabase.auth.signOut({ scope: 'local' }).catch(() => {})
  }

  const handleAuth = () => {
    // Modal close is handled by onAuthStateChange for both signup and signin
  }

  const handleAddToCart = (product) => {
    setCartItems(prev => prev.find(p => p.id === product.id) ? prev : [...prev, product])
    setHistoryItems(prev => [{ ...product, addedAt: new Date().toISOString() }, ...prev.filter(p => p.id !== product.id)])
  }

  const handleRemoveFromCart = (id) => {
    setCartItems(prev => prev.filter(p => p.id !== id))
  }

  const handleClearCart = () => setCartItems([])

  const handleToggleSave = (id) => {
    setSavedItems(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])
  }

  return (
    <>
      <Nav onSignIn={openSignIn} onSignUp={openSignUp} user={user} onSignOut={handleSignOut} onEditTwin={() => { setTwinUser(user); setTwinOpen(true) }} plan={plan} displayName={displayName} cartCount={cartItems.length} />
      <Routes>
        <Route path="/catalog" element={
          <main style={{ paddingTop: 72 }}>
            <CatalogPage user={user} onSignUp={openSignUp} onAddToCart={handleAddToCart} savedItems={savedItems} onToggleSave={handleToggleSave} />
          </main>
        } />
        <Route path="/saved" element={
          <main style={{ paddingTop: 72 }}>
            <SavedPage savedItems={savedItems} onToggleSave={handleToggleSave} onAddToCart={handleAddToCart} user={user} />
          </main>
        } />
        <Route path="/history" element={
          <main style={{ paddingTop: 72 }}>
            <HistoryPage historyItems={historyItems} onAddToCart={handleAddToCart} onToggleSave={handleToggleSave} savedItems={savedItems} />
          </main>
        } />
        <Route path="/cart" element={
          <main style={{ paddingTop: 72 }}>
            <CartPage cartItems={cartItems} onRemove={handleRemoveFromCart} onClearCart={handleClearCart} onCheckout={handleUpgrade} />
          </main>
        } />
        <Route path="*" element={
          user ? (
            <main>
              <Dashboard user={user} plan={plan} onUpgrade={handleUpgrade} onEditTwin={() => { setTwinUser(user); setTwinOpen(true) }} bodyTwin={bodyTwin} onOpenAccount={() => setAccountOpen(true)} displayName={displayName} />
              <Catalog />
              <Pricing onSignUp={openSignUp} onUpgrade={handleUpgrade} plan={plan} user={user} />
            </main>
          ) : (
            <main>
              <Hero onSignUp={openSignUp} />
              <HowItWorks />
              <Catalog />
              <Quote />
              <Pricing onSignUp={openSignUp} onUpgrade={handleUpgrade} plan={plan} user={user} />
              <FAQ />
              <CTA onSignUp={openSignUp} />
            </main>
          )
        } />
      </Routes>
      <Footer />

      <AuthModal
        open={authOpen}
        mode={authMode}
        onClose={() => setAuthOpen(false)}
        onSwitch={() => setAuthMode(authMode === 'signin' ? 'signup' : 'signin')}
        onAuth={handleAuth}
      />

      <BodyTwinModal
        open={twinOpen}
        user={twinUser}
        onClose={() => { setTwinOpen(false); setTwinUser(null) }}
        onSaved={(payload) => {
          setTwinOpen(false)
          setTwinUser(null)
          if (payload) setBodyTwin(payload)
        }}
      />

      <AccountModal
        open={accountOpen}
        user={user}
        displayName={displayName}
        plan={plan}
        passwordReset={passwordReset}
        onClose={() => { setAccountOpen(false); setPasswordReset(false) }}
        onUpdate={(name) => setDisplayName(name || user?.email?.split('@')[0] || '')}
        onDeleted={() => { setAccountOpen(false); setUser(null) }}
        onPlanChange={(p) => setPlan(p)}
      />

      <TweaksPanel title="Tweaks">
        <TweakSection label="Theme">
          <TweakRadio
            label="Palette"
            value={tweaks.theme}
            onChange={(v) => setTweak('theme', v)}
            options={[
              { value: 'studio-k', label: 'Bone' },
              { value: 'onyx', label: 'Onyx' },
              { value: 'cream', label: 'Cream' },
            ]}
          />
          <TweakColor
            label="Accent"
            value={tweaks.accent}
            onChange={(v) => setTweak('accent', v)}
            options={ACCENT_OPTIONS}
          />
        </TweakSection>
        <TweakSection label="Demo">
          <TweakButton onClick={openSignUp}>Open sign-up modal</TweakButton>
          <TweakButton onClick={openSignIn}>Open sign-in modal</TweakButton>
        </TweakSection>
      </TweaksPanel>
    </>
  )
}
