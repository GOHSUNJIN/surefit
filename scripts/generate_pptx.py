from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN

# ── Palette ─────────────────────────────────────────────────────────────────
DARK   = RGBColor(0x13, 0x11, 0x10)
DARK2  = RGBColor(0x28, 0x24, 0x22)
CREAM  = RGBColor(0xf7, 0xf4, 0xee)
CREAM2 = RGBColor(0xee, 0xea, 0xe2)
TERRA  = RGBColor(0xc4, 0x7c, 0x5a)
TERRA2 = RGBColor(0xa3, 0x60, 0x40)
WHITE  = RGBColor(0xff, 0xff, 0xff)
MUTED  = RGBColor(0x9a, 0x8d, 0x85)
GREEN  = RGBColor(0x5a, 0x9c, 0x6e)

prs = Presentation()
prs.slide_width  = Inches(13.33)
prs.slide_height = Inches(7.5)
BLANK = prs.slide_layouts[6]


# ── Helpers ──────────────────────────────────────────────────────────────────

def new_slide(bg=CREAM):
    sl = prs.slides.add_slide(BLANK)
    sl.background.fill.solid()
    sl.background.fill.fore_color.rgb = bg
    return sl


def txt(sl, text, x, y, w, h, size=20, color=DARK, bold=False,
        align=PP_ALIGN.LEFT, italic=False, font='Calibri'):
    tb = sl.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame
    tf.word_wrap = True
    lines = text.split('\n') if isinstance(text, str) else text
    for i, line in enumerate(lines):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.text = line
        p.alignment = align
        run = p.runs[0] if p.runs else p.add_run()
        run.font.size  = Pt(size)
        run.font.color.rgb = color
        run.font.bold  = bold
        run.font.italic = italic
        run.font.name  = font
    return tb


def rect(sl, x, y, w, h, color):
    sh = sl.shapes.add_shape(1, Inches(x), Inches(y), Inches(w), Inches(h))
    sh.fill.solid()
    sh.fill.fore_color.rgb = color
    sh.line.fill.background()
    return sh


def bullets(sl, items, x, y, w, h, size=18, color=DARK,
            char='›', line_gap=0.0):
    tb = sl.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame
    tf.word_wrap = True
    for i, item in enumerate(items):
        if isinstance(item, tuple):
            marker, body = item
        else:
            marker, body = char, item
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.text = f'{marker}  {body}'
        p.alignment = PP_ALIGN.LEFT
        run = p.runs[0] if p.runs else p.add_run()
        run.font.size  = Pt(size)
        run.font.color.rgb = color
        run.font.name  = 'Calibri'
    return tb


def accent_bar(sl, y=0.0, h=0.06):
    rect(sl, 0, y, 13.33, h, TERRA)


def divider(sl, y, color=CREAM2):
    rect(sl, 0.5, y, 12.33, 0.03, color)


def tag(sl, text, x, y):
    rect(sl, x, y, len(text) * 0.115 + 0.3, 0.35, TERRA)
    txt(sl, text, x + 0.12, y + 0.04, 3, 0.3,
        size=11, color=WHITE, bold=True, font='Calibri')


def slide_number(sl, n):
    txt(sl, str(n), 12.8, 7.1, 0.5, 0.35, size=10, color=MUTED,
        align=PP_ALIGN.RIGHT)


# ═══════════════════════════════════════════════════════════════════════════
# SLIDES
# ═══════════════════════════════════════════════════════════════════════════

# ── 1  TITLE ────────────────────────────────────────────────────────────────
sl = new_slide(DARK)
rect(sl, 0, 0, 13.33, 0.08, TERRA)
rect(sl, 0, 7.42, 13.33, 0.08, TERRA)
txt(sl, 'SUREFIT', 1.2, 1.6, 10, 1.6, size=88, color=WHITE,
    bold=True, align=PP_ALIGN.LEFT)
