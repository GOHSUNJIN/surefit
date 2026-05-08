import { useState, useEffect } from 'react'
import { useTweaks, TweaksPanel, TweakSection, TweakRadio, TweakColor, TweakButton } from './components/TweaksPanel.jsx'
import { Nav, Hero, HowItWorks, Catalog, Quote, Pricing, FAQ, CTA, Footer } from './components/Sections.jsx'
import AuthModal from './components/AuthModal.jsx'

const TWEAK_DEFAULTS = {
  theme: 'studio-k',
  accent: '#b8765e',
}

const ACCENT_OPTIONS = ['#b8765e', '#7c8a6b', '#3a3a3a', '#9c6f8b']

export default function App() {
  const [tweaks, setTweak] = useTweaks(TWEAK_DEFAULTS)
  const [authOpen, setAuthOpen] = useState(false)
  const [authMode, setAuthMode] = useState('signin')

  useEffect(() => {
    document.documentElement.dataset.theme = tweaks.theme || 'studio-k'
    document.documentElement.style.setProperty('--accent', tweaks.accent)
  }, [tweaks.theme, tweaks.accent])

  useEffect(() => {
    document.body.style.overflow = authOpen ? 'hidden' : ''
  }, [authOpen])

  const openSignIn = () => { setAuthMode('signin'); setAuthOpen(true) }
  const openSignUp = () => { setAuthMode('signup'); setAuthOpen(true) }

  return (
    <>
      <Nav onSignIn={openSignIn} onSignUp={openSignUp} />
      <main>
        <Hero onSignUp={openSignUp} />
        <HowItWorks />
        <Catalog />
        <Quote />
        <Pricing onSignUp={openSignUp} />
        <FAQ />
        <CTA onSignUp={openSignUp} />
      </main>
      <Footer />

      <AuthModal
        open={authOpen}
        mode={authMode}
        onClose={() => setAuthOpen(false)}
        onSwitch={() => setAuthMode(authMode === 'signin' ? 'signup' : 'signin')}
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
