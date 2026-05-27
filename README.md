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

## Free vs Member

SureFit is free to use. The member plan unlocks the visual layer — actually seeing garments on your body, not just knowing your score.

### The core split

```
FREE ──────────────────────────────── The "know" experience
  ✓  Full catalog, cart, and checkout
  ✓  Fit score (0–100) on every product
  ✓  Size recommendation with plain-English reasoning
  ✓  Per-measurement ease breakdown (chest / waist / hip)
  ✓  1 body twin profile
  ✓  Save up to 10 items
  ✓  Full order tracking

MEMBER ─────────────────────────────── The "see" experience
  ✓  Everything in free, plus:
  ✓  Visual try-on overlay — see the garment on your photo
  ✓  AR live camera overlay — see it on you in real-time
  ✓  Before / after split view
  ✓  Outfit builder — try multiple pieces together
  ✓  Fit forecast — how much room before it stops fitting
  ✓  "Shoppers like you" — what similar body types bought
  ✓  Multiple body twin profiles
  ✓  Unlimited saved items
```

### Why free users still get the fit score

The fit score and size recommendation are not locked behind the member plan. They are the core utility of SureFit — what makes it worth coming back to over any regular store. Gating them would remove the reason to use the platform at all.

The upgrade exists for users who want to go further: from knowing their size to actually seeing themselves in the garment.

### How the upgrade moment works

Free users see the try-on button on every product. Tapping it shows a teaser:

```
  ┌──────────────────────────────────┐
  │  [blurred try-on preview]        │
  │                                  │
  │  See how this looks on you.      │
  │  Available on Member plan.       │
  │                                  │
  │  [ Upgrade to Member ]           │
  │  [ Maybe later ]                 │
  └──────────────────────────────────┘
```

The blurred preview creates desire before the paywall. The user can already imagine what it would show — that intent is a much stronger upgrade trigger than a plain "members only" message.

The second natural upgrade moment is hitting the 10-save cap. Users who browse frequently will reach it and choose to upgrade rather than decide which saved items to delete.

---

## Features

### Shopping & Discovery
- **Full catalog** with search, category filters, size filters, colour filters, price range filters, and sort options (featured, newest, price, fit score)
- **Search autocomplete** with brand avatars in the dropdown
- **Product pages** with multi-photo gallery, colour variant selector, detailed size chart, fit score, and brand info
- **Sale pricing** — sale price displayed with the original crossed out; "SALE" and "NEW" badges on cards
- **Quick view modal** — preview a product without leaving the catalog page; fit breakdown toggle does not resize the modal
- **Recently viewed** — a carousel strip at the top of the catalog showing the last 8 products you visited; dismissable per session (re-shows after 10 minutes or on next login)
- **"You may also like"** — 4 related products by category on every product page
- **"More from this brand"** — other live products from the same seller on every product page
- **Brand pages** — dedicated public page per seller with their full catalog, stats, bio, cover image, and social links
- **Featured section** — curated "The Edit" row on the landing page

### Body Twin & Fit Scoring
- **Body twin setup** — enter height, chest, waist, hip once in either imperial or metric
- **Fit score (0–100)** — calculated per garment per size, showing how well it matches your body
- **Recommended size** — highlighted on every product with reasoning (e.g. "Running small · size up to M for the ideal fit")
- **Ease breakdown** — chest, waist, hip ease values shown so you know exactly how a garment will feel
- **Fit preference** — relaxed / regular / fitted toggle shifts ease ranges so scores reflect how loose or close you want your clothes
- **Save spinner + confirmation** — loading wheel while saving, then checkmark flash so you always know it worked
- **Dashboard card** — view and edit your measurements from the logged-in home screen; cm/inch toggle remembered per user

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
- **Saved page** — view all saved items with category filtering, sort by fit score, and "Fits me" filter
- **Category tabs** — filter your saved items by garment type
- **"X fit you" count** — hero shows how many of your saved items score ≥ 60 against your twin
- **Sort by fit score** — surface the best-fitting saved items first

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

## Virtual Try-On System — Development Plan

This section documents the planned architecture for SureFit's core AI feature: knowing whether a garment fits your body before you buy it, and eventually seeing it on you.

There are two separate problems to solve:

- **Fit scoring** — does the garment physically fit your measurements?
- **Visual try-on** — what does it actually look like on your body?

Both are planned. Here is the full system design.

---

### System Overview

```
┌─────────────────────────────────────────────────────────────┐
│                          SHOPPER                            │
└───────────────────────────┬─────────────────────────────────┘
                            │
               ┌────────────┴─────────────┐
               │                          │
               ▼                          ▼
     ┌──────────────────┐      ┌───────────────────┐
     │   Manual Entry   │      │   Photo Upload    │
     │  (body twin form)│      │  + height input   │
     └────────┬─────────┘      └────────┬──────────┘
              │                         │
              │                MediaPipe Pose
              │               (runs in browser,
              │                nothing uploaded)
              │                         │
              │              Estimated measurements
              │              pre-fill the form →
              │                         │
              └──────────┬──────────────┘
                         │
                         ▼
               ┌──────────────────┐
               │    Validation    │
               │  bounds + ratios │   ← catches troll / bad inputs
               └────────┬─────────┘
                        │
                        ▼
               ┌──────────────────┐
               │    Body Twin     │
               │  saved to database│
               └────────┬─────────┘
                        │
                        ▼
               ┌──────────────────┐
               │  Fit Score Engine│
               │  ease tables by  │
               │  garment type    │
               └────────┬─────────┘
                        │
             ┌──────────┴──────────┐
             │                     │
             ▼                     ▼
     Fit Score (0–100)      Recommended size
     per-measurement         with plain-English
     breakdown               reasoning
             │
             ▼
    ┌─────────────────────┐
    │   Visual Try-On     │   ← member plan only
    │   Fashn.ai API      │
    │   garment overlaid  │
    │   on your photo     │
    └─────────────────────┘
```