txt(sl, 'Virtual try-on for the way you actually shop.',
    1.2, 3.6, 9, 0.7, size=24, color=MUTED, align=PP_ALIGN.LEFT)
txt(sl, 'surefit-nine.vercel.app', 1.2, 6.7, 6, 0.4,
    size=13, color=TERRA, align=PP_ALIGN.LEFT)

# ── 2  THE PROBLEM ──────────────────────────────────────────────────────────
sl = new_slide(CREAM)
accent_bar(sl)
txt(sl, 'The problem with buying clothes online.',
    0.7, 0.5, 11, 0.8, size=32, color=DARK, bold=True)
divider(sl, 1.45)

stats = [
    ('~30%',  'of all online fashion orders are returned'),
    ('#1',    'reason for returns is wrong fit or wrong size'),
    ('$0',    'insight on whether a garment will fit before buying'),
]
for i, (num, label) in enumerate(stats):
    bx = 0.7 + i * 4.1
    rect(sl, bx, 1.7, 3.8, 2.4, DARK2)
    txt(sl, num, bx + 0.25, 1.95, 3.4, 1.0,
        size=48, color=TERRA, bold=True)
    txt(sl, label, bx + 0.25, 3.0, 3.3, 0.9,
        size=15, color=MUTED)

txt(sl, 'SureFit fixes this with a body twin and real fit scoring -- before the package arrives.',
    0.7, 4.4, 11.5, 0.6, size=18, color=DARK, italic=True)
slide_number(sl, 2)

# ── 3  WHAT IS SUREFIT ──────────────────────────────────────────────────────
sl = new_slide(CREAM)
accent_bar(sl)
tag(sl, 'OVERVIEW', 0.7, 0.5)
txt(sl, 'What is SureFit?', 0.7, 1.0, 10, 0.7,
    size=36, color=DARK, bold=True)
divider(sl, 1.85)

cols = [
    ('For Shoppers', [
        'Browse a curated fashion catalog',
        'Build a body twin in 90 seconds',
        'Get a fit score on every product',
        'See exact cm/inch ease breakdowns',
        'Cart, checkout, and order tracking',
    ]),
    ('For Sellers', [
        'Business portal for product listings',
        'Multi-colour variants with stock grids',
        'Size guide editor per product',
        'Revenue analytics and discount codes',
        'Order management and shipping updates',
    ]),
    ('For Admins', [
        'Full platform user management',
        'Broadcast emails to user segments',
        'Maintenance mode and settings',
        'Global discount codes',
        'Platform-wide analytics dashboard',
    ]),
]
for i, (title, items) in enumerate(cols):
    bx = 0.7 + i * 4.15
    txt(sl, title, bx, 2.05, 3.8, 0.45,
        size=15, color=TERRA, bold=True)
    bullets(sl, items, bx, 2.6, 3.8, 3.5,
            size=15, color=DARK, char='·')
slide_number(sl, 3)

# ── 4  HOW IT WORKS TODAY ───────────────────────────────────────────────────
sl = new_slide(DARK)
accent_bar(sl)
txt(sl, 'How it works today.', 0.7, 0.5, 10, 0.7,
    size=36, color=WHITE, bold=True)
divider(sl, 1.35, DARK2)

steps = [
    ('01', 'Build your\nbody twin',
     'Enter height, chest,\nwaist, hip once.\nTakes 90 seconds.'),
    ('02', 'Browse\nthe catalog',
     'Search, filter by\ncategory, size,\ncolour, and price.'),
    ('03', 'See your\nfit score',
     'Every product gets\na 0-100 score\nagainst your twin.'),
    ('04', 'Know your\nsize',
     'Recommended size\nwith plain-English\nreasoning shown.'),
    ('05', 'Buy with\nconfidence',
     'Cart, checkout,\norder tracking,\nprinted receipt.'),
]
arrow_y = 3.15
for i, (num, title, desc) in enumerate(steps):
    bx = 0.55 + i * 2.42
    rect(sl, bx, 1.6, 2.2, 3.5, DARK2)
    txt(sl, num, bx + 0.18, 1.75, 0.8, 0.45,
        size=13, color=TERRA, bold=True)
    txt(sl, title, bx + 0.18, 2.2, 2.0, 0.8,
        size=18, color=WHITE, bold=True)
    txt(sl, desc, bx + 0.18, 3.05, 1.95, 1.5,
        size=13, color=MUTED)
    if i < 4:
        txt(sl, '→', bx + 2.28, 2.9, 0.3, 0.4,
            size=20, color=TERRA, bold=True)
