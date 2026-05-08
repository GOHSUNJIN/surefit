# SureFit

Virtual try-on for the way you actually shop. Drop a photo, pick a garment, get a real fit score — before checkout.

## Stack

- **Frontend** — React 18 + Vite
- **Styling** — Plain CSS (Korean-minimalist design system, Pretendard + Geist Mono)
- **Auth** — Supabase Auth *(coming soon)*
- **Database** — Supabase Postgres *(coming soon)*
- **Payments** — Stripe *(coming soon)*
- **Try-On AI** — Fashn.ai API *(coming soon)*
- **Deployment** — Vercel *(coming soon)*

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

## Project Structure

```
src/
  main.jsx                  # Entry point
  App.jsx                   # Root component, theme + auth state
  styles.css                # Global design system
  components/
    Sections.jsx            # Nav, Hero, HowItWorks, Catalog, Pricing, FAQ, CTA, Footer
    TryOn.jsx               # Interactive try-on widget
    AuthModal.jsx           # Sign-in / sign-up modal
    TweaksPanel.jsx         # Dev theme tweaker
  lib/
    image-slot.js           # Drag-and-drop photo custom element
```

## Pricing Tiers

| Plan | Price | Try-ons | Body Twins |
|------|-------|---------|------------|
| Free | $0 | 10 / month | 1 |
| Member | $9 / month | Unlimited | 3 |
| Studio | Custom | Unlimited | Unlimited |

## Roadmap

- [ ] Supabase Auth (Google, Apple, email)
- [ ] Body twin input + storage
- [ ] Fashn.ai virtual try-on integration
- [ ] Stripe subscription billing
- [ ] Customer analytics dashboard (PostHog)
- [ ] Vercel deployment
