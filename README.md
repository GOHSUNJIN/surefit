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
- **Email** — Resend (transactional — order confirmation + status change notifications)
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
RESEND_API_KEY=
FROM_EMAIL=
```

## Project Structure

```
src/
  main.jsx                  # Entry point
  App.jsx                   # Root — auth, plan, routing, cart state, pending orders / notifications, checkout
  styles.css                # Global design system
  components/
    Sections.jsx            # Nav (bell notifications, cart), Hero, HowItWorks, Catalog, Pricing, FAQ, CTA, Footer, Dashboard
    AuthModal.jsx           # Sign-in / sign-up modal (email + Google)
    BodyTwinModal.jsx       # Body measurements input (imperial / metric) + "don't remind me again"
    ShippingModal.jsx       # Shipping address input — shown after body twin on first login
    AccountModal.jsx        # Profile, address, password (with current-password verify), billing, delete account
    CartDrawer.jsx          # Slide-out cart with quantity controls, checkout, success state
    OrdersView.jsx          # Orders card list — filter tabs, status actions, revert, detail modal
    ProductModal.jsx        # Product detail overlay (description, sizes, save, try-on)
    GarmentSilhouette.jsx   # SVG silhouette fallback per category
    TweaksPanel.jsx         # Dev theme tweaker
  pages/
    CatalogPage.jsx         # Full catalog with search, filter, sort; category pre-filter via ?category=
    ProductPage.jsx         # Full product detail page
    BrandPage.jsx           # Brand / seller profile page
    SavedPage.jsx           # User's saved items
    HistoryPage.jsx         # Save history grouped by date
    PlansPage.jsx           # Pricing tiers
    BusinessPage.jsx        # Business portal — product card grid, orders, analytics, dashboard KPIs
    AdminPage.jsx           # Admin portal — user management, settings, platform overview
  lib/
    supabase.js             # Supabase client
    products.js             # Static product fallback + TONE_MAP
    useProducts.js          # Hook — fetches products from Supabase, falls back to static
api/
  checkout.js               # Stripe checkout session
  checkout-order.js         # Place order — JWT-verified, inserts order records, sends confirmation email
  orders.js                 # Orders CRUD — GET (scoped by plan), PATCH status + transactional email
  webhook.js                # Stripe webhook → subscription sync
  cancel-subscription.js    # Cancel Stripe subscription
  delete-account.js         # Authenticated account deletion (cleans up products + storage)
  admin-users.js            # Admin — list users, update plans, generate login links
  admin-settings.js         # Admin — read/write platform settings
scripts/
  seed-products.js          # Upserts product catalog into Supabase
```

## Database Tables

| Table | Description |
|-------|-------------|
| `profiles` | Display name, avatar URL, phone, shipping address (`full_name`, `address_line1/2`, `postal_code`, `city`, `country`), and `created_by` (admin who created the account) per user |
| `body_twins` | Height, chest, waist, hip measurements |
| `subscriptions` | Plan per user — auto-created as `free` on sign-up via trigger |
| `saved_items` | Per-user saved product IDs |
| `products` | Catalog — name, brand, category, price, variants (jsonb), sizes, tags, owner_id, view_count |
| `orders` | Order records — buyer_email, user_id, product_id/name/brand, owner_id, size, colour, quantity, total_price, status, timestamps |
| `settings` | Single-row platform config — maintenance mode, new badge days, business signups |

## Supabase Storage

| Bucket | Description |
|--------|-------------|
| `product-images` | Variant images uploaded via Business Portal, stored as `{productId}/variant-{hex}.{ext}` |

## Membership Tiers

| Plan | Access |
|------|--------|
| **Guest** | Marketing landing page only; catalog is visible but interactions require sign-up |
| **Free** | Catalog (save, view, add to cart, checkout), Saved, History, Plans |
| **Member** | Same as Free (expanded try-on limits coming) |
| **Business** | Business Portal — product CRUD, orders, analytics, notification bell for pending orders |
| **Admin** | Full access — all routes, user management, platform settings; cannot modify other admin or master accounts |
| **Master** | Same as Admin but protected — cannot be modified or deleted by other admins; only masters can act on master accounts |

## Post-Login Modal Flow

Only shown for **Free** and **Member** accounts. Admin, Master, and Business accounts skip these prompts.

1. **Auth modal** — signs user in or creates account
2. **Body twin modal** — prompts for measurements if not yet saved; "don't remind me again" checkbox skips future prompts (stored in `localStorage` per user ID)
3. **Shipping modal** — prompts for delivery address if not yet saved; same "don't remind me again" opt-out

## Order Flow

1. Customer adds items to cart → opens CartDrawer
2. Clicks "Place order" → POST `/api/checkout-order` (JWT-verified)
3. Order records inserted with status `pending`; confirmation email sent via Resend
4. Business owner sees pending count badge on bell icon in nav
5. Business owner opens notification panel → per-order dismiss or "Clear all"
6. Business owner navigates to Orders view → confirms, ships, delivers, or cancels
7. Each status change fires a transactional email to the buyer
8. Cancelled or incorrectly advanced orders can be reverted one step back

## Notification Persistence

The bell badge and panel state are persisted per-user in `localStorage`:

| Key | Purpose |
|-----|---------|
| `sf_notif_cleared_{userId}` | ISO timestamp of last "Clear all" — orders before this are hidden |
| `sf_dismissed_notifs_{userId}` | Array of individually dismissed order IDs |

## Required SQL Migrations

```sql
-- Product columns
alter table public.products add column if not exists variants jsonb default '[]'::jsonb;
alter table public.products add column if not exists swatches text[] default array[]::text[];
alter table public.products add column if not exists owner_id uuid references auth.users(id) on delete set null;

