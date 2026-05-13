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
```

## Project Structure

```
src/
  main.jsx                  # Entry point
  App.jsx                   # Root — auth, plan, routing, maintenance mode, saved/history state
  styles.css                # Global design system
  components/
    Sections.jsx            # Nav, Hero, HowItWorks, Catalog, Pricing, FAQ, CTA, Footer, Dashboard
    AuthModal.jsx           # Sign-in / sign-up modal (email + Google)
    BodyTwinModal.jsx       # Body measurements input (imperial / metric)
    AccountModal.jsx        # Profile, password, billing, delete account
    ProductModal.jsx        # Product detail overlay (description, sizes, save, try-on)
    GarmentSilhouette.jsx   # SVG silhouette fallback per category
    TweaksPanel.jsx         # Dev theme tweaker
  pages/
    CatalogPage.jsx         # Full catalog with search, filter, sort
    SavedPage.jsx           # User's saved items
    HistoryPage.jsx         # Save history grouped by date
    PlansPage.jsx           # Pricing tiers
    BusinessPage.jsx        # Business portal — product CRUD, pagination, variant management
    AdminPage.jsx           # Admin portal — user management, settings, platform overview
  lib/
    supabase.js             # Supabase client
    products.js             # Static product fallback + TONE_MAP
    useProducts.js          # Hook — fetches products from Supabase, falls back to static
api/
  checkout.js               # Stripe checkout session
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
| `profiles` | Display name per user |
| `body_twins` | Height, chest, waist, hip measurements |
| `subscriptions` | Plan per user — auto-created as `free` on sign-up via trigger |
| `saved_items` | Per-user saved product IDs |
| `products` | Catalog — name, brand, category, price, variants (jsonb), sizes, tags, owner_id |
| `settings` | Single-row platform config — maintenance mode, new badge days, business signups |

## Supabase Storage

| Bucket | Description |
|--------|-------------|
| `product-images` | Variant images uploaded via Business Portal, stored as `{productId}/variant-{hex}.{ext}` |

## Membership Tiers

| Plan | Access |
|------|--------|
| **Guest** | Marketing landing page only |
| **Free** | Catalog, Saved, History, Plans |
| **Member** | Same as Free (expanded try-on limits coming) |
| **Business** | Business Portal — manage own products only; catalog browsing (no save) |
| **Admin** | Full access — all routes, user management, platform settings |

## Required SQL Migrations

```sql
-- Product columns
alter table public.products add column if not exists variants jsonb default '[]'::jsonb;
alter table public.products add column if not exists swatches text[] default array[]::text[];
alter table public.products add column if not exists owner_id uuid references auth.users(id) on delete set null;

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
- [x] Account settings (display name, password, delete account)
- [x] Product catalog with search, filter, sort
- [x] Save items + persist to Supabase
- [x] Save history grouped by date
- [x] Product detail modal (description, sizes, colourway)
- [x] Multi-colour variants per product with per-variant images and sizes
- [x] Business Portal — product CRUD, image upload, pagination
- [x] Business accounts scoped to own products only
- [x] Admin Portal — user management, plan editing, login link switching
- [x] Admin settings — maintenance mode, new badge threshold, business signups toggle
- [x] Maintenance mode — blocks non-admins with a branded screen
- [x] Auto-delete owned products + images when business account is deleted
- [ ] Fashn.ai virtual try-on integration
- [ ] Business analytics and order tracking
