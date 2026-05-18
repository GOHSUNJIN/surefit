# SureFit

Virtual try-on for the way you actually shop. Browse a curated catalog, save pieces you love, and try them on with your body twin — before you buy.

**Live:** https://surefit-nine.vercel.app  
**Based in:** Singapore

---

## Stack

| Layer | Tech |
|-------|------|
| Frontend | React 18 + Vite |
| Styling | Plain CSS (Korean-minimalist design system, Pretendard + Geist Mono) |
| Auth | Supabase Auth (email + Google OAuth) |
| Database | Supabase Postgres |
| Storage | Supabase Storage (product + avatar images) |
| Payments | Stripe (subscription billing only — order payments are handled off-platform) |
| Email | Resend (transactional) |
| Deployment | Vercel |
| PWA | Web App Manifest + service worker (network-first caching) |

---

## Getting Started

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

## Project Structure

```
src/
  main.jsx                  Entry point
  App.jsx                   Root — auth, plan, routing, cart, notifications, checkout
  styles.css                Global design system (mobile-responsive)

  components/
    Sections.jsx            Nav, Hero, HowItWorks, Catalog, Pricing, FAQ, CTA, Footer, Dashboard
                            Includes portal navbar (business/admin/master) with dark drawer
    AuthModal.jsx           Sign-in / sign-up / forgot-password modal
    BodyTwinModal.jsx       Body measurements input (imperial / metric)
    ShippingModal.jsx       Shipping address — shown after body twin on first login
    AccountModal.jsx        Profile, address, password, billing, delete account
    CartDrawer.jsx          Slide-out cart with quantity controls, promo codes, checkout
    OrdersView.jsx          Orders list — filter tabs, status actions, detail modal
    ProductModal.jsx        Product detail overlay
    GarmentSilhouette.jsx   SVG silhouette fallback per category
    TweaksPanel.jsx         Dev theme tweaker (theme, accent colour)

  pages/
    CatalogPage.jsx         Catalog with search, filter, sort, size filter; ?category= pre-filter
    ProductPage.jsx         Full product detail — reviews, verified badge, low stock warnings, size guide
    BrandPage.jsx           Brand / seller profile — products, socials popup
    SavedPage.jsx           Saved items
    HistoryPage.jsx         Try-on history grouped by date
    PlansPage.jsx           Pricing tiers
    OrdersPage.jsx          Buyer order history — cancel pending orders, reorder past items
    BusinessPage.jsx        Business portal — products, orders, analytics, discount code revenue, settings
    AdminPage.jsx           Admin portal — users, orders monitor, discount codes, settings, reports
    ReportPage.jsx          Feedback / bug report form (free + member)

  lib/
    supabase.js             Supabase client
    products.js             Static product fallback + TONE_MAP
    useProducts.js          Fetches products from Supabase, falls back to static
    usePageTitle.js         Sets document title per page

api/
  checkout.js               Stripe checkout session
  checkout-order.js         Place order — JWT-verified, inserts records, applies discount, sends email, fires low stock alerts
  orders.js                 Orders CRUD — GET (scoped by plan), PATCH status + transactional email
  discount-codes.js         Discount code CRUD + validate — scoped (business/global), searchable business picker
  webhook.js                Stripe webhook → subscription sync
  cancel-subscription.js    Cancel Stripe subscription
  delete-account.js         Authenticated account deletion (cleans up products + storage)
  admin-users.js            Admin — list users, update plans, generate login links
  admin-settings.js         Admin — read/write platform settings

public/
  manifest.json             PWA manifest — name, icons, display: standalone, theme colors
  sw.js                     Service worker — network-first caching, skips /api/ routes
  icon-192.png              PWA icon (192×192) — supply this file
  icon-512.png              PWA icon (512×512) — supply this file

scripts/
  seed-products.js          Upserts product catalog into Supabase
```

---

## Membership Tiers

| Plan | Access |
|------|--------|
| **Guest** | Marketing landing page only; catalog visible but interactions prompt sign-up |
| **Free** | Catalog, cart, checkout, saved, history, plans, feedback form, order history |
| **Member** | Same as Free (expanded try-on limits coming) |
| **Business** | Business portal — product CRUD, orders, analytics, discount codes, storefront, notification bell |
| **Admin** | All routes — user management, order monitor, discount codes (global + business-scoped), platform settings, report notifications |
| **Master** | Same as Admin but protected — cannot be modified or deleted by regular admins |

---

## Post-Login Modal Flow

Free and Member accounts only — Admin, Master, and Business skip these.

