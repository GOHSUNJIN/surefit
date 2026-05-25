# SureFit

**Virtual try-on for the way you actually shop.**

SureFit is a Singapore-based online fashion platform that helps shoppers buy clothes that actually fit — before the package arrives. Instead of guessing your size and hoping for the best, you build a "body twin" (a digital profile of your measurements), and SureFit uses it to tell you exactly which size to order and how each garment will fit your body.

**Live site:** https://surefit-nine.vercel.app

---

## What does it do?

### For shoppers
1. **Browse a curated catalog** of garments from independent and established brands
2. **Build your body twin** — enter your height, chest, waist, and hip measurements once (takes about 90 seconds)
3. **Get a fit score** on every product — a percentage that tells you how well a garment matches your body before you buy
4. **See your recommended size** — not just "you're a medium", but *why*, with exact measurements showing where it's roomy or snug
5. **Save pieces you love**, add them to your cart, and check out — all in one place
6. **Track your orders** from purchase through to delivery

### For brands and sellers
Brands apply for a business account and get access to a seller portal where they can:
- List products with multiple colours, sizes, photos, and pricing
- Set a size guide so shoppers can get fit scores on their items
- View orders and update shipping status
- See analytics (views, saves, revenue) across their catalog
- Create discount codes for promotions

### For platform admins
A separate admin portal lets the SureFit team manage users, review reports, control platform settings, and oversee all orders and sellers.

---

## Who is this for?

| Person | How they use SureFit |
|--------|----------------------|
| **Shopper (guest)** | Browse the catalog and see the virtual try-on demo — no account needed |
| **Shopper (free account)** | Full catalog access, cart, checkout, order tracking, body twin |
| **Shopper (member)** | Same as free, with expanded try-on features (coming soon) |
| **Brand / seller** | Business portal — list products, manage orders, view analytics |
| **Platform admin** | Full control over users, settings, orders, and the entire platform |

---

## Key features at a glance

- **Body twin fit scoring** — enter your measurements once, get size recommendations on every product
- **Size recommendation engine** — shows recommended size with ease values (e.g. +1.4" chest room) so you know exactly how it will feel
- **Live try-on demo** — interactive widget on the landing page showing how the system works before you sign up
- **Full shopping cart** — promo code support, per-seller delivery fees, group checkout
- **Order pipeline** — pending → confirmed → shipped → delivered, with emails at every step
- **Business seller portal** — product listings, colour variants, stock tracking, analytics, discount codes
- **Draft enforcement** — products only go live if they have colour options AND a filled size guide, protecting shoppers from incomplete listings
- **PWA** — installable on iPhone and Android like a native app
- **Singapore-first** — SGD pricing, local phone number support, Singapore sizing defaults

---

## How the fit score works

When a shopper looks at a product:
1. SureFit reads their body twin measurements
2. It compares those measurements to the brand's size guide
3. It calculates a fit score (0–100) for each size based on how closely the garment measurements match the shopper's body
4. It recommends the best size and shows the difference in inches/cm for chest, waist, and hips

A score of 90+ means the fit is near-perfect. Below 80 means the shopper might want to consider sizing up or down.

---

## Tech overview (for developers)

> This section is for people who want to run or contribute to the codebase.

| Layer | Technology | What it does |
|-------|-----------|--------------|
| Frontend | React 18 + Vite | Everything the user sees and interacts with |
| Styling | Plain CSS | Custom design system — warm Korean-minimalist aesthetic, Pretendard + Geist Mono fonts |
| Auth | Supabase Auth | Email/password sign-in and Google login |
| Database | Supabase (PostgreSQL) | All app data — users, products, orders, reviews |
| File storage | Supabase Storage | Product photos and user avatars |
| Payments | Stripe | Subscription billing for member plans |
| Emails | Resend | Order confirmations, shipping updates, stock alerts |
| Deployment | Vercel | Hosting and serverless API functions |

### Running it locally

You'll need [Node.js](https://nodejs.org) installed. Then:

```bash
# 1. Install dependencies
npm install

# 2. Create a .env.local file with your credentials (see below)

# 3. Start the development server
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

### Environment variables

Create a file called `.env.local` in the root folder with these values:

```env
VITE_SUPABASE_URL=         # Your Supabase project URL
VITE_SUPABASE_ANON_KEY=    # Supabase public anon key
SUPABASE_SERVICE_ROLE_KEY= # Supabase service role key (server-side only)
STRIPE_SECRET_KEY=         # Stripe secret key
STRIPE_MEMBER_PRICE_ID=    # Stripe price ID for the member subscription
STRIPE_WEBHOOK_SECRET=     # Stripe webhook signing secret
VITE_APP_URL=              # Your app's public URL (e.g. https://surefit-nine.vercel.app)
RESEND_API_KEY=            # Resend API key for sending emails
FROM_EMAIL=                # The "from" address for outgoing emails
```

### Database setup

1. Go to your [Supabase](https://supabase.com) project → SQL Editor
2. Run `supabase_migrations.sql` — creates all the tables
3. Run `supabase_stock_functions.sql` — adds the stock reservation logic used at checkout

### Project structure

```
surefit/
├── api/                    # Serverless backend functions (checkout, orders, etc.)
├── public/                 # Static files (icons, manifest for PWA)
├── scripts/                # Utility scripts (e.g. seed products)
├── src/
│   ├── components/         # Reusable UI pieces
│   │   ├── admin/          # Admin portal views
│   │   └── business/       # Seller portal components
│   ├── lib/                # Shared logic (Supabase client, hooks, utilities)
│   ├── pages/              # Full page views (Catalog, Product, Orders, etc.)
│   ├── sections/           # Landing page sections (Hero, Pricing, FAQ, etc.)
│   └── styles.css          # All styling in one file
└── index.html
```

### Database tables

| Table | What it stores |
|-------|---------------|
| `profiles` | User info — name, avatar, phone, address, brand size guide |
| `body_twins` | Shopper measurements (height, chest, waist, hip) |
| `subscriptions` | Each user's plan (free / member / business / admin) |
| `products` | The catalog — colours, sizes, photos, price, size guide |
| `orders` | Purchase records — status, tracking, discount applied |
| `saved_items` | Products each shopper has hearted/saved |
| `reviews` | Star ratings and written reviews per product |
| `discount_codes` | Promo codes — percentage or fixed amount, usage limits |
| `reports` | User feedback and support requests |
| `settings` | Platform-wide config (maintenance mode, announcements) |
| `stock_notifications` | "Notify me when back in stock" subscriptions |

---

## Roadmap

- [ ] Fashn.ai virtual try-on integration (overlay garment on real photo)
- [ ] Member plan — expanded try-on limits
- [ ] Try-on Studio inside the dashboard
- [ ] More regions beyond Singapore

---

## Questions?

This project is built and maintained by [@GOHSUNJIN](https://github.com/GOHSUNJIN). For issues or suggestions, open a GitHub issue or reach out directly.
