# SureFit

Virtual try-on for the way you actually shop. Browse a curated catalog, save pieces you love, and try them on with your body twin — before you buy.

**Live:** https://surefit-nine.vercel.app · **Based in:** Singapore

---

## Stack

| Layer | Tech |
|-------|------|
| Frontend | React 18 + Vite |
| Styling | Plain CSS (Korean-minimalist, Pretendard + Geist Mono) |
| Auth | Supabase Auth (email + Google OAuth) |
| Database | Supabase Postgres |
| Storage | Supabase Storage |
| Payments | Stripe (subscription billing) |
| Email | Resend (transactional) |
| Deployment | Vercel |
| PWA | Web App Manifest + service worker |

---

## Quick Start

```bash
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

---

## Environment Variables

```env
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
STRIPE_SECRET_KEY=
STRIPE_MEMBER_PRICE_ID=
STRIPE_WEBHOOK_SECRET=
VITE_APP_URL=
RESEND_API_KEY=
FROM_EMAIL=
```

---

## Membership Tiers

| Plan | Access |
|------|--------|
| **Guest** | Landing page; catalog visible, interactions prompt sign-up |
| **Free** | Catalog, cart, checkout, saved, history, reviews, order history |
| **Member** | Same as Free (expanded try-on limits coming) |
| **Business** | Business portal — product CRUD, orders, analytics, discount codes, storefront |
| **Admin** | All routes — user management, orders, discount codes, platform settings |
| **Master** | Same as Admin; protected from modification by regular admins |

---

## Features

**Catalog & Shopping**
- Search autocomplete with brand avatars, multi-select size + colour filters, sort
- Recently viewed row on catalog page (localStorage-persisted)
- Product quick view modal with stock, notify-me, OOS alerts
- Full product page — multi-photo gallery, fit score, reviews, verified purchase badge, size guide
- OG meta tags per product including price (`og:price:amount`, `product:price:amount`)
- Cart drawer with promo codes, per-seller delivery fees, group checkout

**Orders**
- Full order pipeline: `pending → confirmed → shipped → delivered → returned`
- Buyers can cancel pending orders and reorder past items
- Transactional emails on every status change; tracking link shown when shipped

**Business Portal**
- Product CRUD — variants, multi-image per colour, sale price + expiry, size guide
- Draft enforcement — requires colour variant + size guide before publishing
- Bulk publish/unpublish, low-stock alerts (badge + email), CSV export
- Analytics with 7d / 30d / All-time toggle, revenue goal progress bar, per-SKU orders + revenue breakdown
- Discount codes — percent or fixed, scoped to business or global, revenue analytics, CSV export

**Admin / Master Portal**
- User management, plan editing, magic-link login switching
- Platform settings — maintenance mode, new badge threshold, signup toggles
- Global + business-scoped discount codes, reports inbox
- Analytics dashboard across all products and users

**Other**
- Body twin (measurements) → fit size recommendation on product pages
- Notify-me subscriptions per size; email when back in stock
- PWA — installable on iOS + Android

---

## Project Structure

```
src/
├── constants/          # Shared constants (plan colours)
├── lib/                # Supabase client, hooks, utilities
├── sections/           # Landing page sections (Nav, Hero, Pricing, …)
├── pages/              # Route-level pages
├── components/
│   ├── admin/          # Admin portal views (Users, Analytics, Settings, …)
│   ├── business/       # Business portal components (StockGrid, BizNavItem)
│   ├── Icons.jsx       # Shared SVG icon components
│   ├── Stars.jsx       # Star rating, RatingBar, Avatar
│   ├── ReviewForm.jsx  # Review submission form
│   └── …               # Other shared components
└── styles.css
```

---

## Database Tables

| Table | Description |
|-------|-------------|
| `profiles` | Display name, avatar, phone, address, social links, brand default size guide |
| `body_twins` | Chest, waist, hip measurements for fit score |
| `subscriptions` | Plan per user (auto-created `free` on sign-up) |
| `saved_items` | Per-user saved product IDs |
| `products` | Catalog — variants (jsonb), sizes, tags, `owner_id`, `featured`, `size_guide` |
| `orders` | Full order records — status, tracking URL, discount, delivery fee |
| `reviews` | Star ratings + body text; unique per user per product |
| `discount_codes` | Percent or fixed; usage limits, expiry, business/global scope |
| `reports` | User feedback — open/resolved, admin-managed |
| `settings` | Single-row platform config |
| `stock_notifications` | Per-user OOS notify-me subscriptions (product + size) |

---

## Setup

**Run SQL migrations** — paste `supabase_migrations.sql` into the Supabase SQL Editor.

**Run stock functions** — paste `supabase_stock_functions.sql` into the Supabase SQL Editor (handles atomic stock reserve/release on checkout).

**Seed products:**
```bash
node --env-file=.env.local scripts/seed-products.js
```

---

## Supabase Storage Buckets

| Bucket | Path pattern |
|--------|-------------|
| `product-images` | `{productId}/variant-{colorHex}-{slot}.{ext}` |
| `avatars` | `{userId}.{ext}` |

---

## Roadmap

- [ ] Fashn.ai virtual try-on integration
- [ ] Member plan expanded try-on limits
