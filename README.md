# SureFit

**Buy clothes online. Know they'll fit before they arrive.**

SureFit is a Singapore-based fashion marketplace that solves the biggest problem with buying clothes online — you never know if they'll actually fit until the package arrives. Shoppers create a "body twin" from their measurements, and every product on the platform gives them a fit score out of 100 alongside the size they should order.

**Live site:** https://surefit-nine.vercel.app

---

## Table of Contents

1. [The Idea](#the-idea)
2. [Tech Stack](#tech-stack)
3. [Getting Started (Local Dev)](#getting-started-local-dev)
4. [Account Types & Access](#account-types--access)
5. [Feature Reference](#feature-reference)
   - [Shopping & Catalog](#shopping--catalog)
   - [Fit Scoring System](#fit-scoring-system)
   - [Body Twin](#body-twin)
   - [Cart & Checkout](#cart--checkout)
   - [Orders & Tracking](#orders--tracking)
   - [Return Requests](#return-requests)
   - [Reviews](#reviews)
   - [Saves & History](#saves--history)
   - [Stock Notifications](#stock-notifications)
   - [Business Portal](#business-portal)
   - [Admin Portal](#admin-portal)
   - [Notifications](#notifications)
   - [Email System](#email-system)
   - [Content Pages](#content-pages)
   - [PWA](#pwa)
6. [API Endpoints](#api-endpoints)
7. [Database Setup](#database-setup)
8. [Testing Checklist](#testing-checklist)
9. [Build Phases](#build-phases)

---

## The Idea

You measure yourself once — height, chest, waist, hips — and SureFit saves that as your **body twin**. From that point on, every product gives you a fit score out of 100 and tells you which size to order, with a plain-English reason why.

No more size chart guessing. No more returns because a Medium at one brand is an XL at another.

---

## Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| Frontend | React 18 + Vite | UI and routing |
| Styling | Plain CSS | Custom design system — warm minimalist, Pretendard + Geist Mono |
| Router | React Router v7 | Client-side navigation |
| Auth | Supabase Auth (JWT) | Email/password sign-in, session management |
| Database | Supabase (PostgreSQL) | All app data |
| File Storage | Supabase Storage | Product images, avatars, return photos |
| Payments | Stripe | Member subscription billing |
| Emails | Resend | Transactional and broadcast emails |
| Hosting | Vercel | Frontend + serverless API functions |
| PWA | Web App Manifest + Service Worker | Installable on iOS and Android |

**Key library versions:** React 18.3.1 · React Router DOM 7.15.0 · Supabase JS 2.105.4 · Stripe JS 22.1.1

---

## Getting Started (Local Dev)

### Prerequisites
- Node.js 18+
- A Supabase project
- A Stripe account (for subscription billing)
- A Resend account (for emails)

### Setup

```bash
git clone <repo>
cd SureFit
npm install
```

Create `.env.local`:

```env
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_MEMBER_PRICE_ID=price_...
RESEND_API_KEY=re_...
FROM_EMAIL=orders@yourdomain.com
VITE_APP_URL=http://localhost:5173
```

```bash
npm run dev   # http://localhost:5173
```

### Database

Run these SQL files in your Supabase SQL Editor (in order):
1. `supabase_migrations.sql` (all tables and RLS policies; not in this repo, keep your own copy)
2. `sql/supabase_stock_functions.sql` (RPCs, schema additions and storage policies)
3. `sql/supabase_migration_2026_12_security.sql` (locks the stock and discount functions to the API, adds `cart_reservations`, fixes the activity log policies). Required by the current API code.
4. `sql/supabase_security_guards_2_add.sql` (stops browser writes that should go through the API: order status and prices, plans, featuring, other people's notifications; adds once-per-shopper codes). Run `_1_check.sql` first and keep its output; `_3_rollback.sql` undoes it.
5. `sql/supabase_hotfix_profiles.sql` (adds the `low_stock_threshold` column that step 4's profile guard needs).
6. `sql/supabase_security_round2_1_add.sql` (private profiles with a public `profiles_public` view, product photo and review photo ownership, no fake seller replies, returns only through the API). `_2_rollback.sql` undoes it.
7. `sql/supabase_security_smoke_test.sql` (optional check: acts as a real seller, shopper and admin, then undoes every change; every line should end in PASS).

**Supabase Storage buckets required:**
- `product-images` — product photos, avatars, garment images
- `return-images` — return request photos (authenticated users can upload)

---

## Account Types & Access

| Feature | Guest | Free | Member | Business | Admin | Master |
|---------|-------|------|--------|----------|-------|--------|
| Browse catalog | ✓ | ✓ | ✓ | — | ✓ | ✓ |
| View product pages | ✓ | ✓ | ✓ | — | ✓ | ✓ |
| Add to cart / check out | ✓* | ✓ | ✓ | — | ✓ | ✓ |
| Body twin (1 profile) | — | ✓ | ✓ | — | — | — |
| Body twin (unlimited) | — | — | ✓ | — | — | — |
| Fit scores | — | ✓ | ✓ | — | — | — |
| Save items (up to 10) | — | ✓ | ✓ | — | — | — |
| Save items (unlimited) | — | — | ✓ | — | — | — |
| Browsing history | — | ✓ | ✓ | — | — | — |
| Leave reviews | — | ✓ | ✓ | — | — | — |
| Request returns | — | ✓ | ✓ | — | — | — |
| Stock notifications | — | ✓ | ✓ | — | — | — |
| Seller portal | — | — | — | ✓ | ✓ | ✓ |
| Upload products | — | — | — | ✓ | ✓ | ✓ |
| View own analytics | — | — | — | ✓ | ✓ | ✓ |
| Create discount codes | — | — | — | ✓ | ✓ | ✓ |
| Manage return requests | — | — | — | ✓ | ✓ | ✓ |
| Manage all users | — | — | — | — | ✓ | ✓ |
| Platform settings | — | — | — | — | ✓ | ✓ |
| Broadcast emails | — | — | — | — | ✓ | ✓ |
| Activity logs | — | — | — | — | ✓ | ✓ |
| Manage admins | — | — | — | — | — | ✓ |

*Guest cart is stored in localStorage and cleared on tab close.

**Plan progression:** `Guest → Free (signup) → Member (Stripe) → Business (admin assigns) → Admin (admin assigns) → Master (special)`

---

## Feature Reference

### Shopping & Catalog

**Catalog page (`/catalog`)**
- Browse all published products with live search (name, brand) — debounced at 150 ms to avoid recomputing on every keystroke
- Filter by category (Outerwear, Knitwear, Dresses, Shirting, Denim, Suiting)
- Filter by size — multi-select; only shows products with stock in that size
- Filter by price range (<50 / 50–100 / 100–200 / 200+, in SGD)
- Filter by colour — single hex colour picker, matches by HSL proximity so similar shades are included (e.g. picking burgundy surfaces all dark reds)
- Filter by brand — dropdown of all brands currently in the catalog
- In-stock toggle — hides products with zero stock across all sizes and variants
- "Fits Me" filter — members only; hides products that score below threshold for their active body twin
- Sort: Featured / Price low–high / Price high–low / Newest / Best Fit (members only)
- Active filters are persisted in the URL (`?q=`, `?category=`, `?sort=`, `?price=`, `?fit=1`, `?sale=1`) — shareable and survives refresh
- **Clear all** button appears in the count row when any filter is active — resets everything in one click
- Recently viewed strip at the top — dismissible, reappears after 10 min or next login
- Fit score overlays on every card — "78 · M" pill showing score and recommended size
- Quick view modal — opens product detail without navigating away
- Fit score legend strip in the toolbar: 85+ Great · 68–84 Good · Under 68 Poor
- **Scroll restoration** — navigating back from a product page returns to the exact scroll position
- **Back-to-top button** — appears after 400 px of scroll
- **Ctrl/Cmd+K** from anywhere in the app navigates to catalog and focuses the search input

**Product page (`/product/:id`)**
- High-res image gallery, all colour variants switchable; ESC closes the zoom overlay
- Price, sale price with end date, category, tags
- "New" badge if listed within the platform's configured threshold
- Size selector with per-size fit score badges (colour-coded: green ≥ 85, amber 68–84, red < 68)
- **Size memory** — last selected size is remembered per product in localStorage and restored on revisit
- Size guide table (chest / waist / hip per size) — collapsible
- Size comparison toggle — view two sizes side-by-side
- Fit score breakdown panel — per-measurement ease (chest, waist, hip) with plain-English description
- Low stock nudge — "Only 2 left in size M" shown to non-business users
- Stock-out per size — OOS sizes shown greyed out with "Alert me" option
- Add to cart, Save (heart), and Try On buttons always on the same row; add-to-cart is guarded against double-submit
- **Sticky mobile cart bar** — fixed bar at the bottom on small screens shows product name, selected size, and Add to Cart button; hidden on desktop
- **Past order callout** — "You ordered size M here before" shown to logged-in buyers who have a delivered order for this product, displayed directly above the size selector
- Aggregate fit feedback — shown when 3+ buyers have rated the fit (thumbs up/down counts and top notes); hidden from business accounts
- "You May Also Like" and "More from This Brand" sections
- Report product — only shown to buyers with a confirmed, non-cancelled order for that product
- Edit button shown to product owner and admin/master
- **Back-to-top button** — appears after 400 px of scroll

**Brand page (`/brand/:id`)**
- Brand name, bio, cover image, logo, social links
- Full product grid with search, category filter (reclicking the active category clears it; × Clear button appears when any category is active), sort
- Size guide panel (collapsible) with Apparel / Bottoms / Shoes sections in a two-column card layout; cm / in toggle
- Share link (copies URL to clipboard)

**Image upload — crop & reposition**
- Uploading a profile avatar or brand cover image opens a crop modal before the file is sent to storage
- Drag to reposition, pinch/slider to zoom — the crop window shows a live preview
- Avatar uploads are cropped to a 1:1 circle (512×512 output); brand cover banners crop to 3:1 (1200×400 output)
- Crop is performed client-side via canvas — no intermediate upload of the raw file

---

### Fit Scoring System

The fit engine lives in `src/lib/fitScore.js`.

**How it works:**
1. A brand enters the actual garment measurements (chest/waist/hip in cm per size) via their size guide.
2. The engine compares those to the shopper's body twin measurements and calculates **ease** — how much room they'd have in each area.
3. Ease is scored against garment-type tables. A fitted dress and an oversized hoodie have completely different ease targets.
4. Three modifiers are applied:
   - **Fabric type** — stretch/knit (0.72–0.88×) is more forgiving than woven (1.0×)
   - **Fit preference** — Relaxed (+8 cm shift), Regular (0), Fitted (−8 cm shift)
   - **Measurement weight** — chest is weighted more heavily than inseam for most categories
5. The result is a 0–100 score per size. The recommended size is the highest scorer above the threshold.

**Score thresholds:**
- 85+ — Great fit (green)
- 68–84 — Decent fit (amber)
- Below 68 — May not fit (red)

**Supported garment categories:** Outerwear, Knitwear, Dresses, Shirting, Denim, Suiting, Trousers/Pants. Shoes are listed but not scored (no measurement comparison needed).

**Guest fit preview** — the product page shows a mocked fit demo without a body twin, to show how the feature works.

---

### Body Twin

- Create a profile with: height, chest, waist, hip (required), inseam, shoulder, shoe size (optional)
- Input in cm or inches — unit preference saved per user
- Validation: realistic range checks per measurement and proportional checks (e.g. chest should be larger than waist)
- Shoe size in EU sizing (optional, 0 = skip)
- Fit preference: Relaxed / Regular / Fitted
- Free users: 1 body twin. Members: unlimited.
- Multiple twins: switch the active one at any time — all fit scores update instantly
- Active twin shown with a badge everywhere
- "?" guide on every field explaining how to measure that body part
- Edit any twin without closing the modal
- Nudge shown on dashboard when measurements are incomplete

---

### Cart & Checkout

- Cart drawer slides in from the right — stays open while browsing
- Per-item fit score and size warnings in cart (members)
- Poor-fit warnings (score < 68) link directly to the product page to swap to the recommended size
- Adjust quantities, remove items
- Discount code field — validated server-side with rate limiting (20 req/min per IP); accepts percentage or fixed-amount codes
- Per-brand delivery fees shown before checkout
- Checkout flow calls `/api/checkout-order`:
  - Reserves stock atomically (race-condition safe)
  - Validates discount code usage limits and expiry
  - Groups items by seller, calculates per-seller delivery
  - Creates order records and sends confirmation email
  - Triggers low-stock notification to seller if any size drops to or below their configured threshold (default 3, adjustable per business in Settings)
- **Shipping address gate** — buyers must have a saved delivery address before they can place an order; if missing, a prompt opens the ShippingModal with address auto-filled from their profile on return visits
- Guest cart stored in localStorage; authenticated cart in Supabase

---

### Orders & Tracking

**Orders page (`/orders`)**
- Active orders (Pending, Confirmed, Shipped, Delivered) and Archived (Returned, Cancelled)
- Status timeline: Pending → Confirmed → Shipped → Delivered
- Tracking link shown when the seller adds one (Shipped status)
- Cancel a pending order before the seller confirms it
- **Change size** on any item in a pending order — inline text input appears per item, change is saved immediately
- Printable receipt — full itemised breakdown with prices, delivery, GST note
- Reorder any past purchase in one click
- Search by reference number, product name, or brand
- Rate fit after delivery — thumbs up/down + optional short note per item
- **Click-to-copy order reference** — clicking the `#REF` chip copies the reference to clipboard with a brief "✓ Copied" confirmation flash
- **Pagination** — 10 orders per page; page resets when switching tabs, status filter, or search

**Status emails** are sent automatically on each status change: Confirmed, Shipped, Delivered, Cancelled.

---

### Return Requests

The return flow is a formal request process, not an immediate status change.

**Buyer flow:**
1. On any Delivered order, click **Request return**
2. A modal opens with:
   - **Reason type** (required): Wrong size / Defective or damaged / Changed my mind / Not as described / Other
   - **Description** (required, min 10 characters, max 500)
   - **Photos** (optional, up to 3 images uploaded to Supabase Storage under `return-images/`)
3. Submit → the order stays in "Delivered" status; a chip shows **"Return pending review"**
4. After the business responds: chip updates to **"Return approved"** or **"Return declined"** with the seller's message shown

**Business flow:**
1. Go to Dashboard → Orders → **Returns** tab
2. See all return requests with: order reference, buyer email, product name/image, reason type, full description, attached photos
3. Optionally write a response message to the buyer
4. Click **Approve** or **Decline**
5. On approve: all orders in the group are marked "Returned"; buyer gets an email
6. On decline: order stays "Delivered"; buyer gets an email with the seller's reason

A badge on the Returns tab shows the count of pending requests.

**Email notifications:**
- Approval: "Your return request has been approved — please ship items back within 7 days"
- Decline: "Your return request has been declined" + seller's reason

---

### Reviews

- Leave a star rating (1–5), title, and written review on any purchased product
- Attach photos to your review
- Verified purchase badge on reviews from confirmed buyers
- Filter reviews by star rating
- Sort reviews by newest / oldest / highest / lowest rated
- Seller can reply publicly to any review

---

### Saves & History

**Saved items (`/saved`)**
- Heart any product from catalog, product page, or quick view
- Free users: up to 10 saved items (paywall prompt at limit)
- Members: unlimited saves
- Filter by category, sort by price or fit score
- "Fits Me" filter (members)
- Fit score displayed per saved item
- **Pagination** — 24 items per page; page resets when filters or sort change

**History (`/history`)**
- Auto-populated from browsing — every product page visit is recorded
- Grouped by date
- Quick-view any item, remove individual entries, or clear all
- "Fits Me" filter (members)
- **Pagination** — 24 items per page, sliced before date-grouping; page resets when fit filter changes

---

### Stock Notifications

- On any OOS size, click **Alert me when back in stock**
- Automatically cancelled by clicking the same button again
- Email sent automatically when stock is updated to > 0 (triggered during `/api/checkout-order` or direct stock update)
- Notification managed in `stock_notifications` table

---

### Business Portal

Access: `business`, `admin`, `master` plans. No body twin or shopper features.

**Overview tab**
- Revenue goal with progress bar — edit the target inline (pencil icon), no settings navigation required
- KPI cards: projected revenue, confirmed revenue, units sold, total orders, live products
- **Revenue sparkline** — 7-day revenue bar chart showing daily totals for the last week (visible when orders exist)
- Quick actions: jump to Orders, Add product, Manage inventory
- First-run onboarding checklist (Brand Profile → Size Guide → First Product) — auto-dismisses when all three are done

**Products tab**
- List of all your products with live/draft status, view count, save count, revenue
- **OOS and low-stock badges** — "OOS" (red) and "Low stock" (amber) chips shown directly on each product card based on the business's configured threshold
- Search, filter by status (Live / Draft / Featured), filter by category, sort by views / saves / revenue / name / date
- Bulk select → publish or unpublish multiple products at once (with undo toast)
- Duplicate any product (creates a draft copy)
- CSV export of the current filtered view
- Add / edit product form with 4-step progress bar (Details → Colours & Images → Size Guide → Publishing):
  - **Details:** Name, brand, category, price (optional for drafts), sale price + end date, tags, featured flag, fabric type
  - **Colours & Images:** Add colour variants each with a hex picker; upload multiple photos per variant; manage stock per size per colour
  - **Size Guide:** Measurement table (chest/waist/hip per size); "Load SG Standard Sizing" pre-fill button; required rows driven by sizes selected in your variants
  - **Publishing:** Published toggle (disabled until all requirements met); "Why isn't my product live?" blockers list with direct links to the relevant tab
- Draft enforcement: products only go live if they have ≥ 1 colour variant, a filled size guide, and a price set
- Save confirmation screen: Live (green) / Ready but unpublished (amber) / Draft with reasons list

**Orders tab → Orders sub-tab**
- All incoming orders for your products
- Change status: Confirmed → Shipped (add tracking URL) → Delivered
- CSV export
- **Bulk confirm** — "Confirm all pending (N)" button confirms every pending order at once

**Orders tab → Returns sub-tab**
- All return requests from buyers for your products, newest first
- See: order reference, buyer email, product name + image, reason type, full description, photos
- Type an optional response message, then **Approve** or **Decline**
- **Quick-response templates** — three one-click buttons (Approve & ship back / Offer exchange / Decline) pre-fill the response textarea
- **Search** — filter return requests by order reference, reason, or product name
- Pending count badge on the Returns tab

**Analytics tab**
- Time filter: 7 days / 30 days / all time
- Category filter
- Status filter (all / live / draft)
- Top-N selector: 5 / 10 / 20 / 50 products
- Table: views, saves, orders, projected revenue per product
- Sort by any column
- CSV export

**Settings tab**
- Brand profile: display name, bio (280 chars), cover image, avatar
- Delivery fee (flat-rate per order, in SGD)
- **Low-stock alert threshold** — set how many units remaining triggers an in-app notification (default 3; set to 0 to disable)
- Size guide editor: brand-wide default, with per-category tables (Apparel + Shoes)
- Social links: Instagram, TikTok, X/Twitter, Facebook, website
- Discount codes: create percentage or fixed-amount codes, set max uses and expiry date, see usage count and revenue driven; CSV export; delete codes

---

### Admin Portal

Access: `admin`, `master` plans only.

**Users view**
- All users with plan badges, signup date, email
- **Click-to-copy email** — clicking a user's email address copies it to clipboard with a brief "✓ copied" confirmation
- **Plan select dropdown** — colour-coded styled dropdown (matching each plan's badge colour) to change any user's plan; disabled on your own account
- Change any user's plan (free ↔ member ↔ business ↔ admin; master can also manage admins)
- Create a new user account manually (email + password + plan)
- Generate a one-time login link to impersonate a user for support

**Platform Settings** (tabbed: Platform / Catalog / Discounts)
- **Platform tab:** `maintenance_mode`, `announcement_enabled` + `announcement_text` (displayed as a scrolling marquee banner), `free_signups_open` / `business_signups_open` (when closed, landing page CTAs grey out with "Registrations closed")
- **Catalog tab:** `new_badge_days`, `category_images` (hero image per category), `tryon_limit_free` / `tryon_limit_member` (Phase 3 try-on rate limits)
- **Discounts tab:** create and manage global and business-specific discount codes (percentage or fixed, usage limits, expiry)

**Broadcast**
- Send an email campaign to a segment: All users / Free / Members / Business
- Subject, body text, optional image
- Respects `email_marketing` opt-out flag on user profiles

**Reports**
- All user-submitted bug reports, feature requests, and feedback
- Mark as Resolved or Reopen
- Reply to reporter (sends an email)

**Blog**
- Create and publish articles with title, slug, excerpt, body, cover image, author, date
- Drafts invisible to public; published posts visible at `/blog`

**Product Flags**
- Moderate user-flagged products (only visible to users who have purchased the product; one report per user per product)
- Each flag shows the reporter's name, avatar, and timestamp
- Page updates in real-time via Supabase realtime subscription; manual Refresh button also available
- Open / Dismissed tabs; Dismiss or Reopen any flag

**Activity Logs**
- Full audit trail of all admin and business actions
- Filterable by actor, action type, date range
- Paginated, loads more on scroll
- Action labels cover: plan changes, order status changes, return approvals/rejections, broadcast sends, product CRUD, discount code CRUD, account deletions, and more

**Analytics (admin)**
- Platform-wide: total products, total views, saves, plan distribution
- Category breakdown
- Top products across all sellers

---

### Notifications

Polled every 60 seconds when the app is active. Bell icon in the nav shows unread count.

| Notification type | Shown to |
|------------------|---------|
| `low_stock` | Business — when any size of their product drops to or below their configured threshold (default 3 units) |
| `order_message` | Business — new order activity |
| `admin_ping` | Business — direct message from an admin |
| `featured` | Business — product has been featured |
| `report_reply` | Free/Member — admin replied to their report |
| Open reports count | Admin/Master — number of unresolved reports |

---

### Email System

All emails sent via Resend from the configured `FROM_EMAIL`.

| Trigger | Recipients |
|---------|-----------|
| Order placed | Buyer (confirmation with itemised receipt) |
| Order confirmed | Buyer |
| Order shipped | Buyer (with tracking URL if provided) |
| Order delivered | Buyer |
| Order delivered (fit nudge) | Buyer — "Rate your fit →" CTA block included in the delivered email |
| Order cancelled | Buyer |
| Return approved | Buyer (with seller's optional message) |
| Return declined | Buyer (with seller's reason) |
| Stock alert | Buyer (back-in-stock for a saved size) |
| Low stock | Seller (when any size drops to ≤ 3 after a checkout) |
| Broadcast | Platform-wide or segmented (admin-triggered) |

---

### Content Pages

| Route | Page |
|-------|------|
| `/about` | Company mission, the problem SureFit solves |
| `/careers` | Company values, open roles, speculative applications |
| `/press` | Fact sheet, key metrics, media contact |
| `/blog` | Published articles with cover images and full post pages |
| `/help` | FAQs by category: Getting Started, Orders, Account, Business |
| `/sizing-guide` | How to measure yourself, standard XS–XL chart |
| `/privacy` | Data collection and usage policy |
| `/terms` | Full terms of service, Singapore governing law |
| `/refund-policy` | Return window (14 days), eligible items, refund timeline, cancellations, member subscription terms |
| `/license` | Licensing information |
| `/plans` | Pricing tiers — Free, Member, Business |
| `/demo` | Interactive fit engine demo (hardcoded example, no body twin required) |

All content pages are publicly accessible.

---

### PWA

SureFit is a Progressive Web App installable from the browser:

- **iPhone:** Safari → Share → Add to Home Screen
- **Android:** Chrome → Menu → Install App / Add to Home Screen

Once installed: full-screen, no browser bar, fast load from cache.

---

## Codebase Architecture

```
src/
├── App.jsx              # Router, auth state, cart, global modals
├── pages/               # Full-page route components
├── sections/            # Major page sections (Nav, Dashboard, Hero…)
├── components/          # Reusable UI components
│   └── admin/           # Admin-only views (UsersView, ProductFlagsView…)
│   └── business/        # Business-only views (StockGrid…)
└── lib/                 # Pure utilities and hooks
    ├── fitScore.js      # Fit scoring engine (ease tables, modifiers, scoring logic)
    ├── parseGuide.js    # Size guide parsing and extraction
    ├── guideSchema.js   # Size guide field schemas per category
    ├── units.js         # Unit conversion (CM_TO_IN, IN_TO_CM), guide formatting
    ├── storage.js       # localStorage helpers with safe get/set/remove + key constants
    ├── planUtils.js     # Plan role helpers (isAdmin, isMaster…)
    ├── inventory.js     # Stock helpers
    ├── products.js      # Product constants (TONE_MAP, etc.)
    ├── supabase.js      # Supabase client + logActivity helper
    └── use*.js          # Custom hooks (useProducts, useScrollLock, useFocusTrap…)
```

**Shared constants and utilities** live in `src/lib/units.js` and `src/lib/storage.js` to avoid duplication across page components:
- `CM_TO_IN`, `IN_TO_CM`, `CM_GUIDE_FIELDS` — measurement conversion constants
- `fmtGuide`, `fmtGuideIn` — size guide value display formatting
- `convertGuide(guide, toIn)` — convert a full size guide from cm to inches
- `fmtHeight(cm)`, `fmtIn(cm)` — human-readable measurement display
- `STORAGE_KEYS` — centralised localStorage key generators (`unit`, `cart`, `recentlyViewed`, etc.)
- `storageGet / storageSet / storageRemove` — try/catch wrapped localStorage access

---

## API Endpoints

All API functions live in `/api/`. Vercel Hobby limit is **12 serverless functions** — the current count is 12.

| File | Methods | Purpose |
|------|---------|---------|
| `orders.js` | GET, POST, PATCH | List orders (GET); create return request (POST); update order status or resolve return (PATCH) |
| `checkout.js` | POST | Stripe subscription checkout + cancellation |
| `checkout-order.js` | POST | Create order from cart, reserve stock, send confirmation email. Also `action: reserve / release / release_all` for cart stock holds |
| `business-apply.js` | POST | Business account application |
| `discount-codes.js` | GET, POST | Validate, list, create, and delete discount codes |
| `admin-users.js` | GET, PUT, PATCH, POST | List users, create user, change plan, generate login link |
| `admin-settings.js` | GET, PATCH, POST | Read and update platform-wide settings (GET/PATCH); send broadcast email to user segments (POST) |
| `activity-logs.js` | GET, POST | Read audit log (admin), write log entry |
| `notify.js` | POST | Internal notification creation |
| `blog.js` | GET, POST, PATCH | Public blog post read; admin create/edit |
| `delete-account.js` | POST | Delete a user's account and all associated data |
| `webhook.js` | POST | Stripe webhook: subscription completed / cancelled |

`_deleteUser.js` and `_stock.js` are private helpers (prefixed `_`, not routes).

### Auth model per endpoint

- **Any authenticated user:** POST to `orders.js` (create return request), PATCH cancel to `orders.js`
- **Business / Admin / Master only (portal users):** GET `orders.js`, PATCH status `orders.js`, all `discount-codes.js`, all `activity-logs.js`
- **Admin / Master only:** all `admin-users.js`, `admin-settings.js`, GET `activity-logs.js`
- **Public (rate-limited):** GET `discount-codes.js?action=validate`, GET `blog.js`

---

## Database Setup

### Core tables

| Table | Purpose |
|-------|---------|
| `profiles` | User profile data, social links, delivery fee, brand size guide, avatar |
| `subscriptions` | Plan per user (free / member / business / admin / master) |
| `body_twins` | Measurement profiles per user |
| `products` | Product listings with variants, size guide, images, pricing |
| `orders` | Individual order line items, grouped by `group_id` |
| `return_requests` | Return requests from buyers to sellers |
| `reviews` | Product reviews — rating, text, photos |
| `saved_items` | User wishlist |
| `browsing_history` | Recently viewed products per user |
| `discount_codes` | Promo codes with type, value, scope, usage limits |
| `stock_notifications` | Back-in-stock alerts subscribed by users |
| `activity_logs` | Admin/business action audit trail |
| `reports` | User-submitted bug reports, flags, feedback |
| `notifications` | In-app notification records |
| `platform_settings` | Key-value store for admin-controlled platform config |
| `blog_posts` | Blog articles |
| `product_flags` | Moderation flags on products |

### Key Supabase RPCs (stock_functions.sql)
- `reserve_stock(...)` — atomically reduces stock for all items in a cart, fails if any item is OOS
- `release_stock(...)` — rolls back a reservation (on checkout failure)

---

## Testing Checklist

Use this to manually verify the platform after any significant change. Accounts needed: one free, one member, one business, one admin.

### Authentication
- [ ] Sign up with a new email — profile and subscription row created
- [ ] Sign in and sign out — session clears correctly, cart is preserved on sign-in
- [ ] Password reset email sent and link works
- [ ] Multiple tabs with different accounts don't share sessions (tab isolation)
- [ ] Guest cart (localStorage) merges into the user's Supabase cart on sign-in

### Body Twin
- [ ] Create a body twin with valid measurements (cm and inches)
- [ ] Validation blocks clearly out-of-range values (e.g. height 500 cm)
- [ ] Shoe size field accepts 0 (skip) and valid EU sizes (20–52)
- [ ] Inseam and shoulder validation rejects troll values outside realistic ranges
- [ ] Free user: creating a second twin shows a paywall
- [ ] Member: can create unlimited twins and switch between them
- [ ] Switching the active twin on the product page reflects everywhere
- [ ] Fit preference (Relaxed / Regular / Fitted) changes scores visibly
- [ ] Deleting a twin removes it from the list; if it was active, scores disappear

### Catalog & Filters
- [ ] Category filter: each category shows only matching products
- [ ] Size filter: multi-select, results include only products with stock in all selected sizes
- [ ] Price filter: ranges filter correctly including boundaries
- [ ] Colour filter: hex picker opens, selecting a colour filters by HSL proximity
- [ ] Brand filter: dropdown shows available brands, filters correctly
- [ ] In-stock toggle: hides products where all sizes are at 0 stock
- [ ] "Fits Me" filter (member): hides products below fit threshold
- [ ] Sort by Best Fit is hidden when no body twin is active
- [ ] Search matches product name and brand name
- [ ] Recently viewed strip shows and can be dismissed
- [ ] Fit score pill ("78 · M") appears on cards for members with a twin

### Product Page
- [ ] All images show, colour variant switch works
- [ ] Size buttons show per-size fit score badges (green/amber/red)
- [ ] Recommended size is pre-selected and highlighted
- [ ] Size guide table expands/collapses
- [ ] Size comparison toggle shows two sizes side by side
- [ ] Low stock nudge ("Only 2 left") appears correctly for non-business users
- [ ] OOS sizes are greyed and show "Alert me"
- [ ] Add to Cart works, cart count updates in nav
- [ ] Save/unsave works; count shown on Saved page
- [ ] Aggregate fit feedback block appears when ≥ 3 buyers have rated (visible to admin/master, hidden from business)
- [ ] Report product button visible only to users with a non-cancelled order for this product
- [ ] Edit button visible only to product owner and admin/master
- [ ] "You ordered size X here before" callout appears above the size selector for a logged-in user who has a delivered order for this product
- [ ] Callout does not appear for users with no previous delivery, or for admin/business accounts

### Cart & Checkout
- [ ] Add multiple products from the same seller and different sellers
- [ ] Quantities update and remove works
- [ ] Valid discount code applies and reduces total
- [ ] Expired / over-limit / wrong-scope code shows an error
- [ ] Checkout succeeds: orders created, stock decremented, confirmation email sent
- [ ] If stock runs out between add-to-cart and checkout, checkout fails gracefully
- [ ] Poor-fit warning (score < 68) shows the recommended size and links to the product page — clicking the link closes the cart drawer and navigates to the product
- [ ] Seller receives a low-stock notification when their product's size drops to or below their configured threshold

### Orders & Tracking
- [ ] Orders page shows Active and Archived tabs correctly
- [ ] Status timeline shows correct step highlighted
- [ ] Tracking link visible once seller marks as Shipped
- [ ] Cancel button visible and works on Pending orders only
- [ ] "Change size" button appears on each item in a pending order that has a size set
- [ ] Typing a new size and clicking Confirm updates the displayed size; the input clears and the button disappears
- [ ] "Change size" is not available on Confirmed, Shipped, or Delivered orders
- [ ] Reorder button adds all items back to cart
- [ ] Receipt modal opens, print button opens print dialog
- [ ] Search by ref, product name, brand works
- [ ] Fit feedback (rate fit) appears on Delivered orders; submitting saves and shows confirmation
- [ ] Clicking the `#REF` chip copies the reference to clipboard; chip briefly shows "✓ Copied"
- [ ] Pagination controls appear when there are more than 10 orders; page resets on tab switch or filter change

### Return Requests (Buyer)
- [ ] "Request return" button visible on Delivered orders only
- [ ] Modal opens with reason dropdown, description textarea, photo upload
- [ ] Submit without a reason shows an error
- [ ] Submit with description < 10 chars shows an error
- [ ] Photo upload: can add up to 3, remove individual photos, file picker works
- [ ] On successful submit: modal closes, chip shows "Return pending review"
- [ ] No second request button on orders that already have a return request

### Return Requests (Business)
- [ ] Orders → Returns tab visible in business portal
- [ ] Pending return count badge appears on the tab
- [ ] Each card shows: order ref, buyer email, product name, reason type chip, description, photos
- [ ] Clicking a photo opens it in a new tab
- [ ] Response textarea accepts text (optional)
- [ ] Quick-response template buttons (Approve & ship back / Offer exchange / Decline) pre-fill the response textarea
- [ ] Search input filters the returns list by order ref, reason type, or product name; clearing the search restores all results
- [ ] Approve: card status updates to "approved"; order status becomes "Returned"; buyer receives email
- [ ] Decline: card status updates to "rejected"; buyer receives email with reason
- [ ] Already-resolved cards show the response text

### Reviews
- [ ] Review form only visible to buyers with a non-cancelled order for the product
- [ ] Star rating is required; submit without it blocked
- [ ] Review appears after submission with verified badge
- [ ] Filter by star rating shows only matching reviews
- [ ] Sort by newest / oldest / rating works
- [ ] Seller reply visible on reviews

### Saved Items
- [ ] Saving at the 10-item cap shows a paywall to upgrade for free users
- [ ] Filter by category and sort work
- [ ] "Fits Me" filter works for members
- [ ] Removing an item reflects immediately
- [ ] Pagination controls appear when saved count exceeds 24; page resets on filter/sort change

### Stock Notifications
- [ ] "Alert me" button on an OOS size saves a notification
- [ ] Button toggles to "Cancel alert" and back
- [ ] (Requires manual test) Updating stock to > 0 via the business portal triggers a back-in-stock email to subscribed users

### Business Portal
- [ ] Products list shows OOS (red) or Low stock (amber) badge on cards that meet the threshold criteria
- [ ] Onboarding checklist shows and dismisses when all three steps are done
- [ ] Revenue goal can be edited inline from the dashboard overview (pencil icon)
- [ ] Revenue sparkline appears on the overview tab when at least one order exists; hovering a day label shows the revenue for that day
- [ ] Add product: all four tabs work, progress bar fills as each section is completed
- [ ] Published toggle is disabled when price, colours, or size guide are missing
- [ ] "Load SG Standard Sizing" pre-fills the size guide with sensible defaults
- [ ] Product saves as Live / Draft correctly based on completeness
- [ ] Save confirmation screen shows correct state (Live / Ready but unpublished / Draft + reasons)
- [ ] Edit product: form loads with existing data, re-saving works
- [ ] Duplicate product: creates a draft copy, original unchanged
- [ ] Bulk publish/unpublish: select multiple, publish all, undo toast works within 6 seconds
- [ ] Stock grid: editing a cell saves immediately
- [ ] Order status change (Confirmed → Shipped → Delivered): buyer receives correct email
- [ ] "Confirm all pending (N)" button appears when pending orders exist; clicking it marks all pending orders as Confirmed and the button disappears
- [ ] Tracking URL appears on buyer's orders page after setting it on the Shipped status
- [ ] Discount codes: create percent and fixed codes, validate they apply at checkout, delete codes
- [ ] Analytics time filter changes the table data
- [ ] CSV export (orders, products, discount codes) downloads a valid file
- [ ] Settings save: delivery fee, brand bio, social links, size guide all persist
- [ ] Low-stock threshold: change the value, save, refresh — the new value loads correctly; setting to 0 shows no notifications on subsequent checkouts that drop stock

### Admin Portal
- [ ] User list loads; plan change updates the user's access immediately
- [ ] Plan select dropdown shows in the plan's colour; saving a change updates the user's access immediately
- [ ] Clicking a user's email copies it to clipboard and shows "✓ copied" briefly
- [ ] Create user: new account can sign in with the provided credentials
- [ ] Generate login link: link is valid and signs in as that user
- [ ] Platform settings: maintenance mode blocks non-admin access, announcement banner appears for regular users
- [ ] Broadcast: send to "All" — all users with marketing opt-in receive the email
- [ ] Reports: new report from a buyer appears; marking resolved updates status
- [ ] Blog: create a draft post (not visible on /blog), publish it (visible), edit and unpublish
- [ ] Activity logs: recent actions appear, filtering by action type works
- [ ] Product flags: flagged products appear, dismiss and action work

### Notifications (Bell icon)
- [ ] Business user: badge count appears for a new pending order
- [ ] Admin: badge count appears for a new open report
- [ ] Clicking a notification marks it as read and reduces count

### Email deliverability
- [ ] Order confirmation email arrives with correct items and total
- [ ] Status update email (Confirmed, Shipped, Delivered) arrives
- [ ] Delivered order email includes a "Rate your fit →" CTA block linking to /orders
- [ ] Return approval/decline email arrives with the seller's message shown
- [ ] Back-in-stock email arrives for a subscribed size

### PWA
- [ ] Site is installable on iOS (Safari → Share → Add to Home Screen)
- [ ] Site is installable on Android (Chrome → Install App)
- [ ] Installed app opens full-screen with no browser bar

---

## Build Phases

### Phase 1 — ✅ Complete

Everything currently running in production.

**Fit Scoring Engine**
- [x] Scoring engine with garment-type ease tables (Outerwear, Knitwear, Dresses, Shirting, Denim, Suiting, Trousers)
- [x] Fit preference — Relaxed / Regular / Fitted shifts ease ranges ±8 cm
- [x] Fabric type multiplier — stretch/knit more forgiving than woven
- [x] Per-size score badges inside each size button (green ≥ 85, amber 68–84, red < 68)
- [x] Recommended size auto-selected with accent ring indicator
- [x] Per-measurement ease breakdown (chest, waist, hip) with plain-English verdict
- [x] Size comparison toggle (two sizes side by side)
- [x] Fit score overlays on all card surfaces (catalog, saved, history)
- [x] Fit score per item in cart
- [x] "Fits Me" filter on catalog, saved, and history pages
- [x] "Best Fit" sort option in catalog (hidden when no twin)
- [x] Fit score legend strip in catalog toolbar
- [x] Guest fit preview (no twin required — shows how scoring works)
- [x] Aggregate fit feedback on product pages (3+ buyer ratings required to show)
- [x] Buyer can rate fit (thumbs up/down + note) on delivered orders

**Body Twin**
- [x] Measurement input with cm/inch toggle — preference saved per user
- [x] Validation — range and proportional checks
- [x] Optional fields: inseam, shoulder, shoe size (EU)
- [x] Fit preference selector per twin
- [x] Multiple twins — unlimited for members, 1 for free
- [x] Active twin badge, switch without closing modal
- [x] Active twin persists across page refreshes
- [x] How-to-measure guide on every field
- [x] Dashboard completeness nudge when fields are missing

**Catalog & Discovery**
- [x] Category, size, price, colour, brand, and in-stock filters
- [x] Colour filter by HSL proximity (not exact match)
- [x] Recently viewed strip (dismissible)
- [x] Quick view modal
- [x] Saved items (up to 10 for free, unlimited for members)
- [x] Full browsing history with date grouping
- [x] Past order size callout on product page ("You ordered size M here before")
- [x] Fit score poor-fit cart warn links to product page to swap size
- [x] Post-purchase fit nudge CTA in delivered order email
- [x] URL-persisted filters — shareable catalog links that survive refresh
- [x] Clear-all filters button in the count row
- [x] Scroll restoration on back-navigation from product page
- [x] Back-to-top button (catalog and product page)
- [x] Ctrl/Cmd+K global shortcut — navigates to catalog and focuses search
- [x] Pagination on Saved (24/page), History (24/page), and Orders (10/page) pages

**Cart & Checkout**
- [x] Persistent cart (localStorage for guests, Supabase for users)
- [x] Discount code support (percentage + fixed, scoped, rate-limited validation)
- [x] Atomic stock reservation (race-condition safe)
- [x] Per-brand delivery fees
- [x] Order confirmation email
- [x] Low-stock seller alert at checkout (configurable threshold, default ≤ 3 units)

**Orders & Returns**
- [x] Order status timeline (Pending → Confirmed → Shipped → Delivered)
- [x] Tracking URL shown to buyer when order is Shipped
- [x] Cancel pending orders
- [x] Change size on pending orders (before seller confirms)
- [x] Reorder from history
- [x] Printable receipt
- [x] Return request flow — reason type + description + up to 3 photos
- [x] Business reviews return requests (Approve / Decline) with response message
- [x] Return decision emails to buyer
- [x] Click-to-copy order reference on orders page

**Reviews**
- [x] Star rating + text review on purchased products
- [x] Photo attachments on reviews
- [x] Verified purchase badge
- [x] Filter by star rating, sort by date/rating
- [x] Seller public replies

**Stock Notifications**
- [x] Alert me on OOS size, cancel alert
- [x] Back-in-stock email trigger

**Business Portal**
- [x] Brand profile (name, bio, cover, avatar, social links, delivery fee)
- [x] OOS / low-stock badges on product cards in the Products tab
- [x] Product CRUD with 4-step form, progress bar, draft enforcement
- [x] Multiple colour variants per product with hex colour picker
- [x] Per-colour photo gallery
- [x] Inventory management (stock per size per variant)
- [x] Size guide editor with SG Standard pre-fill
- [x] Brand default size guide (fallback for products without their own)
- [x] Bulk publish/unpublish with undo
- [x] Duplicate product
- [x] Analytics (views, saves, revenue, orders) with time filter and CSV export
- [x] Monthly revenue goal with inline editing
- [x] Revenue sparkline on overview (last 7 days)
- [x] Discount codes (percentage + fixed, usage limits, expiry, scoped)
- [x] Orders management (status changes, tracking URL, CSV export)
- [x] Return request review (approve/decline with message)
- [x] Return response templates (quick-fill buttons)
- [x] Returns search/filter
- [x] Configurable low-stock alert threshold per business
- [x] Bulk confirm pending orders
- [x] Onboarding checklist (Brand Profile → Size Guide → First Product)

**Admin Portal**
- [x] User management (create, change plan, generate login link)
- [x] Click-to-copy user email on the users list
- [x] Colour-coded plan select dropdown per user (matches plan badge colour)
- [x] Platform settings (maintenance, announcements, signups, new badge threshold, category images)
- [x] Broadcast emails (segmented by plan, respects opt-out)
- [x] Reports inbox with resolution and reply
- [x] Blog (create, publish, edit, unpublish)
- [x] Product flags / moderation queue
- [x] Activity logs (full audit trail, filterable)
- [x] Platform-wide analytics

**Notifications & Email**
- [x] In-app notification bell with unread count (polled every 60s)
- [x] Low stock alert to seller at checkout
- [x] All transactional emails (order lifecycle, return decisions, back-in-stock)

**Infrastructure**
- [x] Per-tab session isolation (prevents auth events in one tab affecting another)
- [x] Maintenance mode (admin toggle blocks all non-admin access)
- [x] PWA (installable, full-screen, service worker)
- [x] Stripe subscription (Member plan, webhook-driven activation and cancellation)

---

### Phase 2 — Not Started

Deepen fit intelligence and add smarter discovery on top of the Phase 1 foundation.

**Smarter Measurements**
- [ ] Photo-based body measurement extraction — upload a front-facing photo, enter height for scale, estimate measurements on-device (no upload to server)
- [ ] Two-photo body scan (front + side) for better depth accuracy
- [ ] Measurement history — timeline showing how measurements change over time
- [ ] Real-world fit feedback calibration — if a buyer rates a fit as "too tight" after delivery, recalibrate scores from that brand for their account

**Fit Intelligence**
- [ ] Fit forecast — how much room before a garment stops fitting (shown as a slider)
- [ ] Brand calibration — learn that Brand X runs small and auto-adjust scores for that brand
- [ ] Cross-brand size mapping — "You're a M at Brand X, likely a L at Brand Y"
- [ ] Return risk score — per-product indicator showing return likelihood based on aggregated feedback from similar body types

**Discovery & Personalisation**
- [ ] "Shoppers your size also loved these" strip on product pages
- [ ] Style quiz for new users (5 questions: fit preference, occasions, style) to seed the recommendation engine
- [ ] Personalised feed — products ranked by fit score + browsing behaviour, not just recency
- [ ] Occasion tagging — filter by Work / Casual / Formal / Going Out / Active
- [ ] Trending fits — what's getting the highest fit scores this week across all body types
- [ ] Price drop alerts — email when a saved item goes on sale
- [ ] Gift finder — enter someone's measurements, receive product suggestions that'll actually fit them

**Seller Intelligence**
- [ ] Return analytics — which products are returned most and the stated reason
- [ ] Size heat map — visualise which sizes sell fastest vs sit in stock
- [ ] Fit calibration tool — compare stated size guide to what buyers with known body twins actually ordered and kept
- [ ] Automated size guide suggestions — when a seller adds a new product, suggest measurements based on similar products
- [ ] New drop notifications — seller can push an alert to all shoppers who have saved their brand

**Platform & PWA**
- [ ] Web push notifications — opt-in order update and back-in-stock alerts without email
- [ ] Offline browsing — cache catalog and saved items so the app works without a connection
- [ ] In-store barcode scanner — scan a label in a physical shop to get your fit score before buying
- [ ] Public fit profile — shareable link showing your preferred sizes across brands (useful for receiving gifts)
- [ ] Outfit builder — combine a top and bottom to get a combined fit score for the full look

**Implementation notes for Phase 2:**
- Brand calibration will need a `brand_fit_adjustments` table per user
- Cross-brand size mapping needs order history analysed against body twin measurements — a background job rather than real-time
- Photo measurement extraction should use a client-side ML model (e.g. MediaPipe) to keep measurements off the server
- Web push needs a `push_subscriptions` table and the Web Push API (VAPID keys)
- Offline support needs a Workbox-based service worker strategy for the catalog endpoint

---

### Phase 3 — Not Started *(Requires Fashn.ai API Key)*

See the garment on your actual photo. Member-only. Requires an API integration with Fashn.ai for the virtual try-on composite.

- [ ] Visual try-on overlay — garment composited onto a user-uploaded photo
- [ ] Before / after split-view swipe
- [ ] AR live camera overlay — point your phone at yourself, see the garment in real-time
- [ ] Social sharing of try-on results
- [ ] "Shoppers Like You" — what people with similar body types actually kept
- [ ] Post-purchase fit feedback loop feeding into brand calibration (Phase 2 dependency)
- [ ] Return risk score per product (Phase 2 dependency)

**Implementation notes for Phase 3:**
- The `tryon_limit_free` and `tryon_limit_member` settings in platform config are already wired in anticipation of this
- The upgrade prompt ("Try On" button with a blurred teaser) is already built on product pages — it just needs the API call behind it
- Fashn.ai API key goes in `.env` as `FASHN_API_KEY`; a new serverless function (`api/tryon.js`) will handle the call to stay within the Vercel function limit by replacing or merging with a lower-traffic endpoint
- Try-on results should be cached by product + body twin ID to avoid re-calling the API on every view

---

## Questions?

Built and maintained by [@GOHSUNJIN](https://github.com/GOHSUNJIN). For issues or suggestions, open a GitHub issue or reach out directly.