1. **Auth modal** — sign in or create account
2. **Body twin modal** — measurements prompt (skip with "don't remind me again")
3. **Shipping modal** — delivery address prompt (same opt-out)

---

## Order Flow

1. Customer adds items to cart → opens CartDrawer
2. Optional: applies promo code → discount validated against scope (global or business-specific)
3. Clicks "Place order" → `POST /api/checkout-order` (JWT-verified)
4. Order records inserted with `pending` status; confirmation email sent; seller notified if stock drops below threshold
5. Business owner sees pending count badge on bell icon in nav
6. Business owner opens notification panel → per-item dismiss or "Clear all"
7. Business owner navigates to Orders view → confirms, ships, delivers, cancels, or marks returned
8. Each status change fires a transactional email to the buyer
9. Cancelled or mis-advanced orders can be reverted one step back
10. **Buyers** can cancel their own pending orders from order history (no payment processing — payments are off-platform)
11. After delivery (or cancellation/return), buyers can **reorder** any item directly from order history

---

## Order Statuses

`pending` → `confirmed` → `shipped` → `delivered` → `returned`

Any active order can also be moved to `cancelled`. Business owners can advance or revert status one step; buyers can cancel pending orders only.

---

## Discount Codes

- **Business owners** create codes that apply only to their own products in a cart
- **Admin / Master** can create codes scoped to a specific business or globally (all products)
- Codes support percentage or fixed-amount discounts, usage limits, and expiry dates
- Validation rejects codes if no applicable items are in the cart
- CartDrawer shows per-item discount breakdown; checkout records per-item discount amounts
- Business portal shows **revenue generated per code** in the discount codes table

---

## Notifications

**Business accounts** — bell badge shows pending order count, polling `/api/orders`.  
**Admin / Master** — bell badge shows open report count, polling `reports` table.

Notification state (last cleared timestamp + dismissed IDs) is persisted in `localStorage` per user:

| Key | Purpose |
|-----|---------|
| `sf_notif_cleared_{userId}` | ISO timestamp of last "Clear all" |
| `sf_dismissed_notifs_{userId}` | Array of individually dismissed IDs |

---

## Business Portal Features

| Feature | Description |
|---------|-------------|
| Product CRUD | Add, edit, delete products with variants, images, stock levels |
| Bulk publish/unpublish | Checkbox-select multiple products, apply in one click |
| Orders view | Filter by status, advance/revert status, CSV export |
| Analytics overview | Revenue KPIs, top products, revenue chart |
| Revenue goal | Set a target; progress bar tracks current-month revenue toward it (stored in localStorage) |
| Discount code analytics | Usage count + revenue generated per code |
| Low stock alerts | Automated email when a product's stock drops to ≤ 3 after a purchase |
| Storefront | Public brand page with social links |

---

## Product Page Features

- Full variant selector (colour + size) with per-variant images
- Stock-level warnings: "Only N left in size S — order soon" / "Size S is out of stock" (buyers only)
- Inventory panel for owners, admin, and master: live stock per variant
- Reviews with star ratings, sort + filter by rating
- **Verified purchase badge** — reviews from buyers with a delivered order get a ✓ Verified badge
- Review form gated to verified purchasers only; non-purchasers see a prompt to buy first
- Size guide (from platform settings)

---

## Catalog Filters

Search, category, sort (newest, price, popularity), and **size filter** (in-stock sizes only). Size filter respects variant-level and product-level stock so only sizes actually available are shown.

---

## PWA

SureFit is installable as a Progressive Web App on iOS and Android.

- `public/manifest.json` — app name, display mode, theme/background colors
- `public/sw.js` — network-first service worker; caches same-origin GET responses for offline access; skips `/api/` routes
- Apple mobile web app meta tags in `index.html`
- **To enable icons:** place `icon-192.png` (192×192) and `icon-512.png` (512×512) in `public/`

---

## Database Tables

| Table | Description |
|-------|-------------|
| `profiles` | Display name, avatar, phone, shipping address, `social_links` (jsonb), `created_by` |
| `body_twins` | Height, chest, waist, hip measurements |
| `subscriptions` | Plan per user — auto-created as `free` on sign-up via trigger |
| `saved_items` | Per-user saved product IDs |
| `products` | Catalog — name, brand, category, price, variants (jsonb), sizes, tags, `owner_id`, `view_count` |
| `orders` | Buyer email, product info, size, colour, quantity, price, discount, status (`pending`/`confirmed`/`shipped`/`delivered`/`returned`/`cancelled`), timestamps |
| `reviews` | Per-product user reviews — rating (1–5), body text, timestamps |
| `discount_codes` | Promo codes — type, value, max uses, expiry, `scope` (business/global), `owner_id` |
| `reports` | User-submitted feedback — title, description, category, status (`open`/`resolved`), resolver info |
| `settings` | Single-row platform config — maintenance mode, new badge days, business signups |