---

### Layer 1 — Body Twin Validation

**The problem:** if a user enters incorrect measurements (accidentally or on purpose), every fit score downstream is wrong. Garbage in, garbage out.

**What this layer does:**

```
On save →

  Step 1: Absolute bounds check
  ┌─────────────┬────────────────┐
  │ Measurement │ Allowed range  │
  ├─────────────┼────────────────┤
  │ Height      │ 100 – 250 cm   │
  │ Chest       │  60 – 200 cm   │
  │ Waist       │  40 – 180 cm   │
  │ Hip         │  60 – 200 cm   │
  └─────────────┴────────────────┘

  Step 2: Proportional sanity checks
  - Waist must be smaller than chest
  - Hip within a reasonable range of chest
  - Waist-to-chest ratio between 0.55 and 1.0

  Step 3: Unit confusion detection
  - If chest > 120 in cm mode → likely entered inches by mistake
  - Show a warning: "That looks like it might be in inches —
    did you mean X cm?"
```

Warnings are **non-blocking** — they show a nudge but don't prevent saving. The goal is to catch mistakes, not to gate real users.

---

### Layer 2 — Fit Score Engine

**The problem:** the current fit score is a raw number difference between body measurement and garment measurement. This treats a fitted dress and an oversized hoodie the same way, when "good fit" means something completely different for each.

**The fix — ease tables by garment type:**

"Ease" is the difference between what the garment measures and what your body measures. The key insight is that different garment types have different *ideal* ease ranges.

```
Garment Type     Chest ease      Waist ease      Hip ease
─────────────────────────────────────────────────────────
Fitted dress     +2 to +6 cm     +2 to +4 cm     +4 to +8 cm
Casual top       +8 to +14 cm    flexible        +6 to +12 cm
Oversized        +16 to +28 cm   flexible        flexible
Trousers         flexible        +2 to +6 cm     +4 to +10 cm
Outerwear        +12 to +20 cm   flexible        flexible
```

**How scoring works:**

```
For each measurement (chest / waist / hip):

  Ease falls in ideal range   →  90–100 points
  Ease falls in acceptable    →  60–89  points  (slightly off)
  Ease outside range          →  0–59   points  (scaled by how far off)

Final fit score = weighted average
  (weights differ by garment type — e.g. waist matters
   more for trousers than for a jacket)
```

**What the shopper sees:**

```
  Fit score: 81 / 100

  ✓ Chest    Ideal — 10 cm of room, relaxed fit
  ⚠ Waist    Slightly snug — 1 cm under ideal ease
  ✗ Hip      Too tight — running 6 cm small, size up
```

---

### Layer 3 — Photo Measurement Extraction

**The problem:** most people don't own a tape measure, and even those who do often measure themselves wrong. A photo-based flow removes the friction and improves data quality.

**How it works — no server, no API key, everything runs in your browser:**

```
  User opens body twin setup

  ┌─────────────────────────────────────┐
  │  Option A          Option B         │
  │  Enter manually    Fill from photo  │
  │  (existing)        (new)            │
  └────────────────────┬────────────────┘
                       │
                       ▼
          Upload a front-facing photo
          + enter your height (for scale)
                       │
                       ▼
          MediaPipe Pose runs in browser
          (Google's free pose estimation,
           nothing ever leaves your device)
                       │
                       ▼
          Detects ~33 body landmarks
          (shoulders, waist, hips, ankles…)
                       │
                       ▼
          Calculates pixel distances
          relative to total body height
                       │
                       ▼
          Applies anthropometric formulas
          to estimate real-world measurements
                       │
                       ▼
          Pre-fills the body twin form
          → user reviews and corrects before saving
```

**Accuracy:** ±3–6 cm on most measurements. Not perfect — a 2D photo can't capture depth — but significantly better than guessing. The result is always shown as an editable estimate, never locked in.

**Privacy:** the photo is processed entirely on your device using WebAssembly. It is never uploaded, stored, or sent anywhere.

---

### Layer 4 — Visual Try-On

**The problem:** fit scores tell you whether something fits, but shoppers also want to *see* it on their body. This is the feature that makes SureFit feel like magic.

**How it works:**

```
  Shopper on a product page
          │
          ▼
  Taps "Try on" button   ← member plan only
          │
          ▼
  Uploads (or reuses) a photo of themselves
          │
          ▼
  SureFit sends to Fashn.ai:
  ┌─────────────────┐   ┌──────────────────────┐
  │  Your photo     │ + │  Product image       │
  └────────┬────────┘   └──────────┬───────────┘
           └──────────┬────────────┘
                      │
                      ▼
              Fashn.ai API
         (garment compositing AI)
                      │
                      ▼
         Returns composited image:
         garment overlaid on your body
                      │
                      ▼
         Shown in a modal alongside
         the fit score + size recommendation
```

