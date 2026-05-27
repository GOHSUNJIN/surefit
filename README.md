# SureFit

**Buy clothes online. Know they'll fit before they arrive.**

SureFit is a Singapore-based fashion platform that solves the biggest problem with buying clothes online — you never know if they'll actually fit until the package arrives. SureFit fixes that before you check out.

**Live site:** https://surefit-nine.vercel.app

---

## The idea

You measure yourself once — height, chest, waist, hips — and SureFit saves that as your "body twin". From that point on, every product on the platform gives you a fit score out of 100 and tells you exactly which size to order, with a plain-English reason for why.

No more guessing. No more returns because a size chart lied.

---

## Account types

SureFit has five account types. Each one unlocks a different part of the platform.

---

### Guest *(no account needed)*

Anyone can browse SureFit without signing up.

- Browse the full catalog and view every product page
- See product photos, prices, brand info, reviews, and size charts
- Use the interactive fit demo on the landing page (hardcoded example to show how scoring works)
- Add items to a temporary cart (cleared when you close the tab)
- Cannot check out, save items, or get a real fit score

---

### Free Shopper

The standard account. Free to create, no credit card needed.

**Shopping**
- Full catalog with search, filters (category, size, colour, price range), and sort options
- Quick view any product without leaving the catalog
- Recently viewed strip at the top of the catalog
- Brand pages with each seller's full range
- "You may also like" and "More from this brand" sections on every product page
- Cart drawer that slides in from the side — stays open while you browse
- Discount and promo code support
- Per-brand delivery fees shown before checkout
- Real-time stock check before your order goes through

**Fit and sizing**
- 1 body twin profile — enter your height, chest, waist, and hips once
- Fit score (0–100) on every product, calculated against your measurements
- Your recommended size, highlighted with a plain-English reason
- Per-measurement ease breakdown (chest, waist, hip) so you know exactly how it'll feel
- Fit preference toggle — relaxed, regular, or fitted
- "Fits me" filter in the catalog to show only products that score well for your body
- Fit score overlay on every product card, in your saved list, and in your browsing history
- Fit score per item in your cart before you check out

**Saves and history**
- Save up to 10 items — heart any product from the catalog or product page
- Saved page with category filter, sort by fit score, and a "Fits me" filter
- Full browsing history grouped by date with quick view and remove options
- "Fits me" filter on the history page too

**Orders and tracking**
- Order tracking with status timeline: Pending → Confirmed → Shipped → Delivered
- Tracking link shown automatically once the seller marks your order as shipped
- Cancel an order before the seller confirms it
- Reorder any past purchase in one click
- Printable receipt with full itemised breakdown
- Search past orders by reference number, product name, or brand

**Account**
- Sign in with email/password or Google
- Set a display name and upload a profile photo
- Save a phone number with international dial code
- Save a default shipping address — auto-fills at every checkout
- Manage or cancel your plan from settings
- Delete your account and all data at any time

---

### Member

Everything a free shopper gets, plus the visual try-on layer *(Phase 3 — coming soon)*.

- **Multiple body twin profiles** — switch between them anytime (great for tracking changes or managing profiles for different people)
- **Unlimited saved items** — no 10-item cap
- **Visual try-on** — see the garment overlaid on your actual photo
- **AR live camera overlay** — point your phone at yourself and see it in real-time
- **Before / after split view** — swipe between the product photo and your try-on
- **Outfit builder** — try a top and bottom together on your photo
- **Fit forecast** — how much room you have before the garment stops fitting
- **"Shoppers like you"** — what people with similar measurements actually bought and kept

The upgrade moment happens naturally: free users see a "Try on" button on every product that shows a blurred teaser and an upgrade prompt. The second moment is hitting the 10-save cap — members get unlimited saves instead of deleting something to make room.

---

### Business (Seller)

Brands apply for a business account. Once approved, they get a full seller portal separate from the shopper experience. Business accounts have no body twin or fit scores — the portal is entirely seller-facing.

**Brand setup**
- Brand name, bio (280 characters), cover image, and logo
- Social links — Instagram, TikTok, X/Twitter, Facebook, personal website
- A public brand page that shoppers can browse directly
- Share your brand page with a copy-to-clipboard link
- First-run onboarding checklist — 3 steps (brand profile → size guide → first product) that check themselves off as you complete them