slide_number(sl, 4)

# ── 5  SECTION BREAK ────────────────────────────────────────────────────────
sl = new_slide(TERRA)
txt(sl, 'The Virtual\nTry-On System.', 1.2, 1.8, 10, 2.5,
    size=64, color=WHITE, bold=True)
txt(sl, 'A four-layer architecture - what\'s built, what\'s coming.',
    1.2, 4.8, 10, 0.6, size=20, color=RGBColor(0xf0, 0xd5, 0xc5))
slide_number(sl, 5)

# ── 6  THE 4 LAYERS ─────────────────────────────────────────────────────────
sl = new_slide(CREAM)
accent_bar(sl)
tag(sl, 'ARCHITECTURE', 0.7, 0.5)
txt(sl, 'Four layers. Each ships independently.',
    0.7, 1.0, 10, 0.65, size=32, color=DARK, bold=True)
divider(sl, 1.75)

layers = [
    ('01', 'Body Twin Validation',
     'Catch bad inputs before they corrupt scores.\nBounds checks + proportional sanity rules.',
     CREAM2),
    ('02', 'Fit Score Engine',
     'Garment-type-aware ease tables.\nOutputs 0-100 score + per-measurement breakdown.',
     CREAM2),
    ('03', 'Photo Measurement Extraction',
     'MediaPipe Pose -- runs in the browser, nothing uploaded.\nEstimates chest / waist / hip from a single photo.',
     CREAM2),
    ('04', 'Visual Try-On',
     'Fashn.ai API -- garment composited onto your photo.\nMember plan only. ~$0.02-0.05 per generation.',
     CREAM2),
]
for i, (num, title, desc, bg) in enumerate(layers):
    by = 2.0 + i * 1.25
    rect(sl, 0.7, by, 11.9, 1.1, bg)
    txt(sl, num, 1.0, by + 0.15, 0.9, 0.8,
        size=28, color=TERRA, bold=True)
    txt(sl, title, 2.1, by + 0.12, 4.5, 0.45,
        size=17, color=DARK, bold=True)
    txt(sl, desc, 2.1, by + 0.57, 10.2, 0.5,
        size=13, color=MUTED)
slide_number(sl, 6)

# ── 7  LAYER 1 VALIDATION ───────────────────────────────────────────────────
sl = new_slide(CREAM)
accent_bar(sl)
tag(sl, 'LAYER 1', 0.7, 0.5)
txt(sl, 'Body Twin Validation', 0.7, 1.0, 10, 0.65,
    size=32, color=DARK, bold=True)
txt(sl, 'Garbage in, garbage out. Before any measurement hits the database.',
    0.7, 1.7, 11, 0.45, size=16, color=MUTED, italic=True)
divider(sl, 2.25)

rect(sl, 0.7, 2.45, 5.7, 3.5, DARK)
txt(sl, 'Absolute bounds', 1.0, 2.65, 5.0, 0.4,
    size=14, color=TERRA, bold=True)
bounds = [
    'Height     100 - 250 cm',
    'Chest       60 - 200 cm',
    'Waist       40 - 180 cm',
    'Hip           60 - 200 cm',
]
bullets(sl, bounds, 1.0, 3.1, 5.1, 2.0,
        size=15, color=WHITE, char=' ')

rect(sl, 6.9, 2.45, 5.7, 3.5, DARK2)
txt(sl, 'Proportional checks', 7.2, 2.65, 5.0, 0.4,
    size=14, color=TERRA, bold=True)