-- Shipping address columns on profiles
alter table public.profiles add column if not exists full_name text;
alter table public.profiles add column if not exists phone text;
alter table public.profiles add column if not exists address_line1 text;
alter table public.profiles add column if not exists address_line2 text;
alter table public.profiles add column if not exists postal_code text;
alter table public.profiles add column if not exists city text;
alter table public.profiles add column if not exists country text;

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
  total_price numeric(10,2),
  status text not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.orders enable row level security;
create policy "owners read own orders" on public.orders for select using (owner_id = auth.uid());
create policy "buyers read own orders" on public.orders for select using (user_id = auth.uid());

-- Cascade deletes so user deletion propagates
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

-- Creator tracking on admin-created accounts
alter table public.profiles add column if not exists created_by uuid references auth.users(id) on delete set null;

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
```

## Seeding Products

```bash
node --env-file=.env.local scripts/seed-products.js
```

## Roadmap

- [x] Supabase Auth (Google + email)
- [x] Body twin input + storage (imperial / metric)
- [x] Stripe subscription billing + cancellation
- [x] Account settings — profile, address, password (with current-password verify), billing, delete account
- [x] Product catalog with search, filter, sort; category pre-filter via URL param
- [x] Guest catalog gating — interactions prompt sign-up
- [x] Save items + persist to Supabase
- [x] Save history grouped by date
- [x] Product detail modal (description, sizes, colourway)
- [x] Multi-colour variants per product with per-variant images and sizes
- [x] Shipping address — collected after body twin, saved to `profiles`, editable in account settings
- [x] Business Portal — product CRUD, image upload, pagination
- [x] Business accounts scoped to own products only
- [x] Admin Portal — user management, plan editing, login link switching
- [x] Admin settings — maintenance mode, new badge threshold, business signups toggle
- [x] Maintenance mode — blocks non-admins with a branded screen
- [x] Auto-delete owned products + images when business account is deleted
- [x] Upgrade prompt for free users in billing settings
- [x] "Don't remind me again" for body twin and shipping modals
- [x] Scroll-to-top on every route change
- [x] Master plan — protected admin tier; cannot be modified or deleted by regular admins
- [x] Switch account — nav dropdown lets any user switch to another account via magic link or credentials
- [x] Plan filter buttons in admin users page
- [x] Profile pictures shown in admin users page
- [x] Creator tracking — admin-created accounts show "created by [admin]" in users page
- [x] Body twin / shipping prompts suppressed for admin, master, and business accounts
- [x] Admin accounts cannot view or delete other admin/master accounts
- [x] Shopping cart with quantity controls (slide-out drawer)
- [x] Checkout flow — JWT-verified order creation, confirmation email via Resend
- [x] Orders page — card list with status filter tabs, colour-coded status bars
- [x] Order status management — confirm, ship, deliver, cancel with one-step revert
- [x] Order detail modal — buyer name, phone, shipping address fetched from profiles
- [x] Transactional emails on every status change (Resend)
- [x] Business notification bell — pending order count badge, per-item dismiss, clear all
- [x] Notification state persisted in localStorage per user
- [x] Business dashboard redesign — KPI row (projected + confirmed revenue, units, products) + engagement strip
- [x] Products page revamped as card grid — image, stats, live/draft toggle chip, revenue per card
- [x] Purchase data per product — units sold, order count, projected revenue, confirmed revenue
- [ ] Fashn.ai virtual try-on integration
- [ ] Analytics charts (revenue over time, top products)
- [ ] Buyer order history page