**Products**
- Add, edit, and delete products
- Multiple colour variants per product — each with its own photos and stock levels
- Multiple photos per colour
- Draft enforcement — products only go live once they have at least one colour variant and a filled size guide
- Sale pricing with an optional end date
- Product tags for better discoverability in search
- "Featured" flag to request placement in the platform's curated section
- Bulk publish / unpublish — select multiple products and toggle them at once

**Size guides**
- Size guide editor — enter chest, waist, and hip measurements per size (XS through XL)
- One-click "Load SG standard sizing" to pre-fill with Singapore standard measurements as a starting point
- Brand default size guide — set a fallback that automatically applies to any product without its own guide
- Shoppers get fit scores on your products as soon as your size guide is set up

**Inventory**
- Stock grid — manage units per size and colour in a visual table
- Low stock alerts — badge shown when any size drops to 3 units or fewer
- Out of stock shown visually per size on the product card
- Email alert to you when any size hits low stock

**Orders**
- All orders for your products in one view
- Update order status — Confirmed, Shipped (with tracking URL), or Delivered
- Tracking URL field — buyers see it automatically when you enter it
- Order stats — projected revenue, confirmed revenue, units sold, order count
- Download order report as a file

**Analytics**
- Monthly revenue goal with a progress bar
- KPI overview — projected revenue, units sold, total orders, live vs draft product count
- Per-product breakdown — views, saves, orders, and revenue per item
- Time filter — 7 days, 30 days, or all time
- Top-N selector — view top 5, 10, 20, or 50 products
- CSV export of the full analytics table

**Discount codes**
- Create percentage-off or fixed-amount-off codes
- Set usage limits — cap how many times a code can be used
- Set expiry dates — codes stop working automatically
- Codes are scoped to your products only
- See how much revenue each code has driven

---

### Admin

Full platform control. Admin accounts have no shopper or seller features — it's purely a management portal.

- **User management** — view all users, edit their plan, create accounts manually
- **Magic link login** — log in as any user on the platform for support purposes
- **Platform settings** — toggle maintenance mode, set an announcement banner, control signup availability, set the "New" badge threshold for products
- **Broadcast emails** — send an email to all users or a specific segment (all members, all business accounts, all free users) with a subject, body, and optional image
- **Discount codes** — create and manage global codes that work across all brands on the platform
- **Reports inbox** — view and resolve user-submitted feedback, flags, and support requests
- **Analytics dashboard** — platform-wide stats: total products, total views, saves, plan distribution, category breakdown, top products
- **Orders overview** — all orders across the entire platform with filtering by business account

---

### Master

Everything admin has, plus the ability to manage admin accounts themselves. The master role is the highest level of access on the platform — used by the platform owner to create and oversee the admin team.

---

---

## Content pages

| Page | What's on it |
|------|-------------|
| **Blog** | Articles with cover images, author, date, full post pages, search |
| **Help Center** | FAQs by category — Getting Started, Orders, Account, Business |
| **Sizing Guide** | How to measure yourself, standard XS–XL chart, between-sizes advice |
| **About** | The problem SureFit solves, mission, team |
| **Press** | Company fact sheet, key metrics, media contact |
| **Careers** | Company values, open roles, speculative applications |
| **Privacy & Data** | What data is collected and how it is used |
| **Terms of Service** | Full legal terms, Singapore governing law |

---

## Build phases

### Phase 1 — ✅ Complete

The full fit scoring system is live.

**Fit scoring**
- [x] Scoring engine with garment-type ease tables (fitted dress, casual top, trousers, outerwear, knit each scored differently)
- [x] Fit preference per twin — relaxed / regular / fitted shifts ease ranges ±8 cm so scores reflect how loose or close you like your clothes
- [x] Fabric type factor — stretch and knit are more forgiving than woven, scores adjust automatically
- [x] Score badge + collapsible chest/waist/hip breakdown on product page
- [x] Size comparison toggle — see two sizes side by side on the product page
- [x] Body twin input validation — bounds and proportional checks catch measurement mistakes
- [x] Fit score overlays on all card surfaces (catalog, saved, history) — "78 · M" pill
- [x] Auto-select recommended size when opening quick view
- [x] Collapsible fit breakdown inside quick view — modal doesn't resize when you open it
- [x] Fit score legend in catalog toolbar (85+ Great · 68+ Good · under 68 Poor)