checks = [
    'Waist must be less than chest',
    'Hip within reasonable range of chest',
    'Waist ÷ chest ratio between 0.55 - 1.0',
    'Chest > 120 cm in cm mode → likely inches',
]
bullets(sl, checks, 7.2, 3.1, 5.2, 2.5,
        size=14, color=WHITE, char='›')

txt(sl, 'Warnings are non-blocking -- shown as a nudge, not a hard stop.',
    0.7, 6.1, 11, 0.4, size=14, color=TERRA, italic=True)
slide_number(sl, 7)

# ── 8  LAYER 2 FIT SCORE ENGINE ─────────────────────────────────────────────
sl = new_slide(CREAM)
accent_bar(sl)
tag(sl, 'LAYER 2', 0.7, 0.5)
txt(sl, 'Fit Score Engine', 0.7, 1.0, 10, 0.65,
    size=32, color=DARK, bold=True)
txt(sl, 'Different garments need different ease -- a dress and a hoodie are not the same.',
    0.7, 1.7, 11, 0.4, size=16, color=MUTED, italic=True)
divider(sl, 2.2)

headers = ['Garment Type', 'Chest ease', 'Waist ease', 'Hip ease']
widths  = [3.2, 2.4, 2.4, 2.4]
xs      = [0.7, 3.9, 6.3, 8.7]
rect(sl, 0.7, 2.4, 10.7, 0.45, TERRA)
for hdr, wx, ww in zip(headers, xs, widths):
    txt(sl, hdr, wx + 0.1, 2.45, ww, 0.38,
        size=13, color=WHITE, bold=True)

rows = [
    ('Fitted dress',  '+2 to +6 cm',  '+2 to +4 cm',  '+4 to +8 cm'),
    ('Casual top',    '+8 to +14 cm', 'flexible',      '+6 to +12 cm'),
    ('Oversized',     '+16 to +28 cm','flexible',      'flexible'),
    ('Trousers',      'flexible',     '+2 to +6 cm',   '+4 to +10 cm'),
    ('Outerwear',     '+12 to +20 cm','flexible',       'flexible'),
]
for r, row in enumerate(rows):
    bg = CREAM2 if r % 2 == 0 else CREAM
    rect(sl, 0.7, 2.85 + r * 0.52, 10.7, 0.52, bg)
    for cell, wx, ww in zip(row, xs, widths):
        txt(sl, cell, wx + 0.1, 2.9 + r * 0.52, ww, 0.42,
            size=13, color=DARK)

txt(sl, 'Output: score (0-100) + per-measurement label (Ideal / Slightly snug / Too tight) + verdict',
    0.7, 5.65, 11.5, 0.4, size=13, color=TERRA)
slide_number(sl, 8)

# ── 9  LAYER 3 PHOTO EXTRACTION ─────────────────────────────────────────────
sl = new_slide(DARK)
accent_bar(sl)
tag(sl, 'LAYER 3', 0.7, 0.5)
txt(sl, 'Photo Measurement Extraction', 0.7, 1.0, 11, 0.65,
    size=32, color=WHITE, bold=True)
txt(sl, 'No API key. No upload. Runs entirely in the browser.',
    0.7, 1.7, 10, 0.4, size=16, color=MUTED, italic=True)
divider(sl, 2.2, DARK2)

steps = [
    ('Upload photo\n+ enter height', 'Height is the\nscale reference'),
    ('MediaPipe Pose\ndetects landmarks', '~33 body points\nin real-time'),
    ('Pixel distances\ncalculated', 'Relative to\ntotal body height'),
    ('Measurements\nestimated', 'Chest · waist · hip\n±3-6 cm accuracy'),
    ('Form pre-filled\nfor review', 'User corrects\nbefore saving'),
]
for i, (title, sub) in enumerate(steps):
    bx = 0.7 + i * 2.42
    rect(sl, bx, 2.45, 2.15, 2.8, DARK2)
    txt(sl, str(i + 1), bx + 0.18, 2.6, 0.5, 0.45,
        size=13, color=TERRA, bold=True)
    txt(sl, title, bx + 0.18, 3.0, 1.9, 0.9,
        size=15, color=WHITE, bold=True)
    txt(sl, sub, bx + 0.18, 3.95, 1.9, 0.9,
        size=13, color=MUTED)
    if i < 4:
        txt(sl, '→', bx + 2.23, 3.55, 0.3, 0.4,
            size=18, color=TERRA, bold=True)