---

## Supabase Storage

| Bucket | Description |
|--------|-------------|
| `product-images` | Variant images — `{productId}/variant-{hex}.{ext}` |
| `avatars` | Profile pictures — `{userId}.{ext}` |

---

## Stock Functions

Run both blocks in `supabase_stock_functions.sql` via Supabase SQL Editor. These handle atomic stock reservation and release for checkout, supporting variant-level (colour + size), product-level size stock, and product-level quantity stock.

```sql
DROP FUNCTION IF EXISTS reserve_stock(uuid, int, text, text);
DROP FUNCTION IF EXISTS release_stock(uuid, int, text, text);
-- Then paste and run each function block from supabase_stock_functions.sql
```

---

## Required SQL Migrations

```sql
-- Product columns
alter table public.products add column if not exists variants jsonb default '[]'::jsonb;
alter table public.products add column if not exists swatches text[] default array[]::text[];
alter table public.products add column if not exists owner_id uuid references auth.users(id) on delete set null;

-- Profile columns
alter table public.profiles add column if not exists full_name text;
alter table public.profiles add column if not exists phone text;
alter table public.profiles add column if not exists address_line1 text;
alter table public.profiles add column if not exists address_line2 text;
alter table public.profiles add column if not exists postal_code text;
alter table public.profiles add column if not exists city text;
alter table public.profiles add column if not exists country text;
alter table public.profiles add column if not exists created_by uuid references auth.users(id) on delete set null;
alter table public.profiles add column if not exists social_links jsonb;
alter table public.profiles add column if not exists default_size_guide text;

-- Orders table
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  buyer_email text,
  owner_id uuid references auth.users(id) on delete set null,
  product_id text,
  product_name text,
  product_brand text,
  size text,
  color text,
  quantity int not null default 1,
  unit_price numeric(10,2),
  line_discount numeric(10,2) default 0,
  total_price numeric(10,2),
  status text not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.orders enable row level security;
create policy "owners read own orders" on public.orders for select using (owner_id = auth.uid());
create policy "buyers read own orders" on public.orders for select using (user_id = auth.uid());

-- Reviews table
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id text not null,
  user_id uuid references auth.users(id) on delete set null,
  rating int not null check (rating between 1 and 5),
  body text,
  created_at timestamptz not null default now(),
  unique (product_id, user_id)
);
alter table public.reviews enable row level security;
create policy "anyone reads reviews" on public.reviews for select using (true);
create policy "users insert own reviews" on public.reviews for insert with check (user_id = auth.uid());
create policy "users update own reviews" on public.reviews for update using (user_id = auth.uid());

-- Discount codes table
create table if not exists public.discount_codes (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  discount_type text not null check (discount_type in ('percent', 'fixed')),
  discount_value numeric(10,2) not null,
  max_uses int,
  used_count int not null default 0,
  expires_at timestamptz,
  owner_id uuid references auth.users(id) on delete set null,
  scope text not null default 'business' check (scope in ('business', 'global')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.discount_codes enable row level security;

-- Reports table
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  user_email text,
  user_name text,
  title text not null,
  description text,
  category text,
  status text not null default 'open',
  resolved_by uuid references auth.users(id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.reports enable row level security;
create policy "users insert own reports" on public.reports for insert with check (user_id = auth.uid());
create policy "admins read all reports" on public.reports for select using (
  exists (select 1 from public.subscriptions where user_id = auth.uid() and plan in ('admin','master'))
);
create policy "admins update reports" on public.reports for update using (
  exists (select 1 from public.subscriptions where user_id = auth.uid() and plan in ('admin','master'))
);

-- Platform settings
create table if not exists public.settings (
  id int primary key default 1,
  new_badge_days int not null default 14,
  maintenance_mode boolean not null default false,
  business_signups_open boolean not null default true,
  check (id = 1)
);
insert into public.settings (id) values (1) on conflict do nothing;
alter table public.settings enable row level security;
create policy "public read settings" on public.settings for select using (true);

-- Settings columns added in v2
alter table public.settings add column if not exists size_guide jsonb default '{}'::jsonb;
alter table public.settings add column if not exists free_signups_open boolean not null default true;
alter table public.settings add column if not exists announcement_enabled boolean not null default false;
alter table public.settings add column if not exists announcement_text text default '';
alter table public.settings add column if not exists tryon_limit_free int not null default 3;
alter table public.settings add column if not exists tryon_limit_member int not null default 20;

-- Cascade deletes
alter table public.saved_items drop constraint if exists saved_items_user_id_fkey;
alter table public.saved_items add constraint saved_items_user_id_fkey foreign key (user_id) references auth.users(id) on delete cascade;
alter table public.profiles drop constraint if exists profiles_user_id_fkey;
alter table public.profiles add constraint profiles_user_id_fkey foreign key (user_id) references auth.users(id) on delete cascade;
alter table public.subscriptions drop constraint if exists subscriptions_user_id_fkey;
alter table public.subscriptions add constraint subscriptions_user_id_fkey foreign key (user_id) references auth.users(id) on delete cascade;
alter table public.body_twins drop constraint if exists body_twins_user_id_fkey;
alter table public.body_twins add constraint body_twins_user_id_fkey foreign key (user_id) references auth.users(id) on delete cascade;

-- Auto-create free subscription on sign-up
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.subscriptions (user_id, plan) values (new.id, 'free');
  return new;
end;
$$ language plpgsql security definer;
create or replace trigger on_auth_user_created
  after insert on auth.users for each row execute procedure public.handle_new_user();
```

