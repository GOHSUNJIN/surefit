# SureFit

Virtual try-on for the way you actually shop. Browse a curated catalog, save pieces you love, and try them on with your body twin — before you buy.

**Live:** https://surefit-nine.vercel.app  
**Based in:** Singapore

## Stack

- **Frontend** — React 18 + Vite
- **Styling** — Plain CSS (Korean-minimalist design system, Pretendard + Geist Mono)
- **Auth** — Supabase Auth (email + Google OAuth)
- **Database** — Supabase Postgres
- **Storage** — Supabase Storage (product images)
- **Payments** — Stripe (subscription billing)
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
VITE_APP_URL=
```

## Project Structure

```
src/
  main.jsx                  # Entry point
  App.jsx                   # Root — auth, plan, routing, saved/history state
  styles.css                # Global design system
  components/
    Sections.jsx            # Nav, Hero, HowItWorks, Catalog, Pricing, FAQ, CTA, Footer, Dashboard
    AuthModal.jsx           # Sign-in / sign-up modal (email + Google)
    BodyTwinModal.jsx       # Body measurements input (imperial / metric)
    AccountModal.jsx        # Profile, password, billing, delete account
    ProductModal.jsx        # Product detail overlay (description, sizes, save, try-on)
    GarmentSilhouette.jsx   # SVG silhouette fallback per category
    TweaksPanel.jsx         # Dev theme tweaker
  pages/
    CatalogPage.jsx         # Full catalog with search, filter, sort
    SavedPage.jsx           # User's saved items
    HistoryPage.jsx         # Save history grouped by date
    PlansPage.jsx           # Pricing tiers
    BusinessPage.jsx        # Business portal — product CRUD (business/admin only)
  lib/
    supabase.js             # Supabase client
    products.js             # Static product fallback + TONE_MAP
    useProducts.js          # Hook — fetches products from Supabase, falls back to static
api/
  checkout.js               # Stripe checkout session
  webhook.js                # Stripe webhook → subscription sync
  cancel-subscription.js    # Cancel Stripe subscription
  delete-account.js         # Authenticated account deletion
scripts/
  seed-products.js          # Upserts product catalog into Supabase
```

## Database Tables

| Table | Description |
|-------|-------------|
| `profiles` | Display name per user |
| `body_twins` | Height, chest, waist, hip measurements |
| `subscriptions` | Plan per user, synced via Stripe webhook |
| `saved_items` | Per-user saved product IDs |
| `products` | Product catalog (name, brand, category, price, description, sizes, tags, image) |

## Supabase Storage

| Bucket | Description |
|--------|-------------|
| `product-images` | Garment images uploaded via the Business Portal |

## Membership Tiers

| Plan | Access |
|------|--------|
| **Guest** | Marketing landing page only |
| **Free** | Catalog, Saved, History, Plans |
| **Member** | Same as Free (expanded try-on limits) |
| **Business** | Business Portal only (product management) |
| **Admin** | Full access — all routes |

## Seeding Products

```bash
node --env-file=.env.local scripts/seed-products.js
```

## Roadmap

- [x] Supabase Auth (Google + email)
- [x] Body twin input + storage (imperial / metric)
- [x] Stripe subscription billing + cancellation
- [x] Account settings (display name, password, delete account)
- [x] Product catalog with search, filter, sort
- [x] Save items + persist to Supabase
- [x] Save history grouped by date
- [x] Product detail modal (description, sizes, colourway)
- [x] Business Portal — add, edit, delete products with image upload
- [x] 5-tier membership access control
- [ ] Fashn.ai virtual try-on integration
- [ ] Business dashboard, analytics, orders, settings
- [ ] Admin dashboard + user management
