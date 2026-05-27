# SureFit

**Buy clothes online. Know they'll fit before they arrive.**

SureFit is a Singapore-based fashion platform that solves the biggest problem with buying clothes online — you never know if they'll actually fit until the package arrives. SureFit fixes that before you check out.

**Live site:** https://surefit-nine.vercel.app

---

## The idea

You measure yourself once — height, chest, waist, hips — and SureFit saves that as your "body twin". From that point on, every product on the platform gives you a fit score out of 100 and tells you exactly which size to order, with a plain-English reason for why.

No more guessing. No more returns because a size chart lied.

---

## Who it's for

**Shoppers** — browse a curated catalog, get a fit score on every product, save pieces you love, add to cart, and track your order through to delivery. Works as a guest, better with an account.

**Brands and sellers** — apply for a business account and get a full seller portal: list products, set your size guide, manage orders, run discount codes, and see analytics on your catalog.

**Platform admins** — a separate control panel to manage users, handle reports, send broadcast emails, and oversee everything on the platform.

---

## Free vs Member

SureFit is free to use. The member plan adds the visual layer.

**Free**
- Full catalog, cart, and checkout
- Fit score (0–100) on every product
- Size recommendation with a reason
- See exactly how it fits across chest, waist, and hips
- 1 body twin profile
- Save up to 10 items
- Full order tracking

**Member** *(everything in free, plus)*
- See the garment on your actual photo
- Live AR camera overlay — point your phone at yourself
- Before / after split view
- Try multiple pieces together as an outfit
- See how much room you have before it stops fitting
- What shoppers with similar measurements actually bought
- Multiple body twin profiles
- Unlimited saved items

The fit score and size recommendation are free because they're the core reason to use SureFit at all. The member plan is for people who want to go further — from *knowing* their size to *seeing* themselves in the item.

---

## What you get as a shopper

**Finding things**
- Full catalog with search, filters (category, size, colour, price), and sort options
- Quick view — peek at a product without leaving the catalog
- Recently viewed strip at the top of the catalog
- Brand pages with each seller's full range
- Related products and "more from this brand" on every product page

**Fit and sizing**
- A fit score on every product, calculated against your measurements
- Your recommended size, highlighted and explained
- A breakdown of how it fits across chest, waist, and hips
- Fit preference toggle — relaxed, regular, or fitted — so the scores match how *you* like your clothes
- Fit score visible on every product card in the catalog, saved list, and browsing history
- "Fits me" filter to instantly surface only the products that score well against your twin
- Cart shows your fit score for each item before you buy

**Shopping**
- Cart drawer that slides in from the side
- Discount and promo code support
- Per-brand delivery fees calculated automatically
- Real-time stock check before you complete your order

**After you buy**
- Order tracking: Pending → Confirmed → Shipped → Delivered
- Tracking link appears when your seller marks it shipped
- Cancel before the seller confirms
- Reorder any past purchase in one click
- Printable receipt
- Search your order history

**Your account**
- Sign in with email or Google
- Profile photo, phone number, saved shipping address
- Account deletion if you ever want out

---

## What brands get

- Product listings with multiple colours, sizes, and photos per colour
- Size guide editor — enter measurements per size, or load Singapore standard sizing as a starting point
- Draft enforcement — products only go live once they have a size guide and at least one colour
- Sale pricing with optional end dates
- Inventory grid showing stock per size and colour
- Low stock alerts when any size drops below 4 units
- Order management — update status, add tracking links, download reports
- Analytics — revenue, units sold, views, saves, per-product breakdown, CSV export
- Discount codes — percentage or fixed amount, usage limits, expiry dates
- A public brand page that shoppers can browse directly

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