rect(sl, 0.7, 5.5, 11.9, 0.65, RGBColor(0x2a, 0x35, 0x2a))
txt(sl, '🔒  Privacy: the photo never leaves the device. WebAssembly runs MediaPipe locally with zero server calls.',
    1.0, 5.58, 11.2, 0.45, size=13, color=GREEN)
slide_number(sl, 9)

# ── 10  LAYER 4 VISUAL TRY-ON ───────────────────────────────────────────────
sl = new_slide(CREAM)
accent_bar(sl)
tag(sl, 'LAYER 4', 0.7, 0.5)
txt(sl, 'Visual Try-On', 0.7, 1.0, 10, 0.65,
    size=36, color=DARK, bold=True)
txt(sl, 'Member plan only. See the garment on your actual body.',
    0.7, 1.7, 10, 0.4, size=16, color=MUTED, italic=True)
divider(sl, 2.2)

flow = [
    'Shopper taps  "Try on"  on product page',
    'Uploads (or reuses) a photo of themselves',
    'SureFit sends photo + product image → Fashn.ai API',
    'Fashn.ai returns composited image (garment on body)',
    'Result shown with before / after split toggle',
    'Result cached for 30 days -- no re-generation cost',
]
bullets(sl, flow, 0.7, 2.45, 7.0, 4.0, size=17, color=DARK, char='→')

rect(sl, 8.3, 2.45, 4.3, 4.3, DARK)
txt(sl, 'Cost per try-on', 8.6, 2.65, 3.7, 0.4,
    size=13, color=TERRA, bold=True)
txt(sl, '$0.02\n- $0.05', 8.6, 3.1, 3.7, 1.5,
    size=40, color=WHITE, bold=True)
txt(sl, 'via Fashn.ai API', 8.6, 4.55, 3.7, 0.4,
    size=13, color=MUTED)
divider(sl, 5.1, DARK2)
txt(sl, 'Free users see a blurred preview + upgrade prompt.',
    8.6, 5.25, 3.7, 0.8, size=12, color=MUTED)
slide_number(sl, 10)

# ── 11  ACCURACY IMPROVEMENTS ───────────────────────────────────────────────
sl = new_slide(CREAM)
accent_bar(sl)
tag(sl, 'ACCURACY', 0.7, 0.5)
txt(sl, 'Five things that make scores meaningfully more correct.',
    0.7, 1.0, 11.5, 0.65, size=30, color=DARK, bold=True)
divider(sl, 1.75)

improvements = [
    ('Fit Preference Profile',
     'Relaxed / Regular / Fitted slider shifts ease ranges for every product -- same measurements, different scores.'),
    ('Fabric Type Factor',
     'Stretch fabrics forgive. Woven fabrics do not. A jersey dress and a denim jacket score differently at identical measurements.'),
    ('Two-Photo Body Scan',
     'Front photo gives width. Side photo gives depth. Width × depth = circumference. Accuracy improves from ±5 cm to ±2 cm.'),
    ('Brand Calibration',
     'If 70%+ of buyers say a brand runs small, scores auto-adjust for everyone. Badge shown: "This brand runs small."'),
    ('Post-Purchase Feedback Loop',
     'After delivery: "How did it fit?" Five options. Answers calibrate future scores for that user and that brand.'),
]
for i, (title, desc) in enumerate(improvements):
    by = 2.0 + i * 1.02
    rect(sl, 0.7, by, 0.45, 0.82, TERRA)
    txt(sl, str(i + 1), 0.78, by + 0.15, 0.35, 0.5,
        size=15, color=WHITE, bold=True)
    txt(sl, title, 1.35, by + 0.05, 3.5, 0.38,
        size=14, color=DARK, bold=True)
    txt(sl, desc, 1.35, by + 0.45, 11.1, 0.45,
        size=13, color=MUTED)
