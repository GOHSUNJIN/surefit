# SureFit

**Virtual try-on for the way you actually shop.**

SureFit is a Singapore-based online fashion platform that helps shoppers buy clothes that actually fit — before the package arrives. Instead of guessing your size, you build a "body twin" (a digital profile of your measurements), and SureFit uses it to tell you exactly which size to order and how each garment will feel on your body.

**Live site:** https://surefit-nine.vercel.app

---

## What does it do?

### For shoppers
1. **Browse a curated catalog** of garments from independent and established brands
2. **Build your body twin** — enter your height, chest, waist, and hip measurements once (takes about 90 seconds)
3. **Get a fit score** on every product — a percentage that tells you how well a garment matches your body before you buy
4. **See your recommended size** — not just "you're a medium", but *why*, with exact cm/inch differences showing where it's roomy or snug
5. **Save pieces you love**, add them to your cart, and check out — all in one place
6. **Track your orders** from purchase through to delivery with live status updates

### For brands and sellers
Brands apply for a business account and get a full seller portal where they can:
- List products with multiple colours, sizes, photos, and pricing
- Set a size guide so shoppers get fit scores on their items
- Manage orders and update shipping status
- View analytics (views, saves, revenue) across their catalog
- Create and manage discount codes

### For platform admins
A separate admin portal lets the SureFit team manage users, review reports, control platform settings, and oversee all orders and sellers across the platform.

---

## Who is this for?

| Person | How they use SureFit |
|--------|----------------------|
| **Shopper (guest)** | Browse the catalog and interact with the live try-on demo — no account needed |
| **Shopper (free account)** | Full catalog, cart, checkout, order tracking, body twin, save up to 10 items |
| **Shopper (member)** | Same as free with unlimited saves and expanded try-on features (coming soon) |
| **Brand / seller** | Business portal — list products, manage orders, analytics, discount codes |
| **Platform admin** | Full control over users, settings, orders, and the entire platform |

---

## Features

### Shopping & Discovery
- **Full catalog** with search, category filters, size filters, colour filters, price range filters, and sort options (featured, newest, price)
- **Search autocomplete** with brand avatars in the dropdown
- **Product pages** with multi-photo gallery, colour variant selector, detailed size chart, fit score, and brand info
- **Sale pricing** — sale price displayed with the original crossed out; "SALE" and "NEW" badges on cards
- **Quick view modal** — preview a product without leaving the catalog page
- **Recently viewed** — a carousel strip at the top of the catalog showing the last 8 products you visited (clears with history)
- **"You may also like"** — 4 related products by category on every product page
- **"More from this brand"** — other live products from the same seller on every product page
- **Brand pages** — dedicated public page per seller with their full catalog, stats, bio, cover image, and social links
- **Featured section** — curated "The Edit" row on the landing page

### Body Twin & Fit Scoring
- **Body twin setup** — enter height, chest, waist, hip once in either imperial or metric
- **Fit score (0–100)** — calculated per garment per size, showing how well it matches your body
- **Recommended size** — highlighted on every product with reasoning (e.g. "Running small · size up to M for the ideal fit")
- **Ease breakdown** — chest, waist, hip ease values shown so you know exactly how a garment will feel
- **Save confirmation** — checkmark flash when your twin is saved so you know it worked
- **Dashboard card** — view and edit your measurements from the logged-in home screen

