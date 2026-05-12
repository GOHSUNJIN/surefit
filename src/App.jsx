import { useState, useEffect } from 'react'
import { supabase } from './lib/supabase.js'
import { useTweaks, TweaksPanel, TweakSection, TweakRadio, TweakColor, TweakButton } from './components/TweaksPanel.jsx'
import { Nav, Hero, HowItWorks, Catalog, Quote, Pricing, FAQ, CTA, Footer, Dashboard } from './components/Sections.jsx'
import AuthModal from './components/AuthModal.jsx'
import BodyTwinModal from './components/BodyTwinModal.jsx'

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

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null)
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'SIGNED_OUT') { setUser(null); return }
      setUser(session?.user ?? null)
      if (event === 'SIGNED_IN' && session?.user) {
        setAuthOpen(false)
        const { data } = await supabase.from('body_twins').select('id').eq('user_id', session.user.id).limit(1)
        if (!data || data.length === 0) {
          setTwinUser(session.user)
          setTwinOpen(true)
        }
      }
    })
    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => {
    document.documentElement.dataset.theme = tweaks.theme || 'studio-k'
    document.documentElement.style.setProperty('--accent', tweaks.accent)
  }, [tweaks.theme, tweaks.accent])

  useEffect(() => {
    document.body.style.overflow = authOpen ? 'hidden' : ''
  }, [authOpen])

  useEffect(() => {
    if (!user) { setPlan('free'); return }
    supabase.from('subscriptions').select('plan').eq('user_id', user.id).single()
      .then(({ data }) => setPlan(data?.plan || 'free'))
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

  const handleAuth = async (authUser) => {
    setAuthOpen(false)
    if (authMode === 'signup' && authUser) {
      const { data } = await supabase.from('body_twins').select('id').eq('user_id', authUser.id).limit(1)
      if (!data || data.length === 0) {
        setTwinUser(authUser)
        setTwinOpen(true)
      }
    }
  }

  return (
    <>
      <Nav onSignIn={openSignIn} onSignUp={openSignUp} user={user} onSignOut={handleSignOut} onEditTwin={() => { setTwinUser(user); setTwinOpen(true) }} plan={plan} />
      {user ? (
        <main>
          <Dashboard user={user} plan={plan} onUpgrade={handleUpgrade} onEditTwin={() => { setTwinUser(user); setTwinOpen(true) }} />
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
      )}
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
        onClose={() => setTwinOpen(false)}
        onSaved={() => setTwinOpen(false)}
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