slide_number(sl, 11)

# ── 12  WOW FACTOR ──────────────────────────────────────────────────────────
sl = new_slide(DARK)
accent_bar(sl)
tag(sl, 'WOW FACTOR', 0.7, 0.5)
txt(sl, 'Features that make shoppers tell other people.',
    0.7, 1.0, 11, 0.65, size=30, color=WHITE, bold=True)
divider(sl, 1.75, DARK2)

features = [
    ('AR Live Camera',
     'Point your phone at yourself and see the garment in real-time. Like a Snapchat filter, but for clothes.',
     'No extra API cost · members only'),
    ('"Shoppers Like You"',
     '"14 shoppers with your measurements bought M -- 12 kept it." Real purchase data from similar body types.',
     'Builds trust beyond a score'),
    ('Before / After Split',
     'Swipe between the original product photo and the try-on. Simple to build, viscerally satisfying.',
     'Low effort, high impact'),
    ('Size Comparison Toggle',
     '"M vs L for you" -- ease breakdown side by side so the decision is obvious.',
     'Eliminates size anxiety'),
    ('Fit Forecast',
     '"This fits comfortably if your waist increases up to 4 cm." Calculated from ease values already in the engine.',
     'Zero extra data needed'),
    ('Social Sharing',
     'One-tap export of the try-on image with SureFit watermark. Every share is organic reach.',
     'Zero ad spend'),
]
col_w = 6.15
for i, (title, desc, note) in enumerate(features):
    col = i % 2
    row = i // 2
    bx = 0.7 + col * 6.4
    by = 2.0 + row * 1.72
    rect(sl, bx, by, col_w, 1.55, DARK2)
    txt(sl, title, bx + 0.2, by + 0.1, 5.5, 0.38,
        size=14, color=TERRA, bold=True)
    txt(sl, desc, bx + 0.2, by + 0.5, 5.7, 0.65,
        size=13, color=WHITE)
    txt(sl, note, bx + 0.2, by + 1.2, 5.7, 0.3,
        size=11, color=MUTED, italic=True)
slide_number(sl, 12)

# ── 13  FREE vs MEMBER ──────────────────────────────────────────────────────
sl = new_slide(CREAM)
accent_bar(sl)
tag(sl, 'PRICING STRATEGY', 0.7, 0.5)
txt(sl, 'Free vs Member', 0.7, 1.0, 10, 0.65,
    size=36, color=DARK, bold=True)
divider(sl, 1.75)

rect(sl, 0.7, 1.95, 5.8, 5.0, DARK)
txt(sl, 'FREE', 1.1, 2.15, 5.0, 0.55,
    size=22, color=MUTED, bold=True)
txt(sl, 'The "know" experience', 1.1, 2.65, 5.0, 0.4,
    size=14, color=MUTED, italic=True)
free_items = [
    'Full catalog, cart, checkout',
    'Fit score (0-100) on every product',
    'Size recommendation with reasoning',
    'Per-measurement ease breakdown',
    '1 body twin profile',
    'Save up to 10 items',
    'Full order tracking',
]
bullets(sl, free_items, 1.1, 3.15, 5.2, 3.5,
        size=14, color=WHITE, char='✓')

rect(sl, 6.83, 1.95, 5.8, 5.0, TERRA)
txt(sl, 'MEMBER', 7.2, 2.15, 5.0, 0.55,
    size=22, color=WHITE, bold=True)
txt(sl, 'The "see" experience', 7.2, 2.65, 5.0, 0.4,
    size=14, color=RGBColor(0xf0, 0xd5, 0xc5), italic=True)