**Body twin management**
- [x] Multiple body twin profiles — unlimited for members, 1 for free
- [x] Active twin toggle with paywall for free users
- [x] Switch between twins without closing the modal
- [x] Active badge shown at all times (not just during confirmation flash)
- [x] Twins sorted by creation order everywhere
- [x] Active twin persists across page refreshes and navigation
- [x] Switching twin on a product page syncs back to the rest of the app
- [x] Height correctly passed back to dashboard after switching twins on product page
- [x] Opening a twin's edit form from any page targets the right twin
- [x] Twin name shown on the home dashboard card
- [x] cm / inch unit preference remembered per user across sessions
- [x] Nudge shown on dashboard when any measurement is missing
- [x] Save spinner (loading wheel for 700ms) before "Twin saved" checkmark so you know it worked
- [x] Business / admin / master accounts have no body twin or fit scores

**UX improvements**
- [x] "?" how-to-measure guide on every form field in the body twin setup
- [x] "Fits me" filter on the catalog — saved in the URL, auto-sorts to Best Fit on toggle
- [x] "Best Fit" sort hidden from the dropdown when no body twin is set up
- [x] Catalog banner nudging users without a twin to set one up (dismissible)
- [x] Fit score badge per item in the cart drawer
- [x] Guest fit preview on the product page (works without a twin)
- [x] Quick measurement edit shortcut inside the product page fit breakdown
- [x] Compact card modal redesign for body twin and shipping address
- [x] Cart and history isolated per account — no cross-account data leak
- [x] Saved page — "Fits me" filter, "X fit you" count in the hero, sort by fit score
- [x] History page — "Fits me" filter with empty state
- [x] Dashboard — recently viewed shelf, live fit count, completeness nudge
- [x] Recently viewed shelf on catalog — dismissible, re-shows after 10 minutes or on next login

---

### Phase 2 — Not started

Measure yourself from a photo instead of a tape measure. You upload a front-facing photo, enter your height for scale, and the app estimates your measurements — everything processed on your device, nothing uploaded. Also planned: size comparison against your past purchases, and a fit forecast showing how much room a garment has before it stops fitting.

- [ ] Photo-based body measurement extraction (runs in your browser, nothing uploaded)
- [ ] Two-photo body scan — front + side for better accuracy
- [ ] Size comparison to past purchases
- [ ] Fit forecast — how much room before it stops fitting
- [ ] Similar fit products discovery strip

---

### Phase 3 — Not started *(requires Fashn.ai API key)*

See the garment on your actual photo. This is the feature that makes SureFit feel like magic — member-only.

- [ ] Visual try-on overlay (garment composited onto your photo)
- [ ] Before / after split view
- [ ] Social sharing of try-on results
- [ ] "Shoppers like you" — what similar body types actually bought
- [ ] Post-purchase fit feedback loop
- [ ] Return risk score per product
- [ ] Brand calibration from aggregated feedback
- [ ] AR live camera overlay

---

## Tech stack

| Layer | What's used | What it does |
|-------|------------|--------------|
| Frontend | React 18 + Vite | Everything the user sees and interacts with |
| Styling | Plain CSS | Custom design system — warm minimalist aesthetic, Pretendard + Geist Mono fonts |
| Auth | Supabase Auth | Email/password and Google sign-in |
| Database | Supabase (PostgreSQL) | All app data — users, products, orders, reviews, body twins |
| File storage | Supabase Storage | Product photos and user avatars |
| Payments | Stripe | Subscription billing for the member plan |
| Emails | Resend | Order confirmations, shipping updates, stock alerts, broadcasts |
| Hosting | Vercel | Frontend hosting and serverless backend functions |
| PWA | Web App Manifest + service worker | Installable on iPhone and Android from the browser |

---

## For developers

To run it locally: install [Node.js](https://nodejs.org), create a `.env.local` file with your Supabase, Stripe, Resend, and app URL credentials, then run `npm install` and `npm run dev`. Open `http://localhost:5173`.

The fit scoring logic lives in `src/lib/fitScore.js`. It takes a body twin and a product's size guide, runs ease calculations per measurement against garment-type tables, applies a fabric multiplier and fit preference shift, and returns a 0–100 score with a recommended size and per-measurement breakdown.

The two SQL setup files (`supabase_migrations.sql` and `supabase_stock_functions.sql`) create all the tables and stock reservation logic — run them once in the Supabase SQL Editor.

---

## Questions?

Built and maintained by [@GOHSUNJIN](https://github.com/GOHSUNJIN). For issues or suggestions, open a GitHub issue or reach out directly.
