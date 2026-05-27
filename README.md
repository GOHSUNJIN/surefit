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

## What's been built (Phase 1) and what's coming

**Phase 1 — done**

The full fit scoring system is live. You can set up a body twin, get a real score on every product, filter by what fits you, and switch between fit preferences. Brands can set size guides per product so their items generate scores automatically. The scoring engine accounts for garment type (a fitted dress and an oversized hoodie have different ideas of what "fits") and fabric type (stretch fabric forgives where denim doesn't).

**Phase 2 — planned**

Measure yourself from a photo instead of a tape measure. You upload a front-facing photo, enter your height for scale, and the app estimates your measurements automatically — everything processed on your device, nothing uploaded. Also: size comparison against your past purchases, and a fit forecast showing how much room a garment has before it stops fitting.

**Phase 3 — planned**

See the garment on your actual photo. This requires an AI image compositing service (Fashn.ai) and will be a member-only feature. Before/after split view, social sharing, and a live AR camera mode all come in this phase too.

---

## For developers

Built with React and Vite on the frontend, Supabase for the database and auth, Stripe for subscriptions, Resend for emails, and Vercel for hosting and serverless functions.

To run it locally you'll need Node.js, a Supabase project, and a `.env.local` file with your credentials (Supabase keys, Stripe keys, Resend key, and your app URL). Then `npm install` and `npm run dev`.

The fit scoring logic lives in `src/lib/fitScore.js`. It takes a body twin and a product's size guide, runs ease calculations per measurement against garment-type tables, applies a fabric multiplier and fit preference shift, and returns a 0–100 score with a recommended size and per-measurement breakdown.

All styling is in a single `src/styles.css` file. Backend functions are in `api/`. The two SQL setup files (`supabase_migrations.sql` and `supabase_stock_functions.sql`) create all the tables and stock reservation logic when run in the Supabase SQL Editor.

---

## Questions?

Built and maintained by [@GOHSUNJIN](https://github.com/GOHSUNJIN). For issues or suggestions, open a GitHub issue or reach out directly.