member_items = [
    'Everything in free, plus:',
    'Visual try-on overlay (Fashn.ai)',
    'AR live camera overlay',
    'Before / after split view',
    'Outfit builder',
    'Multiple body twin profiles',
    'Unlimited saved items',
]
bullets(sl, member_items, 7.2, 3.15, 5.3, 3.5,
        size=14, color=WHITE, char='✓')

txt(sl, 'The fit score stays free -- it\'s the reason users come back. The visual try-on is what makes them pay.',
    0.7, 7.05, 11.9, 0.38, size=13, color=TERRA, italic=True)
slide_number(sl, 13)

# ── 14  DATA FLYWHEEL ───────────────────────────────────────────────────────
sl = new_slide(DARK)
accent_bar(sl)
tag(sl, 'LONG-TERM MOAT', 0.7, 0.5)
txt(sl, 'The Data Flywheel.', 0.7, 1.0, 10, 0.65,
    size=36, color=WHITE, bold=True)
txt(sl, 'A competitor can copy the features. They cannot copy the accumulated fit data.',
    0.7, 1.7, 11.5, 0.4, size=16, color=MUTED, italic=True)
divider(sl, 2.2, DARK2)

nodes = [
    (6.0,  2.6,  'User buys\nsomething'),
    (9.8,  3.8,  'Delivery\nconfirmed'),
    (8.8,  5.8,  '"How did\nit fit?"'),
    (4.5,  6.5,  'Brand\ncalibration'),
    (2.2,  5.8,  'User\ncalibration'),
    (1.5,  3.8,  'Better scores\nfor everyone'),
    (3.5,  2.6,  'More trust\n→ more buys'),
]
for (nx, ny, label) in nodes:
    rect(sl, nx - 0.85, ny - 0.1, 1.7, 0.85, DARK2)
    txt(sl, label, nx - 0.75, ny - 0.05, 1.6, 0.75,
        size=12, color=WHITE, align=PP_ALIGN.CENTER)

arrows = [(6.9, 3.1), (9.5, 4.6), (7.8, 6.3),
          (5.7, 6.8), (3.0, 6.3), (1.7, 4.6), (2.8, 3.1)]
for (ax, ay) in arrows:
    txt(sl, '→', ax, ay, 0.4, 0.4, size=16, color=TERRA, bold=True)

txt(sl, 'Every purchase · every "how did it fit?" · every correction makes the next score better for everyone.',
    0.7, 7.0, 11.9, 0.4, size=13, color=MUTED, italic=True)
slide_number(sl, 14)

# ── 15  INTEGRATION ROADMAP ─────────────────────────────────────────────────
sl = new_slide(CREAM)
accent_bar(sl)
tag(sl, 'INTEGRATION', 0.7, 0.5)
txt(sl, 'Eight steps. Same codebase. No framework changes.',
    0.7, 1.0, 11, 0.65, size=30, color=DARK, bold=True)
divider(sl, 1.75)

steps = [
    ('01', 'src/lib/fitScore.js',
     'New file -- core scoring engine. Replaces computeFitSize() in ProductPage.'),
    ('02', 'Supabase schema',
     'products.garment_type · body_twins.fit_preference · tryon_results table'),
    ('03', 'src/pages/ProductPage.jsx',
     'Use real score + ease breakdown + size comparison toggle.'),
    ('04', 'src/components/BodyTwinModal.jsx',
     'Add validation layer + "Fill from photo" button (MediaPipe).'),
    ('05', 'src/components/TryOn.jsx',
     'Connect to real body twin prop -- remove hardcoded measurements.'),
    ('06', 'api/tryon.js',
     'New serverless function -- Fashn.ai wrapper with 30-day result caching.'),
    ('07', 'src/components/TryOnModal.jsx',
     'New component -- full try-on flow with member gate and blurred free preview.'),
    ('08', 'ProductPage.jsx (again)',
     'Add "Try on →" CTA button next to "Add to cart". Gated by plan === member.'),
]
col_items = [steps[:4], steps[4:]]
for col, items in enumerate(col_items):
    bx = 0.7 + col * 6.4
    for r, (num, file, desc) in enumerate(items):
        by = 2.0 + r * 1.28
        rect(sl, bx, by, 0.5, 1.1, TERRA)
        txt(sl, num, bx + 0.08, by + 0.3, 0.4, 0.5,
            size=13, color=WHITE, bold=True)
        txt(sl, file, bx + 0.7, by + 0.1, 5.3, 0.38,
            size=13, color=DARK, bold=True, font='Courier New')
        txt(sl, desc, bx + 0.7, by + 0.52, 5.3, 0.55,
            size=12, color=MUTED)
