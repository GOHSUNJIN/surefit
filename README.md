# SureFit

Virtual try-on for the way you actually shop. Drop a photo, pick a garment, get a real fit score — before checkout.

## Stack

- **Frontend** — React 18 + Vite
- **Styling** — Plain CSS (Korean-minimalist design system, Pretendard + Geist Mono)
- **Auth** — Supabase Auth (email + Google OAuth)
- **Database** — Supabase Postgres
- **Payments** — Stripe (subscription billing)
- **Email** — Resend SMTP
- **Deployment** — Vercel

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

## Environment Variables

```env
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
STRIPE_SECRET_KEY=
STRIPE_MEMBER_PRICE_ID=
STRIPE_WEBHOOK_SECRET=
VITE_STRIPE_PUBLISHABLE_KEY=
VITE_APP_URL=
```

## Project Structure

```
src/
  main.jsx                  # Entry point
  App.jsx                   # Root component, auth + plan + body twin state
  styles.css                # Global design system
  components/
    Sections.jsx            # Nav, Hero, HowItWorks, Catalog, Pricing, FAQ, CTA, Footer, Dashboard
    AuthModal.jsx           # Sign-in / sign-up modal (email + Google)
    BodyTwinModal.jsx       # Body measurements input (imperial / metric)
    AccountModal.jsx        # Profile, password, delete account
    TweaksPanel.jsx         # Dev theme tweaker
  lib/
    supabase.js             # Supabase client
    image-slot.js           # Drag-and-drop photo custom element
api/
  checkout.js               # Stripe checkout session
  webhook.js                # Stripe webhook → subscription sync
  delete-account.js         # Authenticated account deletion
```

## Database Tables

| Table | Description |
|-------|-------------|
| `profiles` | Display name per user |
| `body_twins` | Height, chest, waist, hip measurements |
| `subscriptions` | Plan per user (free / member), synced via Stripe webhook |

## Pricing Tiers

| Plan | Price | Try-ons | Body Twins |
|------|-------|---------|------------|
| Free | $0 | 10 / month | 1 |
| Member | $9 / month | Unlimited | 3 |

## Roadmap

- [x] Supabase Auth (Google + email)
- [x] Body twin input + storage (imperial / metric)
- [x] Stripe subscription billing
- [x] Stripe webhook → plan sync
- [x] Account settings (display name, password, delete account)
- [ ] Fashn.ai virtual try-on integration
- [ ] Try-on history
- [ ] Saved items