**Cost:** approximately $0.02–0.05 per try-on generation via Fashn.ai.

**Storage:** generated images are cached per user + product combination for 30 days so repeat visits don't re-generate.

**Gating:** visual try-on is a member-only feature. Free users see the fit score and size recommendation; members get the full overlay.

---

### Build Phases

```
Phase 1 ──────────────────────────────────────── ✅ COMPLETE
  Fit scoring core
  └── [x] src/lib/fitScore.js — scoring engine with garment-type ease tables
  └── [x] Fit preference per twin (relaxed / regular / fitted) — inline toggle on dashboard and in twin modal
  └── [x] Fit preference shift ±8 cm — meaningfully changes scores and recommended sizes between preferences
  └── [x] Fabric type factor per product (woven / stretch / knit)
  └── [x] Score badge + collapsible chest/waist/hip breakdown on product page
  └── [x] Size comparison toggle (selected size vs recommended, side-by-side)
  └── [x] Body twin input validation (bounds + proportional checks)
  └── [x] Fit score overlays on all card surfaces (catalog, saved, history) — "78 · M" pill
  └── [x] Auto-select recommended size in quick-view modal on open
  └── [x] Collapsible fit breakdown inside quick-view modal — no modal resize on toggle
  └── [x] Fit score legend (85+ Great · 68+ Good · <68 Poor) in catalog toolbar

  Body twin management
  └── [x] Multi-body-twin support — unlimited for members, 1 for free
  └── [x] Active twin toggle + paywall for free users
  └── [x] Swap between twins without clicking Done — modal stays open
  └── [x] Active badge shown persistently (not just during confirmation flash)
  └── [x] Twins sorted by creation order (Twin 1, 2, 3) everywhere
  └── [x] Active twin persists across refresh and product page navigation
  └── [x] Product page defaults to the active twin; switching on product page syncs globally
  └── [x] Switching twin from product page correctly passes height_cm back to dashboard
  └── [x] Opening a twin's edit form from any page targets the correct twin
  └── [x] Twin name displayed on home dashboard card
  └── [x] cm / inch unit preference remembered across sessions per user
  └── [x] Twin completeness nudge on dashboard when any measurement is missing
  └── [x] Save spinner (700 ms) before "Twin saved" checkmark so users know it worked
  └── [x] Fit preference and all measurements stay in sync when switching between twins
  └── [x] Portal plans (business / admin / master) have no body twin or fit scores

  UX improvements
  └── [x] "?" how-to-measure guide on every form field in the body twin modal
  └── [x] "✦ Fits me" filter on catalog — persisted in URL, auto-sorts to Best fit on toggle
  └── [x] "Best fit" sort hidden in dropdown when no body twin is set up
  └── [x] Catalog nudge banner for users without a twin — dismissible, opens setup directly
  └── [x] Fit score badge per item in the cart drawer
  └── [x] Guest fit preview panel on product page (for users with no twin yet)
  └── [x] Quick measurement edit shortcut inside the product page fit breakdown
  └── [x] Compact card modal redesign (body twin + shipping address)
  └── [x] Cart & history isolated per account (no cross-account leak)
  └── [x] Saved page: "✦ Fits me" filter, "X fit you" count in hero, sort by fit score
  └── [x] History page: "✦ Fits me" filter
  └── [x] Dashboard: recently viewed product shelf replaces empty activity panel
  └── [x] Dashboard: Catalog strip shows live fit count ("N fit you") from body twin
  └── [x] Dashboard fit score card shows live count of fitting products in catalog
  └── [x] Recently viewed shelf on catalog — dismissable per session, re-shows after 10 min or new login
  └── [x] History × remove button always visible on touch devices (not hover-only)

Phase 2 ──────────────────────────────────────── No API key needed
  └── Photo measurement extraction (MediaPipe, runs in browser)
  └── Two-photo body scan (front + side view)
  └── Size comparison against past purchases
  └── Fit forecast (how much room before it stops fitting)
  └── Similar fit products strip

Phase 3 ──────────────────────────────────────── Requires Fashn.ai API key
  └── Visual try-on overlay
  └── Member gating + try-on result caching
  └── Before / after split view
  └── Social sharing of try-on results
```

| Phase | What ships | Status |
|-------|-----------|--------|
| **1** | Fit scoring engine (ease tables, fit preference ±8 cm shift, fabric multipliers), body twin management (multi-twin, active persistence, unit memory, save spinner), catalog fit filter + score legend, recently viewed shelf, cart fit badges, guest preview, quick-view non-resizing breakdown, all card fit overlays, Saved/History fit filters | ✅ Complete |
| **2** | Photo-based body twin setup, size comparison to past purchases, fit forecast | Not started |
| **3** | Visual garment overlay (needs Fashn.ai API key + member plan) | Not started |

#### Phase 1 — DB migrations required

Run these once in Supabase SQL Editor before testing Phase 1 features:

```sql
ALTER TABLE body_twins ADD COLUMN IF NOT EXISTS fit_preference text DEFAULT 'regular';
ALTER TABLE body_twins ADD COLUMN IF NOT EXISTS is_active boolean DEFAULT false;
ALTER TABLE products    ADD COLUMN IF NOT EXISTS fabric_type text DEFAULT 'woven';
```

---

### Open Questions

Before development starts, these need answers:

| Question | Why it matters |
|----------|---------------|
| Do existing product categories map to garment types? | Ease tables are indexed by garment type — if category values like "Dresses" / "Tops" / "Trousers" already exist, mapping is trivial |
| Is there a Fashn.ai API key? | Phase 3 is fully blocked without it |
| Should photo extraction replace manual entry or sit alongside it? | Recommendation: alongside — photo pre-fills the form, user confirms before saving |
| Is visual try-on member-only from day one? | Affects how Phase 3 is gated in the UI |

---

### Accuracy Improvements

Beyond the four core layers, these additions meaningfully improve how correct the fit scores are.

---

#### Fit Preference Profile

The single biggest accuracy gap in the current plan. Two people with identical measurements might want completely different fits — one wears everything oversized, the other wants everything tight.

A one-time "how do you like your clothes to fit?" preference shifts the entire ease table for that user:

```
  ← Relaxed ───────────────── Regular ───────────────── Fitted →
       │                          │                         │
  Ease ranges              Default ranges             Ease ranges
  shift looser                                        shift tighter
```

Set once during body twin setup. Can be updated any time from account settings. Simple to build, high accuracy gain.

---

#### Fabric Type Factor

A jersey dress and a denim jacket have the same measurements on the tag but fit completely differently because stretch fabric forgives where woven fabric doesn't.

Adding a `fabric_type` field to products adjusts the ease ranges automatically:

```
  Fabric type     Ease adjustment
  ──────────────────────────────────────
  Woven           Standard ease ranges apply
  (cotton, denim, linen)

  Stretch         Ease ranges shift tighter by ~30%
  (jersey, spandex, modal)   (the fabric compensates)

  Knit            Ease ranges shift slightly tighter
  (knitwear, ribbed)
```

Sellers select fabric type when listing a product — one extra dropdown. No change to the scoring formula, just to the ease table values used.

---

#### Two-Photo Body Scan

The current photo extraction plan uses one front-facing photo. The problem is depth — a 2D front photo can see how wide someone is but not how deep, which is what determines circumference.

Adding a side profile photo fixes this:

```
  Front photo           Side photo
      │                     │
  Body width            Body depth
  at chest/waist/hip   at chest/waist/hip
      │                     │
      └──────────┬──────────┘
                 │
         Width × depth → circumference
         (far more accurate than width alone)

  Accuracy:  single photo ±4–6 cm
             two photos   ±2–3 cm
```

---

#### Brand Calibration

Some brands consistently cut small. Some run large. The fit score engine doesn't know this — it trusts the size guide measurements the seller entered.

The fix is to collect post-purchase feedback and build a brand-level calibration layer:

```
  After delivery →  "How did it fit?"
                    [Too small] [Perfect] [Too large]
                         │
                         ▼
               Aggregated per brand

  If 70%+ of buyers report "too small" for a brand:
  → Flag brand as "runs small"
  → Adjust all size recommendations for that brand by +1 size
  → Show badge: "This brand tends to run small —
                 we've adjusted your recommendation"
```

This improves accuracy for every user automatically, not just the one who left feedback.

---

#### Post-Purchase Feedback Loop

After a purchase is marked delivered, a short prompt is sent:

```
  "How did [product] fit?"

  ○ Way too small
  ○ Slightly small
  ○ Perfect fit
  ○ Slightly large
  ○ Way too large

  Optional: which measurement was off?
  □ Chest   □ Waist   □ Hip   □ Length
```

This data does two things:
1. Feeds into brand calibration (above)
2. Personalises future scores for that individual user — if you consistently say things fit smaller than predicted, your ease targets adjust

Over time this becomes the most accurate signal in the system because it is real-world outcome data, not estimated.

---

### Wow Factor Features

These are the features that make shoppers tell other people about SureFit.

---

#### AR Live Camera Overlay

Instead of uploading a static photo, you point your phone camera at yourself and see the garment appear on your body in real-time — like a Snapchat filter, but for clothes.

```
  Phone camera (live feed)
          │
          ▼
  MediaPipe Pose detects
  your body landmarks
  in real-time
          │
          ▼
  Garment image warped
  and composited over
  your body on screen
          │
          ▼
  Move around, see how
  it drapes and moves
```

Uses the same MediaPipe library already in the plan, applied to a live camera stream instead of a still image. No extra API cost. Members only.

The highest wow-factor feature on this list.

---

#### "Shoppers Like You"

Below the fit score, show aggregate data from real buyers with a similar body twin:

```
  ┌─────────────────────────────────────────┐
  │  Shoppers with your measurements        │
  │                                         │
  │  ████████████░░░░  14 bought a Medium   │
  │  ████░░░░░░░░░░░░   5 bought a Large    │
  │                                         │
  │  12 out of 14 who bought M kept it ✓    │
  └─────────────────────────────────────────┘
```

Combines the algorithmic fit score with real purchase behaviour from similar body types. Builds trust in a way a number alone cannot. Requires enough user volume to be meaningful — best enabled once there's sufficient order data.

---

#### Before / After Split View

On the try-on result screen, a swipeable split between the original product photo and the user's try-on:

```
  ◄ drag ──────────────────────────────── drag ►

  │  Original product  │  On your body       │
  │  photo             │  (Fashn.ai overlay) │
```

Simple to build once the Fashn.ai overlay exists — just a CSS clip + drag interaction. Makes the comparison viscerally satisfying to interact with.

---

#### Size Comparison to Past Purchases

When viewing a new product, reference what the user already owns:

```
  You ordered a Medium from [Brand] last month.
  This brand's Medium is 3 cm smaller in the chest.
  → We recommend sizing up to Large.
```

No AI required — just a query linking order history to product measurements, both of which are already in the database. High value for repeat shoppers.

---

#### Fit Forecast

Below the fit score, show how much measurement change the garment can absorb before it stops fitting:

```
  This size will still fit comfortably if:
  · Your chest increases by up to 5 cm
  · Your waist increases by up to 3 cm
  · Your hip increases by up to 7 cm
```

Calculated directly from the ease values already in the scoring engine — no extra data needed. Useful for anyone shopping ahead (for an event, a holiday, seasonal changes).

---

#### Outfit Builder

Let members try on multiple pieces together — a top and bottom combination, or a full outfit:

```
  Try on:   [Top: Linen shirt, White]
          + [Bottom: Wide-leg trousers, Navy]
          = Combined overlay on your photo
```

Fashn.ai supports multi-garment compositing. Encourages exploring more of the catalog per session and increases average basket size.

---

#### Return Risk Score

Once post-purchase feedback exists, surface a return likelihood per product per body type:

```
  ┌────────────────────────────────────────┐
  │  Return rate for your measurements     │
  │  ██░░░░░░░░░░░░░░  12%                 │
  │  Low — shoppers like you usually       │
  │  keep this one.                        │
  └────────────────────────────────────────┘
```

No extra AI needed — a simple aggregation query over order + feedback data. High trust signal for hesitant buyers.

---

#### Similar Fit Products

After calculating a fit score on a product, query the catalog for other products where the same user scores 80+. Surface them as a discovery strip:

```
  These also fit you well →
  [Product A  91%] [Product B  88%] [Product C  85%]
```

Cross-sells within the catalog without any manual curation. Keeps users browsing longer.

---

#### Size Comparison Toggle

On the product page, let users flip between two sizes to compare ease breakdowns side by side:

```
  Compare sizes for your body:

  MEDIUM                    LARGE
  Chest   +10 cm  Ideal  |  Chest   +14 cm  Relaxed
  Waist    −1 cm  Snug   |  Waist    +3 cm  Ideal
  Hip      +6 cm  Ideal  |  Hip     +10 cm  Relaxed

  Fit score: 81            Fit score: 74
  ● Recommended            ○
```

Makes the size decision obvious rather than asking the shopper to interpret a single number.

---

#### Social Sharing

After a visual try-on is generated, a one-tap share button exports the composite image with a SureFit watermark:

```
  [Try-on image]
  "Thinking about this one — what do you think?"
  Tried on with SureFit · surefit-nine.vercel.app
```

Every share is organic reach with zero ad spend. Works on Instagram, WhatsApp, and any platform that accepts images.

---

### The Data Flywheel

All of the above feeds into one compounding advantage. The more users shop on SureFit, the better the calibration data becomes, which makes scores more accurate, which builds trust, which brings more users.

```
  User buys something
         │
         ▼
  Delivery confirmed
         │
         ▼
  "How did it fit?" prompt
         │
         ├──────────────────────────────┐
         │                              │
         ▼                              ▼
  User calibration               Brand calibration
  (personal preference           (this brand runs
   learned over time)             small / large)
         │                              │
         └──────────────┬───────────────┘
                        │
                        ▼
          Better scores for everyone
          with similar measurements
                        │
                        ▼
          More trust → more purchases
          → more feedback → better scores
```

This is what makes the system defensible. A competitor can copy the features but cannot copy the accumulated fit data.

---

### Full Feature Priority Table

| Feature | What it improves | Effort | Phase |
|---------|-----------------|--------|-------|
| Body twin validation | Data quality | Low | 1 |
| Fit score engine v2 (ease tables) | Score accuracy | Low | 1 |
| Fit preference profile | Score accuracy | Low | 1 |
| Fabric type factor | Score accuracy | Low | 1 |
| Size comparison toggle (M vs L) | Decision clarity | Low | 1 |
| Photo measurement extraction (1 photo) | Onboarding friction | Medium | 2 |
| Two-photo body scan | Measurement accuracy | Medium | 2 |
| Size comparison to past purchases | Personalisation | Low | 2 |
| Fit forecast | Shopper confidence | Low | 2 |
| Similar fit products | Discovery | Medium | 2 |
| Visual try-on overlay (Fashn.ai) | Wow factor | Medium | 3 |
| Before / after split view | Wow factor | Low | 3 |
| "Shoppers like you" social proof | Trust | Medium | 3 |
| Social sharing of try-on | Organic reach | Low | 3 |
| Post-purchase feedback loop | Long-term accuracy | Medium | 3 |
| Return risk score | Purchase confidence | Low | 3+ |
| Brand calibration | Score accuracy | Medium | 3+ |
| AR live camera overlay | Wow factor | High | 3+ |
| Outfit builder | Engagement | High | Later |

---

### Integration Guide

This section explains how the try-on system maps to the existing codebase — what already exists, what needs to be built, and in what order.

#### Current state of the codebase

Before starting, it helps to know what's already there and what isn't:

```
What exists today
─────────────────────────────────────────────────────────────
src/pages/ProductPage.jsx     computeFitSize() function
                              Shows "Likely fits M" text badge
                              No numeric score displayed

src/components/TryOn.jsx      Demo widget with hardcoded data
                              Hardcoded measurements (5'7" · 34C · 27W · 37H)
                              Hardcoded fit scores per garment
                              NOT connected to real body twin

src/components/BodyTwinModal  Saves height/chest/waist/hip
                              No validation beyond HTML min/max
                              No photo extraction

api/                          checkout, orders, email, discount
                              No tryon.js endpoint yet
```