---

## Seeding Products

```bash
node --env-file=.env.local scripts/seed-products.js
```

---

## Roadmap

- [x] Supabase Auth (Google + email)
- [x] Body twin input + storage (imperial / metric)
- [x] Stripe subscription billing + cancellation
- [x] Account settings — profile, address, password, billing, delete account
- [x] Product catalog with search, filter, sort; category pre-filter via URL
- [x] Guest gating — catalog visible, interactions prompt sign-up
- [x] Save items, persist to Supabase
- [x] Try-on history grouped by date
- [x] Multi-colour variants per product with per-variant images and sizes
- [x] Shipping address — collected post-login, editable in account settings
- [x] Business portal — product CRUD, image upload, pagination
- [x] Business social links — set in settings, displayed as popup on brand profile
- [x] Admin portal — user management, plan editing, login link / credential switching
- [x] Admin settings — maintenance mode, new badge threshold, business signups toggle
- [x] Maintenance mode — blocks non-admins with branded screen
- [x] Master plan — protected admin tier; only masters can act on master accounts
- [x] Switch account — magic link (admin) or credentials (any user)
- [x] Shopping cart with quantity controls (slide-out drawer)
- [x] Checkout — JWT-verified order creation, confirmation email
- [x] Order status management — confirm, ship, deliver, cancel + one-step revert
- [x] Transactional emails on every status change
- [x] Business notification bell — pending orders, per-item dismiss, clear all
- [x] Admin / Master notification bell — open report count
- [x] Feedback form — free/member users submit bug reports or feature requests
- [x] Reports view — admin/master review, resolve, and reopen submissions
- [x] Buyer order history page
- [x] Product reviews — star rating, body text, sort + filter by rating, delete (admin/master)
- [x] Review avatars — profile picture with letter-initial fallback
- [x] Discount / promo codes — percent or fixed, usage limits, expiry, business or global scope
- [x] Admin order monitor — status/health filter chips, sort, revenue KPI
- [x] Portal navbar — grouped sections (Portal / Explore for business; Admin / Platform for admin/master)
- [x] Mobile-responsive design — all pages and components
- [x] Variant-level stock management — per-colour + per-size stock, atomic reserve/release on checkout
- [x] Inventory panel on product page — owner/admin/master can view live stock per variant
- [x] Per-seller delivery fees — fetched from profiles, one fee per seller group in cart
- [x] Analytics charts — revenue over time, top products (business portal)
- [x] Low stock warnings on PDP — "Only N left in size S" nudge for buyers
- [x] Low stock email alerts to sellers — fires after checkout when stock ≤ 3
- [x] CSV order export — download all orders as a spreadsheet from business portal
- [x] Bulk publish / unpublish — checkbox-select products, apply in one action
- [x] Verified purchase badge — reviews from confirmed buyers get ✓ Verified; review form gated to purchasers
- [x] Order cancellation by buyer — pending orders only, no payment processing (payments are off-platform)
- [x] Reorder button — re-add any past order item to cart in one click
- [x] Size filter in catalog — in-stock sizes only, respects variant + product stock
- [x] Discount code revenue analytics — revenue generated per code shown in business portal
- [x] Return / refund tracking — "Returned" status in order pipeline; email sent on return
- [x] Revenue goal — set a monthly target; progress bar tracks current-month revenue (localStorage)
- [x] PWA — installable on iOS + Android; manifest, service worker, offline caching
- [ ] Fashn.ai virtual try-on integration
