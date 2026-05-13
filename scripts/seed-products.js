/**
 * Seed the products table in Supabase.
 *
 * 1. Run this SQL in your Supabase SQL editor first:
 *
 *    create table public.products (
 *      id text primary key,
 *      name text not null,
 *      category text not null,
 *      brand text not null,
 *      price integer not null,
 *      swatch text,
 *      han text,
 *      is_new boolean default false,
 *      created_at timestamptz default now()
 *    );
 *
 *    alter table public.products enable row level security;
 *    create policy "Public read" on public.products for select using (true);
 *
 * 2. Then run this script:
 *
 *    VITE_SUPABASE_URL=https://xxx.supabase.co SUPABASE_SERVICE_ROLE_KEY=your_key node scripts/seed-products.js
 *
 *    Or if you have a .env file:
 *    node --env-file=.env scripts/seed-products.js
 */

import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

const products = [
  { id: 'p01', name: 'Wool Overcoat',          category: 'Outerwear', brand: 'Maison K.',     price: 248, swatch: '#2a2622', han: '아우터', is_new: true  },
  { id: 'p02', name: 'Double-Breasted Coat',   category: 'Outerwear', brand: 'Studio Lore',   price: 312, swatch: '#1f1c19', han: '아우터', is_new: false },
  { id: 'p03', name: 'Trench Coat',            category: 'Outerwear', brand: 'Atelier No. 3', price: 295, swatch: '#c8a576', han: '아우터', is_new: true  },
  { id: 'p04', name: 'Cashmere Crewneck',      category: 'Knitwear',  brand: 'Studio Lore',   price: 168, swatch: '#c8a576', han: '니트',  is_new: false },
  { id: 'p05', name: 'Ribbed Turtleneck',      category: 'Knitwear',  brand: 'Maison K.',     price: 142, swatch: '#3a342d', han: '니트',  is_new: false },
  { id: 'p06', name: 'Merino Cardigan',        category: 'Knitwear',  brand: 'Fold & Co.',    price: 188, swatch: '#9c8f6f', han: '니트',  is_new: true  },
  { id: 'p07', name: 'Slip Dress',             category: 'Dresses',   brand: 'Atelier No. 3', price: 198, swatch: '#7a1f24', han: '드레스', is_new: false },
  { id: 'p08', name: 'Linen Midi Dress',       category: 'Dresses',   brand: 'Fold & Co.',    price: 224, swatch: '#9c8f6f', han: '드레스', is_new: true  },
  { id: 'p09', name: 'Wrap Dress',             category: 'Dresses',   brand: 'Studio Lore',   price: 176, swatch: '#5e171b', han: '드레스', is_new: false },
  { id: 'p10', name: 'Oxford Shirt',           category: 'Shirting',  brand: 'Fold & Co.',    price: 128, swatch: '#f0ead8', han: '셔츠',  is_new: false },
  { id: 'p11', name: 'Poplin Band Collar',     category: 'Shirting',  brand: 'Maison K.',     price: 112, swatch: '#e8e0cc', han: '셔츠',  is_new: true  },
  { id: 'p12', name: 'Linen Oversize Shirt',   category: 'Shirting',  brand: 'Atelier No. 3', price: 148, swatch: '#5b6a55', han: '셔츠',  is_new: false },
  { id: 'p13', name: 'Selvedge Jacket',        category: 'Denim',     brand: 'Studio Lore',   price: 188, swatch: '#5a7493', han: '데님',  is_new: false },
  { id: 'p14', name: 'Denim Trousers',         category: 'Denim',     brand: 'Fold & Co.',    price: 154, swatch: '#3d5a6e', han: '데님',  is_new: true  },
  { id: 'p15', name: 'Raw Hem Skirt',          category: 'Denim',     brand: 'Maison K.',     price: 132, swatch: '#1a1814', han: '데님',  is_new: false },
  { id: 'p16', name: 'Tailored Suit',          category: 'Suiting',   brand: 'Atelier No. 3', price: 428, swatch: '#3d3128', han: '수트',  is_new: false },
  { id: 'p17', name: 'Single-Breasted Blazer', category: 'Suiting',   brand: 'Studio Lore',   price: 268, swatch: '#251c15', han: '수트',  is_new: true  },
  { id: 'p18', name: 'Pleated Trousers',       category: 'Suiting',   brand: 'Fold & Co.',    price: 198, swatch: '#4a3e35', han: '수트',  is_new: false },
]

const { error } = await supabase
  .from('products')
  .upsert(products, { onConflict: 'id' })

if (error) {
  console.error('Seed failed:', error.message)
  process.exit(1)
}
console.log(`✓ Seeded ${products.length} products`)