---

#### Integration order

```
Step 1   src/lib/fitScore.js            New file — core scoring engine
Step 2   Supabase schema changes        New columns + table
Step 3   src/pages/ProductPage.jsx      Use real score + show breakdown
Step 4   src/components/BodyTwinModal   Add validation + photo extraction
Step 5   src/components/TryOn.jsx       Connect to real body twin
Step 6   api/tryon.js                   New Fashn.ai API wrapper
Step 7   src/components/TryOnModal.jsx  New visual try-on flow
Step 8   src/pages/ProductPage.jsx      Add Try On button + member gate
```

---

#### Step 1 — `src/lib/fitScore.js` (new file)

The scoring engine that everything else depends on. Replaces and expands the existing `computeFitSize()` function in ProductPage.

```
Inputs
  bodyTwin        { chest_cm, waist_cm, hip_cm }
  sizeGuide       { XS: { chest, waist, hip }, S: { ... }, ... }
  garmentType     'fitted_dress' | 'casual_top' | 'trousers' | 'outerwear' | 'knit'
  fitPreference   'relaxed' | 'regular' | 'fitted'

Outputs
  recommendedSize   'M'
  score             81              ← overall 0–100
  breakdown         {
    chest:  { ease: +10, label: 'Ideal',          score: 95 }
    waist:  { ease:  -1, label: 'Slightly snug',  score: 72 }
    hip:    { ease:  +6, label: 'Ideal',           score: 91 }
  }
  verdict           'Good fit — waist runs slightly snug'
```

---

#### Step 2 — Supabase schema changes

Three additions to run in the SQL Editor:

```sql
-- 1. Garment type on products
ALTER TABLE products ADD COLUMN garment_type text;

-- 2. Fit preference on body twins
ALTER TABLE body_twins ADD COLUMN fit_preference text DEFAULT 'regular';

-- 3. Cache table for visual try-on results
CREATE TABLE tryon_results (
  id          uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id     uuid REFERENCES auth.users ON DELETE CASCADE,
  product_id  uuid REFERENCES products   ON DELETE CASCADE,
  result_url  text,
  created_at  timestamptz DEFAULT now()
);
```

---

#### Step 3 — `src/pages/ProductPage.jsx`

Replace the `computeFitSize()` call with the new `fitScore()` import.

```
Currently shows:   "Likely fits M"   (plain text badge)

After this step:   Score ring (0–100 with colour)
                   Size badge with reasoning
                   Per-measurement ease rows
                   Size comparison toggle (M vs L)
```

---

#### Step 4 — `src/components/BodyTwinModal.jsx`

Two additions inside `handleSave()`:

```
Addition 1 — Validation (runs before the DB write)
  Absolute bounds:     height 100–250 cm, chest 60–200 cm, etc.
  Proportional check:  waist must be less than chest
  Unit confusion:      chest > 120 in cm mode → likely inches
  → Non-blocking warning shown inline, save still proceeds

Addition 2 — "Fill from photo" button (above the form)
  User uploads a front-facing photo + enters height
  MediaPipe Pose runs in the browser (nothing uploaded anywhere)
  Detects body landmarks, estimates measurements
  Pre-fills chest / waist / hip inputs
  User reviews and corrects before tapping Save
  MediaPipe loads lazily — only when user taps the button
```

---

#### Step 5 — `src/components/TryOn.jsx`

Currently uses hardcoded body measurements. Accept `bodyTwin` as a prop and replace the hardcoded score lookups with live `fitScore()` calls.

```
Before:   const score = FIT_SCORES[selected][size]   ← hardcoded object

After:    const { score, breakdown } = fitScore(
            bodyTwin,
            garment.sizeGuide,
            garment.type
          )
```

The demo on the `/demo` route already receives `bodyTwin` via App.jsx — it just needs to be wired through.

---

#### Step 6 — `api/tryon.js` (new file)

New Vercel serverless function. Receives photo and product image, calls Fashn.ai, caches the result.

```
POST /api/tryon
Body:    { userPhotoUrl, productImageUrl, productId, userId }

Flow:
  1. Check tryon_results for an existing cached result
  2. If cached and < 30 days old → return cached URL immediately
  3. Otherwise → call Fashn.ai API with both images
  4. Upload result to Supabase Storage
  5. Insert row into tryon_results
  6. Return { resultUrl }

New env var required:   FASHN_API_KEY
```

---

#### Step 7 — `src/components/TryOnModal.jsx` (new file)

The modal users see when they tap "Try on" on a product page.

```
State machine
─────────────────────────────────────────────────────
idle          "Try on" button visible on product page
uploading     User picks or takes a photo
generating    Spinner — "Generating your try-on…"
result        Composite image displayed
              Before / after split toggle
              "Share" button (exports with watermark)
              "Try another size" option

For free users (not member plan)
  → Blurred placeholder image
  → "See how this looks on you — upgrade to Member"
  → Upgrade button
```

---

#### Step 8 — Try On button on `src/pages/ProductPage.jsx`

Add a second CTA button next to "Add to cart":