### Cart & Checkout
- **Cart drawer** — slides in from the right, stays open while you browse
- **Quantity controls** — adjust or remove items directly in the cart
- **Swipe to remove** — swipe left on a cart item on mobile to delete it
- **Promo / discount codes** — enter a code, see the saving immediately before checkout
- **Per-seller delivery fees** — calculated and shown per brand group
- **Real-time stock check** — alerts you if an item goes out of stock between adding and checking out
- **Order reference** — after placing an order, a reference number (#XXXXXXXX) is shown immediately in the cart confirmation screen
- **"View order"** button — takes you straight to your order from the checkout success screen

### Orders & Tracking
- **Order history page** — all past orders grouped by order group ID
- **Status timeline** — Pending → Confirmed → Shipped → Delivered, colour-coded
- **Tracking link** — appears automatically when the seller marks an order as shipped
- **Cancel pending orders** — cancel before the seller confirms
- **Reorder** — add all items from a past order back to cart in one click
- **Printable receipt** — full receipt with itemised list, discounts, delivery fee, GST note, and order ID
- **Active / Archived tabs** — clean split between open and completed orders
- **Search orders** — find a past order by reference number, product name, or brand
- **Order email** — confirmation email sent on every status change (order placed, confirmed, shipped, delivered)

### Saving & Wishlist
- **Heart / save products** — save items you love from any product card or product page
- **Save count** — see how many other shoppers have saved each item
- **Saved page** — view all saved items with category filtering
- **Category tabs** — filter your saved items by garment type

### Reviews
- **Star ratings** — 1–5 stars per product per user
- **Written reviews** with reviewer name, avatar, and verified purchase badge
- **Review photos** — reviewers can attach images
- **Rating breakdown** — bar chart showing how many reviews at each star level
- **Filter by star rating** — view only 5-star or 1-star reviews
- **Sort reviews** — by newest, oldest, highest, or lowest rated
- **Business replies** — sellers can respond publicly to reviews

### Stock Notifications
- **"Alert me when back in stock"** — subscribe to a specific product + size
- **Cancel alert** — turn off your subscription from the product page
- **Email notification** — automated email when stock is replenished

### Browsing History
- **History page** — every product you've viewed, grouped by date
- **Remove individual items** or clear the full history
- **Quick view from history** — open the product modal without leaving history

### Account & Profile
- **Email/password signup and login**
- **Google sign-in** (OAuth)
- **Password reset** via email link
- **Display name** — set and edit from account settings
- **Profile photo** — upload and update your avatar
- **Phone number** — with international dial code selector (40+ countries)
- **Saved shipping address** — saved once, auto-filled at every checkout
- **Subscription management** — upgrade, downgrade, or cancel your plan
- **Account deletion** — full data purge from settings

---

## Business Portal (Seller Features)

### Brand Setup
- **Brand profile** — name, bio (280 chars), cover image, logo
- **Social links** — Instagram, TikTok, X/Twitter, Facebook, personal website
- **Brand stats** — product count, average rating, total reviews shown on public profile
- **Share brand page** — copy-to-clipboard link to your public storefront

### Product Management
- **Add / edit / delete products**
- **Draft enforcement** — products only go live once they have at least one colour variant AND a filled size guide
- **Colour variants** — add multiple colours per product, each with its own images and stock
- **Multi-image per colour** — upload several photos per colour variant
- **Size guide editor** — enter chest, waist, hip measurements for each size (XS–XL)
- **Load SG standard sizing** — one-click template fills in standard Singapore measurements as a starting point
- **Brand default size guide** — set a fallback guide that applies to all your products automatically
- **Sale pricing** — set a sale price with an optional end date
- **Product tags** — add searchable tags to improve discoverability
- **Featured flag** — request featured placement for a product
- **Bulk publish / unpublish** — select multiple products and toggle them at once

### Inventory
- **Size × colour stock grid** — manage stock levels in a visual table
- **Low stock alerts** — badge shown when any size drops to 3 units or fewer
- **Out of stock indicators** — flagged visually per size on the product card
- **Email alert to seller** when any SKU hits low stock

### Orders
- **Orders view** — all orders for your products in one place
- **Update order status** — mark orders as Confirmed, Shipped (with tracking URL), or Delivered
- **Order stats** — projected revenue, confirmed revenue, units sold, order count
- **Tracking URL** — enter a tracking link per shipment; buyers see it automatically
- **Download order report** — export order data

### Analytics
- **Revenue goal** — set a monthly target and see a progress bar
- **KPI overview** — projected revenue, units sold, total orders, live vs. draft product counts
- **Per-product breakdown** — views, saves, orders, and revenue per SKU
- **Time filter** — 7 days, 30 days, or all time
- **Top-N selector** — view top 5, 10, 20, or 50 products
- **CSV export** — download the analytics table

### Discount Codes
- **Create codes** — percentage off or fixed amount off
- **Usage limits** — cap how many times a code can be used
- **Expiry dates** — codes expire automatically after a set date
- **Business-scoped codes** — codes that only work on your products specifically
- **Revenue analytics per code** — see how much revenue each code has driven

### First-run Onboarding
- **Setup checklist** — shown on first login to the portal with 3 steps: brand profile → size guide → first product
- **Auto-detects completion** — steps check themselves off as you complete them
- **Dismissable** — dismiss forever once you're set up

---

## Admin / Master Portal

| Feature | What it does |
|---------|-------------|
| **User management** | View all users, edit plans, create accounts manually |
| **Magic link login** | Log in as any user for support purposes |
| **Platform settings** | Maintenance mode, announcement banner, signup toggles, "new" badge threshold |
| **Broadcast emails** | Send emails to all users or a specific segment (members, business, free) with subject, body, and optional image |
| **Discount codes** | Create and manage global codes that work across all brands |
| **Reports inbox** | View and resolve user-submitted feedback and flags |
| **Analytics dashboard** | Platform-wide: total products, views, saves, plan distribution, category breakdown, top products |
| **Orders overview** | All orders across the platform with filtering by business |

---

## Content Pages

| Page | What's on it |
|------|-------------|
| **Blog** | Articles with cover images, author, date, full post pages, search |
| **Help Center** | FAQs by category (Getting Started, Orders, Account, Business), email support link |
| **Sizing Guide** | How to measure yourself, standard XS–XL chart in cm, "between sizes" advice |
| **About** | Company mission, the problem SureFit solves, team info, press link |
| **Press** | Company fact sheet, key metrics (−38% return rate, 92% fit accuracy), media contact |
| **Careers** | Company values, open roles (empty state), speculative application email |
| **Privacy & Data** | Data collection, usage, and storage policy |
| **Terms of Service** | Full legal terms, Singapore governing law |
| **Licensing** | Platform licence, permitted uses, open source attribution |

---

## Technical overview (for developers)

> This section is for people who want to run or contribute to the codebase.

| Layer | Technology | What it does |
|-------|-----------|--------------|
| Frontend | React 18 + Vite | Everything the user sees and interacts with |
| Styling | Plain CSS | Custom design system — warm Korean-minimalist aesthetic, Pretendard + Geist Mono fonts |
| Auth | Supabase Auth | Email/password and Google OAuth sign-in |
| Database | Supabase (PostgreSQL) | All app data — users, products, orders, reviews |
| File storage | Supabase Storage | Product photos and user avatars |
| Payments | Stripe | Subscription billing for member plans |
| Emails | Resend | Order confirmations, shipping updates, stock alerts, broadcasts |
| Deployment | Vercel | Hosting and serverless API functions |
| PWA | Web App Manifest + service worker | Installable on iPhone and Android |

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

Create a file called `.env.local` in the root folder:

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
├── api/                    # Serverless backend functions (checkout, orders, emails, etc.)
├── public/                 # Static files (icons, manifest for PWA)
├── scripts/                # Utility scripts (e.g. seed products)
├── src/
│   ├── components/         # Reusable UI pieces
│   │   ├── admin/          # Admin portal views (Users, Analytics, Settings, Blog, Broadcast, Reports)
│   │   └── business/       # Seller portal components (StockGrid, etc.)
│   ├── lib/                # Shared logic (Supabase client, hooks, meta tags, scroll lock)
│   ├── pages/              # Full page views (Catalog, Product, Orders, Saved, History, etc.)
│   ├── sections/           # Landing page sections (Nav, Hero, Pricing, FAQ, Footer, Dashboard)
│   └── styles.css          # All styling in one file (~9,000 lines)
└── index.html
```

### Database tables

| Table | What it stores |
|-------|---------------|
| `profiles` | User info — name, avatar, phone, address, brand size guide, social links |
| `body_twins` | Shopper measurements (height, chest, waist, hip) |
| `subscriptions` | Each user's plan (free / member / business / admin / master) |
| `products` | The catalog — colour variants (jsonb), sizes, photos, price, size guide, stock |
| `orders` | Purchase records — status, tracking URL, discount applied, delivery fee |
| `saved_items` | Products each shopper has hearted/saved |
| `reviews` | Star ratings and written reviews per product |
| `discount_codes` | Promo codes — percentage or fixed amount, usage limits, expiry, scope |
| `reports` | User feedback and support requests |
| `settings` | Platform-wide config (maintenance mode, announcement banner) |
| `stock_notifications` | "Notify me when back in stock" subscriptions (product + size) |

---

## Roadmap

- [ ] Fashn.ai virtual try-on integration (overlay garment on a real photo)
- [ ] Try-on Studio inside the logged-in dashboard
- [ ] Member plan — expanded try-on limits
- [ ] More regions beyond Singapore

---

## Questions?

Built and maintained by [@GOHSUNJIN](https://github.com/GOHSUNJIN). For issues or suggestions, open a GitHub issue or reach out directly.