slide_number(sl, 15)

# ── 16  BUILD PHASES ────────────────────────────────────────────────────────
sl = new_slide(CREAM)
accent_bar(sl)
tag(sl, 'PHASES', 0.7, 0.5)
txt(sl, 'What ships in each phase.', 0.7, 1.0, 10, 0.65,
    size=32, color=DARK, bold=True)
divider(sl, 1.75)

phases = [
    ('PHASE 1', 'No external dependencies', DARK, [
        'Fit score engine v2 (ease tables)',
        'Body twin input validation',
        'Fit preference profile',
        'Fabric type factor',
        'Size comparison toggle (M vs L)',
    ]),
    ('PHASE 2', 'Free tools only', DARK2, [
        'Photo measurement extraction (MediaPipe)',
        'Two-photo body scan',
        'Size comparison to past purchases',
        'Fit forecast per garment',
        'Similar fit products discovery',
    ]),
    ('PHASE 3', 'Requires Fashn.ai API key', TERRA2, [
        'Visual try-on overlay',
        'Before / after split view',
        'Social sharing of try-ons',
        '"Shoppers like you" social proof',
        'Post-purchase feedback loop',
    ]),
]
for i, (phase, note, bg, items) in enumerate(phases):
    bx = 0.7 + i * 4.15
    rect(sl, bx, 2.0, 3.9, 0.7, bg)
    txt(sl, phase, bx + 0.2, 2.1, 3.5, 0.38,
        size=17, color=WHITE, bold=True)
    txt(sl, note, bx + 0.2, 2.48, 3.5, 0.22,
        size=11, color=MUTED if bg == DARK else RGBColor(0xf0, 0xd5, 0xc5))
    bullets(sl, items, bx + 0.1, 2.85, 3.7, 3.8,
            size=14, color=DARK, char='·')

txt(sl, 'Phase 3+ and Later: AR live camera overlay · Return risk score · Brand calibration · Outfit builder',
    0.7, 6.95, 11.9, 0.42, size=12, color=MUTED, italic=True)
slide_number(sl, 16)

# ── 17  CLOSE ───────────────────────────────────────────────────────────────
sl = new_slide(DARK)
rect(sl, 0, 0, 13.33, 0.08, TERRA)
rect(sl, 0, 7.42, 13.33, 0.08, TERRA)
txt(sl, 'Built by\n@GOHSUNJIN', 1.2, 1.6, 9, 2.2,
    size=56, color=WHITE, bold=True)
txt(sl, 'Questions? Open a GitHub issue or reach out directly.',
    1.2, 4.1, 9, 0.6, size=20, color=MUTED)
txt(sl, 'surefit-nine.vercel.app', 1.2, 5.2, 7, 0.5,
    size=18, color=TERRA)
txt(sl, 'github.com/GOHSUNJIN/surefit', 1.2, 5.75, 7, 0.4,
    size=14, color=MUTED)
slide_number(sl, 17)


# ── Save ────────────────────────────────────────────────────────────────────
out = r'C:\Users\Lenovo\Desktop\DeepFake\SureFit_Presentation.pptx'
prs.save(out)
print(f'Saved: {out}')