```
  [  Add to cart  ]   [  Try on →  ]
                            ↑
                       Opens TryOnModal
                       Gated: plan === 'member'
                       Free users see blurred upgrade prompt
```

---

#### New environment variable

Add this to `.env.local`:

```env
FASHN_API_KEY=        # from your fashn.ai dashboard
```

---

#### Full change summary

| File | What changes |
|------|-------------|
| `src/lib/fitScore.js` | New file — scoring engine, ease tables, breakdown output |
| `src/pages/ProductPage.jsx` | Real score display, size toggle, Try On button |
| `src/components/BodyTwinModal.jsx` | Validation + photo extraction via MediaPipe |
| `src/components/TryOn.jsx` | Connect to real body twin instead of hardcoded data |
| `src/components/TryOnModal.jsx` | New file — full visual try-on flow with member gate |
| `api/tryon.js` | New file — Fashn.ai API wrapper with result caching |
| Supabase | `products.garment_type`, `body_twins.fit_preference`, `tryon_results` table |
| `.env.local` | Add `FASHN_API_KEY` |

---

### Product Image Pipeline

For virtual try-on to work well, the garment images sellers upload need to meet quality and content standards. This section covers how images are validated, scored for try-on suitability, and moderated.

There are two separate problems:

- **Technical suitability** — will this image produce a good try-on composite?
- **Content moderation** — is this image appropriate for the platform?

---

#### What makes a good try-on image

Not all product photos work equally well with AI compositing. Fashn.ai produces its best results with specific photo types:

```
  EXCELLENT for try-on              POOR for try-on
  ──────────────────────────────────────────────────────────
  Flat lay on clean surface         Heavily styled editorial
  Ghost mannequin                   Complex or busy background
  Model on white / plain bg         Close-up detail shot only
  Full garment visible in frame     Garment folded or packaged
  High resolution (800px+)          Low resolution or blurry
```

Ghost mannequin (garment on an "invisible" model body) is the gold standard — it gives the AI both shape and structure to work with.

---

#### Layer 1 — Technical checks (instant, at upload time)

These run the moment a seller submits a photo, before it touches storage. No external API needed.

```
  Check               Condition                    Action on fail
  ──────────────────────────────────────────────────────────────
  File type           JPEG / PNG / WebP only        Block + inline error
  Resolution          Minimum 600 × 600 px          Block + inline error
  File size           50 KB – 20 MB                 Block + inline error
  Not blank           Image has sufficient detail    Block + inline error
  Aspect ratio        Warn if landscape (w > h)      Warning only (not blocked)
```

Instant feedback — the seller sees what is wrong before the upload even completes.

---

#### Layer 2 — Try-on readiness scoring (async, post-upload)

After the image is stored, a background check classifies it for try-on quality using a Vision API (Google Vision, AWS Rekognition, or CLIP):

```
  Image saved to storage
          │
          ▼
  Vision API classification
          │
          ├── Is this a clothing item?         if no → flag for review
          ├── Is the full garment visible?      if no → warn seller
          ├── Background complexity score       high = poor try-on
          ├── Is a model present?               model shot detected
          └── Flat lay or ghost mannequin?      best for try-on
          │
          ▼
  Try-on readiness badge set on the product

  ★★★  Excellent   flat lay or ghost mannequin on clean background
  ★★☆  Good        model on plain background
  ★☆☆  Poor        complex background or partially visible garment
                   (try-on still works but results may vary)
```

This does not block the listing — it informs the seller and sets shopper expectations.

---

#### Layer 3 — Content moderation (async, post-upload)

Runs separately from the quality check. Catches inappropriate or misleading images:

```
  Image saved to storage
          │
          ▼
  SafeSearch / Rekognition content check
          │
          ├── Adult content detected     → auto-reject
          ├── Violence detected          → auto-reject
          ├── Offensive symbols          → auto-reject
          ├── Not a garment              → flag for manual review
          └── Borderline result          → flag for manual review
          │
          ▼
  Auto-rejected   image removed, seller notified by email with reason
  Flagged         sent to admin review queue
  Clean           no action, listing stays live
```

API cost is low — AWS Rekognition and Google Vision SafeSearch both charge approximately $0.001 per image.

---

#### The rejection flow

```
  Seller uploads image
          │
          ▼
  Instant technical check
          │
     ┌────┴─────┐
     │          │
   FAIL       PASS
     │          │
  Blocked    Image stored + async checks run
  inline           │
  with             ├── Try-on score assigned (1–3 stars)
  reason           │   visible in product editor
                   │
                   └── Content moderation result
                              │
                        ┌─────┼──────────┐
                        │     │          │
                      CLEAN FLAGGED  AUTO-REJECTED
                        │     │          │
                      Done  Admin     Seller email:
                            queue     "Image removed.
                            for       [Reason]. Please
                            review    upload a replacement."
```

Sellers are never silently rejected — every removal includes a reason and a clear next step.

---

#### Admin review queue

The existing admin reports inbox is extended to handle flagged images:

| Item | What admin sees | Available actions |
|------|----------------|-------------------|
| Flagged image | Thumbnail + product + seller + flag reason | Approve / Reject |
| Seller appeal | Appeal note + original image | Restore / Confirm rejection |
| Low try-on score | Images rated ★☆☆ awaiting review | Override score / Leave |

---

#### Seller guidance at upload time

The most efficient moderation is preventing bad uploads before they happen. A tips panel shown at the upload step:

```
  ┌──────────────────────────────────────────────────────┐
  │  For best try-on results                             │
  │                                                      │
  │  ✓  Flat lay or ghost mannequin                      │
  │  ✓  White or plain light background                  │
  │  ✓  Full garment visible in frame                    │
  │  ✓  At least 800 × 800 px                            │
  │                                                      │
  │  ✗  Heavily styled or editorial shots                │
  │  ✗  Close-up details only                            │
  │  ✗  Busy, dark, or patterned backgrounds             │
  └──────────────────────────────────────────────────────┘
```

---

#### What is already built vs what needs to be built

| Piece | Status |
|-------|--------|
| Image upload in product editor | Built |
| Supabase Storage for images | Built |
| Admin review inbox | Built — extend to handle flagged images |
| Seller rejection email (Resend) | Infrastructure exists — needs the trigger |
| File type + basic size validation | Partial — needs expansion |
| Resolution check | Not built |
| Try-on readiness scoring (Vision API) | Not built |
| Content moderation (SafeSearch / Rekognition) | Not built |
| Try-on quality badge in product editor | Not built |
| Seller tips panel at upload | Not built |

---

## Roadmap

**Platform core**
- [x] Body twin (manual measurement entry)
- [x] Fit score (0–100) on every product
- [x] Size recommendation with ease breakdown
- [x] Cart and history isolated per user account

**Phase 1 — complete ✅**

Fit scoring core
- [x] `src/lib/fitScore.js` — scoring engine with garment-type ease tables
- [x] Body twin input validation (bounds + proportional checks)
- [x] Fit preference per twin (relaxed / regular / fitted) — inline toggle on dashboard card
- [x] Fabric type factor per product (woven / stretch / knit)
- [x] Score badge + collapsible chest/waist/hip breakdown on product page
- [x] Size comparison toggle (selected size vs recommended, side-by-side)
- [x] Fit score overlays on all card surfaces — "78 · M" pill (catalog, saved, history)
- [x] Auto-select recommended size in quick-view modal on open
- [x] Collapsible fit breakdown (chest/waist/hip ease) inside quick-view modal
- [x] Fit score legend in catalog toolbar (85+ Great · 68+ Good · <68 Poor)

Body twin management
- [x] Multi-body-twin support — unlimited for members, 1 for free
- [x] Active twin toggle, per-twin edit/delete, upgrade paywall
- [x] Swap between twins without clicking Done — modal stays open
- [x] Active badge shown persistently across all views
- [x] Twins sorted by creation order everywhere
- [x] Active twin persists across refresh; switching on product page syncs globally
- [x] Product page defaults to the active twin; fixing wrong-twin bug on navigation
- [x] Opening a twin's edit form from any page targets the correct twin
- [x] Twin name displayed on home dashboard card
- [x] cm / inch unit preference remembered per user across sessions
- [x] Twin completeness nudge on dashboard when any measurement is missing
- [x] Portal plans (business / admin / master) — body twin and fit scores disabled

UX improvements
- [x] "?" how-to-measure guide on every body twin form field
- [x] "✦ Fits me" filter on catalog page (score ≥ 60) — URL-persisted, auto-sorts to Best fit
- [x] "Best fit" sort hidden from dropdown when no body twin is active
- [x] Catalog nudge banner for users without a twin (dismissible, opens setup directly)
- [x] Fit score badge per item in the cart drawer
- [x] Guest fit preview panel on product page (no twin required)
- [x] Quick measurement edit shortcut inside the product page fit breakdown
- [x] Compact card modal redesign (body twin + shipping address)
- [x] Address modal success state + timing gap before next prompt
- [x] Cart & history isolated per account (no cross-account leak)
- [x] Saved page — "✦ Fits me" filter, "X fit you" count in hero, sort by fit score, empty state
- [x] History page — "✦ Fits me" filter with empty state
- [x] Dashboard — recently viewed shelf, live fit count in strip nav, completeness nudge

**Phase 2 — not started**
- [ ] Photo-based body measurement extraction (MediaPipe, in-browser)
- [ ] Two-photo body scan (front + side for better accuracy)
- [ ] Size comparison to past purchases
- [ ] Fit forecast per garment
- [ ] Similar fit products discovery strip

**Phase 3 — not started (requires Fashn.ai API key)**
- [ ] `api/tryon.js` + `TryOnModal` — visual try-on overlay
- [ ] Before / after split view
- [ ] Social sharing of try-on results
- [ ] "Shoppers like you" social proof
- [ ] Post-purchase fit feedback loop
- [ ] Return risk score per product
- [ ] Brand calibration from aggregated feedback
- [ ] AR live camera overlay

**Later**
- [ ] Outfit builder (multi-garment compositing)
- [ ] Member plan — expanded try-on limits
- [ ] More regions beyond Singapore

**Image pipeline**
- [ ] Resolution + file type validation at upload (Layer 1)
- [ ] Try-on readiness scoring via Vision API — ★★★ badge in product editor (Layer 2)
- [ ] Content moderation via SafeSearch / Rekognition — auto-reject + flag (Layer 3)
- [ ] Seller rejection email with reason and fix guidance
- [ ] Admin review queue extended for flagged product images
- [ ] Seller tips panel shown at image upload step

---

## Questions?

Built and maintained by [@GOHSUNJIN](https://github.com/GOHSUNJIN). For issues or suggestions, open a GitHub issue or reach out directly.
