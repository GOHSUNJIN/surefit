/**
 * Seed the products table in Supabase.
 *
 * 1. Run this SQL in your Supabase SQL editor first (initial table):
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
 *      description text,
 *      garment_image_url text,
 *      sizes text[] default array['XS','S','M','L','XL'],
 *      gender text default 'unisex',
 *      tags text[] default array[]::text[],
 *      created_at timestamptz default now()
 *    );
 *
 *    alter table public.products enable row level security;
 *    create policy "Public read" on public.products for select using (true);
 *
 * 2. If the table already exists, run this migration:
 *
 *    alter table public.products
 *      add column if not exists description text,
 *      add column if not exists garment_image_url text,
 *      add column if not exists sizes text[] default array['XS','S','M','L','XL'],
 *      add column if not exists gender text default 'unisex',
 *      add column if not exists tags text[] default array[]::text[];
 *
 * 3. Then run this script:
 *    node --env-file=.env.local scripts/seed-products.js
 */

import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

const products = [
  {
    id: 'p01', name: 'Wool Overcoat', category: 'Outerwear', brand: 'Maison K.',
    price: 248, swatch: '#2a2622', han: '아우터', is_new: true,
    gender: 'unisex', sizes: ['XS','S','M','L','XL'],
    tags: ['wool', 'overcoat', 'outerwear', 'winter'],
    description: 'A refined outer layer built for transitional weather. Crafted in a mid-weight wool blend with a clean, unstructured shoulder. The kind of coat that earns its place across every occasion.',
  },
  {
    id: 'p02', name: 'Double-Breasted Coat', category: 'Outerwear', brand: 'Studio Lore',
    price: 312, swatch: '#1f1c19', han: '아우터', is_new: false,
    gender: 'unisex', sizes: ['S','M','L','XL'],
    tags: ['double-breasted', 'coat', 'outerwear', 'formal'],
    description: 'Structured double-breasted silhouette in a heavy twill. Six-button front, wide lapels, and a relaxed back vent. Pairs equally well with tailoring or denim.',
  },
  {
    id: 'p03', name: 'Trench Coat', category: 'Outerwear', brand: 'Atelier No. 3',
    price: 295, swatch: '#c8a576', han: '아우터', is_new: true,
    gender: 'unisex', sizes: ['XS','S','M','L','XL'],
    tags: ['trench', 'coat', 'outerwear', 'classic'],
    description: 'A modern take on the classic trench. Lightweight cotton gabardine with storm flap and adjustable belt. Oversized through the shoulder for a contemporary drape.',
  },
  {
    id: 'p04', name: 'Cashmere Crewneck', category: 'Knitwear', brand: 'Studio Lore',
    price: 168, swatch: '#c8a576', han: '니트', is_new: false,
    gender: 'unisex', sizes: ['XS','S','M','L','XL'],
    tags: ['cashmere', 'knit', 'crewneck', 'luxury'],
    description: 'Pure Grade-A cashmere in a mid-gauge construction. Relaxed fit with dropped shoulders. The softest thing you will put on this season.',
  },
  {
    id: 'p05', name: 'Ribbed Turtleneck', category: 'Knitwear', brand: 'Maison K.',
    price: 142, swatch: '#3a342d', han: '니트', is_new: false,
    gender: 'unisex', sizes: ['XS','S','M','L'],
    tags: ['ribbed', 'turtleneck', 'knit', 'winter'],
    description: 'Fine-gauge wool-blend turtleneck in a close rib. Slim through the body with a long hem designed to be worn tucked or untucked.',
  },
  {
    id: 'p06', name: 'Merino Cardigan', category: 'Knitwear', brand: 'Fold & Co.',
    price: 188, swatch: '#9c8f6f', han: '니트', is_new: true,
    gender: 'unisex', sizes: ['XS','S','M','L','XL'],
    tags: ['merino', 'cardigan', 'knit', 'layering'],
    description: 'Open-front merino cardigan with a relaxed, oversized body. Seam pockets and a clean hemline. Designed for layering across all seasons.',
  },
  {
    id: 'p07', name: 'Slip Dress', category: 'Dresses', brand: 'Atelier No. 3',
    price: 198, swatch: '#7a1f24', han: '드레스', is_new: false,
    gender: 'women', sizes: ['XS','S','M','L'],
    tags: ['slip', 'dress', 'silk', 'evening'],
    description: 'Bias-cut slip dress in a heavyweight satin. Adjustable spaghetti straps, a soft V-neckline, and a midi length. Equally dressed up or down.',
  },
  {
    id: 'p08', name: 'Linen Midi Dress', category: 'Dresses', brand: 'Fold & Co.',
    price: 224, swatch: '#9c8f6f', han: '드레스', is_new: true,
    gender: 'women', sizes: ['XS','S','M','L','XL'],
    tags: ['linen', 'midi', 'dress', 'summer'],
    description: 'Relaxed midi silhouette in a washed Belgian linen. Wide straps, a square neckline, and side pockets. The off-duty uniform.',
  },
  {
    id: 'p09', name: 'Wrap Dress', category: 'Dresses', brand: 'Studio Lore',
    price: 176, swatch: '#5e171b', han: '드레스', is_new: false,
    gender: 'women', sizes: ['XS','S','M','L'],
    tags: ['wrap', 'dress', 'versatile'],
    description: 'Classic wrap silhouette in a fluid crepe. Adjustable tie closure and a midi hem that moves well. One of those rare pieces that flatters every body.',
  },
  {
    id: 'p10', name: 'Oxford Shirt', category: 'Shirting', brand: 'Fold & Co.',
    price: 128, swatch: '#f0ead8', han: '셔츠', is_new: false,
    gender: 'unisex', sizes: ['XS','S','M','L','XL'],
    tags: ['oxford', 'shirt', 'cotton', 'classic'],
    description: 'Precision-cut Oxford in a 100% cotton twill. Button-down collar, curved hem, and a slightly relaxed body. The most-reached-for piece in the wardrobe.',
  },
  {
    id: 'p11', name: 'Poplin Band Collar', category: 'Shirting', brand: 'Maison K.',
    price: 112, swatch: '#e8e0cc', han: '셔츠', is_new: true,
    gender: 'unisex', sizes: ['XS','S','M','L','XL'],
    tags: ['poplin', 'band collar', 'shirt', 'minimal'],
    description: 'Lightweight cotton poplin with a clean band collar and a relaxed, boxy cut. Wears well pressed or naturally rumpled.',
  },
  {
    id: 'p12', name: 'Linen Oversize Shirt', category: 'Shirting', brand: 'Atelier No. 3',
    price: 148, swatch: '#5b6a55', han: '셔츠', is_new: false,
    gender: 'unisex', sizes: ['S','M','L','XL'],
    tags: ['linen', 'oversize', 'shirt', 'summer'],
    description: 'Oversized linen shirt in a washed, lived-in finish. Drop-shoulder construction with a long hem for wearing open or buttoned as a layer.',
  },
  {
    id: 'p13', name: 'Selvedge Jacket', category: 'Denim', brand: 'Studio Lore',
    price: 188, swatch: '#5a7493', han: '데님', is_new: false,
    gender: 'unisex', sizes: ['XS','S','M','L','XL'],
    tags: ['selvedge', 'denim', 'jacket', 'indigo'],
    description: 'Japanese selvedge denim jacket with a classic type-3 silhouette. Raw hem, copper rivets, and a sanforized construction that fades beautifully over time.',
  },
  {
    id: 'p14', name: 'Denim Trousers', category: 'Denim', brand: 'Fold & Co.',
    price: 154, swatch: '#3d5a6e', han: '데님', is_new: true,
    gender: 'unisex', sizes: ['XS','S','M','L','XL'],
    tags: ['denim', 'trousers', 'straight leg'],
    description: 'Straight-leg denim trousers in a mid-weight cotton twill. High rise, clean front, and a slightly cropped length. Built to outlast the trend cycle.',
  },
  {
    id: 'p15', name: 'Raw Hem Skirt', category: 'Denim', brand: 'Maison K.',
    price: 132, swatch: '#1a1814', han: '데님', is_new: false,
    gender: 'women', sizes: ['XS','S','M','L'],
    tags: ['denim', 'skirt', 'raw hem', 'midi'],
    description: 'Midi denim skirt with a raw, frayed hem and a front slit. Dark indigo wash in a rigid, non-stretch twill. Pairs with everything, justifies nothing.',
  },
  {
    id: 'p16', name: 'Tailored Suit', category: 'Suiting', brand: 'Atelier No. 3',
    price: 428, swatch: '#3d3128', han: '수트', is_new: false,
    gender: 'unisex', sizes: ['XS','S','M','L','XL'],
    tags: ['suit', 'tailored', 'formal', 'wool'],
    description: 'Two-piece wool suit tailored for modern proportions — slim through the chest, relaxed through the leg. Fully canvassed construction with a notch lapel. A wardrobe investment.',
  },
  {
    id: 'p17', name: 'Single-Breasted Blazer', category: 'Suiting', brand: 'Studio Lore',
    price: 268, swatch: '#251c15', han: '수트', is_new: true,
    gender: 'unisex', sizes: ['XS','S','M','L','XL'],
    tags: ['blazer', 'single-breasted', 'suiting', 'versatile'],
    description: 'Clean single-breasted blazer in a hopsack weave. Unlined for ease of movement, with patch pockets and a slightly relaxed shoulder. Substantial enough for occasion, easy enough for daily wear.',
  },
  {
    id: 'p18', name: 'Pleated Trousers', category: 'Suiting', brand: 'Fold & Co.',
    price: 198, swatch: '#4a3e35', han: '수트', is_new: false,
    gender: 'unisex', sizes: ['XS','S','M','L','XL'],
    tags: ['pleated', 'trousers', 'suiting', 'formal'],
    description: 'Double-pleated trousers in a mid-weight wool blend. High rise with a wide, tapered leg. Press crease and side adjusters included. Wear with or without the blazer.',
  },
]

const { error } = await supabase
  .from('products')
  .upsert(products, { onConflict: 'id' })

if (error) {
  console.error('Seed failed:', error.message)
  process.exit(1)
}
console.log(`✓ Seeded ${products.length} products`)
