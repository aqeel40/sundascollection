import type { CustomPage, Product, StoreCategory } from '../types.ts';

export const HERO_EDITORIAL_IMAGE = '/src/assets/images/hd_blazer_studio_1796034327063.jpg';
export const HANDBAG_IMAGE = '/src/assets/images/hd_handbag_studio_1796034328702.jpg';
export const SNEAKERS_IMAGE = '/src/assets/images/hd_sneakers_studio_1796034328202.jpg';
export const MENSWEAR_IMAGE = '/src/assets/images/hd_menswear_studio_1796034330391.jpg';
export const KNIT_LOOK_IMAGE = '/src/assets/images/hd_knitwear_studio_1796034328528.jpg';
export const ACCESSORIES_IMAGE = '/src/assets/images/hd_accessories_studio_1796034330995.jpg';

export const SILK_DRESS_IMAGE = '/src/assets/images/product_silk_dress_1796113441875.jpg';
export const CASHMERE_TRENCH_IMAGE = '/src/assets/images/product_cashmere_trench_1796113442697.jpg';
export const EVENING_CLUTCH_IMAGE = '/src/assets/images/product_evening_clutch_1796113443323.jpg';
export const SUEDE_LOAFERS_IMAGE = '/src/assets/images/product_suede_loafers_1796113443951.jpg';

export const ABAYA_KAFTAN_IMAGE = '/src/assets/images/abaya_kaftan_studio_1796120691828.jpg';
export const BRIDAL_FESTIVE_IMAGE = '/src/assets/images/bridal_festive_studio_1796120691533.jpg';
export const JEWELRY_STUDIO_IMAGE = '/src/assets/images/jewelry_studio_1796120691428.jpg';
export const FRAGRANCE_BEAUTY_IMAGE = '/src/assets/images/fragrance_beauty_studio_1796120691253.jpg';
export const HERO_BRIDAL_COUTURE_IMAGE = '/src/assets/images/hero_bridal_couture_1796183879518.jpg';
export const HERO_LUXURY_ABAYA_IMAGE = '/src/assets/images/hero_luxury_abaya_1796183879360.jpg';
export const ELECTRONICS_HEADPHONES_IMAGE = '/src/assets/images/electronics_headphones_studio_1796184961839.jpg';
export const ELECTRONICS_SMARTWATCH_IMAGE = '/src/assets/images/electronics_smartwatch_studio_1796184962569.jpg';

export const LEGACY_BLAZER_IMAGE = '/src/assets/images/hero_editorial_blazer_1796024723748.jpg';
export const LEGACY_HANDBAG_IMAGE = '/src/assets/images/product_signature_handbag_1796024724604.jpg';
export const LEGACY_SNEAKERS_IMAGE = '/src/assets/images/product_classic_sneakers_1796024724468.jpg';
export const LEGACY_KNIT_IMAGE = '/src/assets/images/product_knit_dress_look_1796024725713.jpg';
export const LEGACY_MENSWEAR_IMAGE = '/src/assets/images/category_menswear_editorial_1796024724951.jpg';
export const LEGACY_ACCESSORIES_IMAGE = '/src/assets/images/category_accessories_flatlay_1796024725668.jpg';

export const PRODUCTS: Product[] = [
  {
    id: 'tailored-blazer',
    title: 'Tailored Blazer',
    category: 'Women',
    subCategory: 'Blazers',
    price: 129,
    originalPrice: 165,
    offerBadge: '22% OFF',
    rating: 4.8,
    reviewsCount: 124,
    badge: 'New',
    isFeatured: true,
    isNewIn: true,
    description:
      'A modern essential. This tailored blazer is designed with a flattering silhouette, premium breathable wool-linen fabric, and timeless details for effortless sophistication.',
    details: [
      '72% Italian virgin wool, 28% Belgian flax linen',
      'Relaxed double-vented tailoring with horn button closure',
      'Full silk-viscose interior lining with internal pocket',
      'Dry clean recommended to preserve lapel drape',
    ],
    deliveryInfo:
      'Complimentary standard delivery on orders over $100 (3-5 business days). Free 30-day atelier returns and exchanges.',
    colors: [
      { name: 'Ivory', hex: '#EBE3D5', image: HERO_EDITORIAL_IMAGE, galleryIndex: 0 },
      { name: 'Warm Sand', hex: '#B99A7B', image: CASHMERE_TRENCH_IMAGE, galleryIndex: 1 },
      { name: 'Obsidian', hex: '#1C1917', image: MENSWEAR_IMAGE, galleryIndex: 2 },
      { name: 'Blush Stone', hex: '#DFCFC5', image: KNIT_LOOK_IMAGE, galleryIndex: 3 },
    ],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    image: HERO_EDITORIAL_IMAGE,
    gallery: [
      { url: HERO_EDITORIAL_IMAGE, objectPosition: '50% 18%', label: 'Ivory — Editorial Front', colorName: 'Ivory' },
      { url: CASHMERE_TRENCH_IMAGE, objectPosition: '50% 25%', label: 'Warm Sand — Tailored Drape', colorName: 'Warm Sand' },
      { url: MENSWEAR_IMAGE, objectPosition: '50% 22%', label: 'Obsidian — Evening Cut', colorName: 'Obsidian' },
      { url: KNIT_LOOK_IMAGE, objectPosition: '50% 22%', label: 'Blush Stone — Styled Look', colorName: 'Blush Stone' },
      { url: HANDBAG_IMAGE, objectPosition: '50% 50%', label: 'Paired Accessories' },
    ],
  },
  {
    id: 'signature-handbag',
    title: 'Signature Handbag',
    category: 'Bags',
    subCategory: 'Bags',
    price: 149,
    originalPrice: 179,
    offerBadge: 'Limited Offer',
    rating: 4.9,
    reviewsCount: 98,
    badge: 'Bestseller',
    isFeatured: true,
    isTrending: true,
    description:
      'Structured architectural top-handle bag crafted in smooth full-grain calfskin with brushed gold padlock hardware and detachable crossbody strap.',
    details: [
      '100% Italian full-grain box calfskin leather',
      'Custom brushed brass turn-lock hardware',
      'Suede-lined dual interior compartments with zip pocket',
      'Dimensions: 24cm W × 18cm H × 10cm D',
    ],
    deliveryInfo:
      'Delivered in our signature linen dust bag and archival box. Complimentary shipping on orders over $100.',
    colors: [
      { name: 'Black', hex: '#1C1917', image: HANDBAG_IMAGE, galleryIndex: 0 },
      { name: 'Ivory Gold', hex: '#EFE7D8', image: EVENING_CLUTCH_IMAGE, galleryIndex: 1 },
      { name: 'Warm Taupe', hex: '#B49A82', image: LEGACY_HANDBAG_IMAGE, galleryIndex: 2 },
    ],
    sizes: ['One Size'],
    image: HANDBAG_IMAGE,
    gallery: [
      { url: HANDBAG_IMAGE, objectPosition: '50% 50%', label: 'Black — Studio Front', colorName: 'Black' },
      { url: EVENING_CLUTCH_IMAGE, objectPosition: '50% 50%', label: 'Ivory Gold — Quilted Edition', colorName: 'Ivory Gold' },
      { url: LEGACY_HANDBAG_IMAGE, objectPosition: '50% 50%', label: 'Warm Taupe — Profile View', colorName: 'Warm Taupe' },
      { url: ACCESSORIES_IMAGE, objectPosition: '50% 50%', label: 'Brushed Brass Hardware' },
    ],
  },
  {
    id: 'classic-sneakers',
    title: 'Classic Sneakers',
    category: 'Shoes',
    subCategory: 'Shoes',
    price: 89,
    originalPrice: 115,
    offerBadge: '23% OFF',
    rating: 4.7,
    reviewsCount: 215,
    badge: 'Seasonal Sale',
    isFeatured: true,
    isTrending: true,
    description:
      'Minimalist low-top court sneakers pairing supple cream nappa leather with warm sand suede overlays and a cushioned cupsole.',
    details: [
      'Supple nappa leather upper with velvety suede trim',
      'Breathable calfskin lining and memory-foam footbed',
      'Vulcanized natural rubber cupsole',
      'Handcrafted in small batches in Portugal',
    ],
    deliveryInfo:
      'Ships with spare waxed cotton laces. Easy 30-day size exchanges included.',
    colors: [
      { name: 'Beige', hex: '#EFE7DB', image: SNEAKERS_IMAGE, galleryIndex: 0 },
      { name: 'Sandstone', hex: '#C2AE95', image: LEGACY_SNEAKERS_IMAGE, galleryIndex: 1 },
      { name: 'Espresso Suede', hex: '#4B372B', image: SUEDE_LOAFERS_IMAGE, galleryIndex: 2 },
    ],
    sizes: ['36', '37', '38', '39', '40', '41'],
    image: SNEAKERS_IMAGE,
    gallery: [
      { url: SNEAKERS_IMAGE, objectPosition: '50% 50%', label: 'Beige — Court Pair', colorName: 'Beige' },
      { url: LEGACY_SNEAKERS_IMAGE, objectPosition: '50% 50%', label: 'Sandstone — Studio Angle', colorName: 'Sandstone' },
      { url: SUEDE_LOAFERS_IMAGE, objectPosition: '50% 50%', label: 'Espresso Suede — Atelier Pair', colorName: 'Espresso Suede' },
      { url: KNIT_LOOK_IMAGE, objectPosition: '50% 75%', label: 'Styled Look' },
    ],
  },
  {
    id: 'silk-wrap-midi-dress',
    title: 'Silk Wrap Midi Dress',
    category: 'Women',
    subCategory: 'Dresses',
    price: 175,
    originalPrice: 220,
    offerBadge: '20% OFF',
    rating: 4.9,
    reviewsCount: 74,
    badge: 'New In',
    isFeatured: true,
    isNewIn: true,
    isTrending: true,
    description:
      'Fluid mulberry silk-satin wrap dress sculpted with a bias-cut midi skirt, waist-defining sash, and delicate French-seamed cuffs.',
    details: [
      '100% 19-momme pure mulberry silk satin',
      'Adjustable waist sash tie with concealed internal stay',
      'Luminous pearlized cuffs and fluid bias drape',
      'Dry clean or delicate cold silk wash',
    ],
    deliveryInfo:
      'Complimentary garment sleeve & priority delivery on orders over $100.',
    colors: [
      { name: 'Champagne Ivory', hex: '#F0E4CE', image: SILK_DRESS_IMAGE, galleryIndex: 0 },
      { name: 'Cream Silk', hex: '#EFE9DE', image: KNIT_LOOK_IMAGE, galleryIndex: 1 },
      { name: 'Blush Sand', hex: '#D8B9A6', image: HERO_EDITORIAL_IMAGE, galleryIndex: 2 },
    ],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    image: SILK_DRESS_IMAGE,
    gallery: [
      { url: SILK_DRESS_IMAGE, objectPosition: '50% 25%', label: 'Champagne Ivory — Full Silhouette', colorName: 'Champagne Ivory' },
      { url: KNIT_LOOK_IMAGE, objectPosition: '50% 30%', label: 'Cream Silk — Editorial Pairing', colorName: 'Cream Silk' },
      { url: HERO_EDITORIAL_IMAGE, objectPosition: '50% 25%', label: 'Blush Sand — Blazer Layering', colorName: 'Blush Sand' },
      { url: EVENING_CLUTCH_IMAGE, objectPosition: '50% 50%', label: 'Evening Pairing' },
    ],
  },
  {
    id: 'cashmere-belted-trench',
    title: 'Cashmere Belted Trench',
    category: 'Women',
    subCategory: 'Outerwear',
    price: 245,
    originalPrice: 310,
    offerBadge: 'Flash Offer · 21% OFF',
    rating: 5.0,
    reviewsCount: 62,
    badge: 'Limited Edition',
    isFeatured: true,
    isNewIn: true,
    description:
      'Double-breasted heritage trench tailored in brushed cashmere-virgin wool with tortoise buttons, storm welt flap, and self-tie waist belt.',
    details: [
      '80% virgin wool, 20% Inner Mongolian cashmere',
      'Horn-finished tortoise buttons and adjustable sleeve tabs',
      'Breathable Bemberg cupro satin half lining',
      'Complimentary wooden atelier hanger included',
    ],
    deliveryInfo:
      'Qualifies automatically for free express shipping worldwide.',
    colors: [
      { name: 'Warm Camel', hex: '#BE9B74', image: CASHMERE_TRENCH_IMAGE, galleryIndex: 0 },
      { name: 'Ivory Stone', hex: '#EAE2D6', image: HERO_EDITORIAL_IMAGE, galleryIndex: 1 },
      { name: 'Charcoal Black', hex: '#1C1917', image: MENSWEAR_IMAGE, galleryIndex: 2 },
    ],
    sizes: ['XS', 'S', 'M', 'L'],
    image: CASHMERE_TRENCH_IMAGE,
    gallery: [
      { url: CASHMERE_TRENCH_IMAGE, objectPosition: '50% 35%', label: 'Warm Camel — Full Coat', colorName: 'Warm Camel' },
      { url: HERO_EDITORIAL_IMAGE, objectPosition: '50% 25%', label: 'Ivory Stone — Tailored Fit', colorName: 'Ivory Stone' },
      { url: MENSWEAR_IMAGE, objectPosition: '50% 30%', label: 'Charcoal Black — Monochrome Cut', colorName: 'Charcoal Black' },
      { url: HANDBAG_IMAGE, objectPosition: '50% 50%', label: 'Recommended Bag Pairing' },
    ],
  },
  {
    id: 'quilted-evening-clutch',
    title: 'Quilted Evening Clutch',
    category: 'Bags',
    subCategory: 'Bags',
    price: 119,
    originalPrice: 149,
    offerBadge: '20% OFF',
    rating: 4.9,
    reviewsCount: 53,
    badge: 'Offer',
    isFeatured: true,
    isTrending: true,
    description:
      'Diamond-quilted lambskin evening clutch featuring a sculptural brushed gold turn-lock and convertible jewelry chain strap.',
    details: [
      'Buttery diamond-quilted full-grain lambskin',
      'Detachable braided 18k gold-tone brass chain strap',
      'Fits flagship smartphone, cardholder, and lipstick cleanly',
      'Dimensions: 21cm W × 13cm H × 6.5cm D',
    ],
    deliveryInfo:
      'Gift-wrapped in our signature ivory box with complimentary ribbon seal.',
    colors: [
      { name: 'Ivory Cream', hex: '#F3EEE4', image: EVENING_CLUTCH_IMAGE, galleryIndex: 0 },
      { name: 'Obsidian Black', hex: '#1C1917', image: HANDBAG_IMAGE, galleryIndex: 1 },
      { name: 'Rose Taupe', hex: '#CBB3A7', image: LEGACY_HANDBAG_IMAGE, galleryIndex: 2 },
    ],
    sizes: ['One Size'],
    image: EVENING_CLUTCH_IMAGE,
    gallery: [
      { url: EVENING_CLUTCH_IMAGE, objectPosition: '50% 50%', label: 'Ivory Cream — Gold Chain', colorName: 'Ivory Cream' },
      { url: HANDBAG_IMAGE, objectPosition: '50% 50%', label: 'Obsidian Black — Top Handle', colorName: 'Obsidian Black' },
      { url: LEGACY_HANDBAG_IMAGE, objectPosition: '50% 50%', label: 'Rose Taupe — Studio Shot', colorName: 'Rose Taupe' },
    ],
  },
  {
    id: 'italian-suede-loafers',
    title: 'Italian Suede Loafers',
    category: 'Shoes',
    subCategory: 'Shoes',
    price: 135,
    originalPrice: 169,
    offerBadge: 'Member Offer',
    rating: 4.8,
    reviewsCount: 68,
    badge: 'Sale',
    isNewIn: true,
    isTrending: true,
    description:
      'Hand-stitched Tuscan suede horsebit loafers set on a stacked leather sole for refined comfort from boardroom to weekend travel.',
    details: [
      'Water-repellent Italian split suede upper',
      'Brushed antique brass horsebit hardware',
      'Blake-stitched leather outsole with cushioned arch support',
      'Handcrafted in Milan, Italy',
    ],
    deliveryInfo:
      'Includes brushed cedar shoe horn and travel flannel bags.',
    colors: [
      { name: 'Espresso Brown', hex: '#4B3529', image: SUEDE_LOAFERS_IMAGE, galleryIndex: 0 },
      { name: 'Warm Cream', hex: '#EFE7DB', image: SNEAKERS_IMAGE, galleryIndex: 1 },
      { name: 'Sand Suede', hex: '#C2AE95', image: LEGACY_SNEAKERS_IMAGE, galleryIndex: 2 },
    ],
    sizes: ['37', '38', '39', '40', '41', '42', '43'],
    image: SUEDE_LOAFERS_IMAGE,
    gallery: [
      { url: SUEDE_LOAFERS_IMAGE, objectPosition: '50% 50%', label: 'Espresso Brown — Horsebit Detail', colorName: 'Espresso Brown' },
      { url: SNEAKERS_IMAGE, objectPosition: '50% 50%', label: 'Warm Cream — Court Alternative', colorName: 'Warm Cream' },
      { url: LEGACY_SNEAKERS_IMAGE, objectPosition: '50% 50%', label: 'Sand Suede — Minimalist Flat', colorName: 'Sand Suede' },
    ],
  },
  {
    id: 'ribbed-knit-top',
    title: 'Ribbed Knit Top',
    category: 'Women',
    subCategory: 'Clothing',
    price: 69,
    rating: 4.9,
    reviewsCount: 86,
    badge: 'Essential',
    isNewIn: true,
    description:
      'Sculpting square-neck long sleeve top knitted from ultra-fine organic merino cotton blend for seamless layering under tailoring.',
    details: [
      '65% extra-fine merino wool, 35% organic combed cotton',
      'Architectural square neckline with micro-rib texture',
      'Breathable four-season weight',
      'Hand wash cold, dry flat',
    ],
    deliveryInfo:
      'Standard delivery in 3-5 business days; express shipping available at checkout.',
    colors: [
      { name: 'Cream', hex: '#F3ECE1', image: KNIT_LOOK_IMAGE, galleryIndex: 0 },
      { name: 'Champagne', hex: '#EAE0CE', image: SILK_DRESS_IMAGE, galleryIndex: 1 },
      { name: 'Charcoal', hex: '#1C1917', image: HERO_EDITORIAL_IMAGE, galleryIndex: 2 },
    ],
    sizes: ['XS', 'S', 'M', 'L'],
    image: KNIT_LOOK_IMAGE,
    gallery: [
      { url: KNIT_LOOK_IMAGE, objectPosition: '50% 30%', label: 'Cream — Front Look', colorName: 'Cream' },
      { url: SILK_DRESS_IMAGE, objectPosition: '50% 25%', label: 'Champagne — Satin Pairing', colorName: 'Champagne' },
      { url: HERO_EDITORIAL_IMAGE, objectPosition: '50% 30%', label: 'Charcoal — Tailored Layer', colorName: 'Charcoal' },
      { url: ACCESSORIES_IMAGE, objectPosition: '50% 50%', label: 'Styled Accents' },
    ],
  },
  {
    id: 'pleated-trousers',
    title: 'Pleated Trousers',
    category: 'Women',
    subCategory: 'Clothing',
    price: 115,
    originalPrice: 138,
    offerBadge: '17% OFF',
    rating: 4.8,
    reviewsCount: 64,
    isTrending: true,
    description:
      'High-waisted wide-leg trousers with crisp double front pleats, fluid drape, and concealed waist tab closure.',
    details: [
      '100% Italian wool-crepe with natural stretch',
      'High-rise elongated silhouette with belt loops',
      'Side slant pockets and tailored back welt pockets',
      'Dry clean only',
    ],
    deliveryInfo:
      'Free standard shipping on orders over $100. 30-day complimentary returns.',
    colors: [
      { name: 'Ivory', hex: '#EFE9DE', image: LEGACY_KNIT_IMAGE, galleryIndex: 0 },
      { name: 'Camel', hex: '#B49473', image: CASHMERE_TRENCH_IMAGE, galleryIndex: 1 },
      { name: 'Black', hex: '#1C1917', image: HERO_EDITORIAL_IMAGE, galleryIndex: 2 },
    ],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    image: LEGACY_KNIT_IMAGE,
    gallery: [
      { url: LEGACY_KNIT_IMAGE, objectPosition: '50% 50%', label: 'Ivory — Trouser Drape', colorName: 'Ivory' },
      { url: CASHMERE_TRENCH_IMAGE, objectPosition: '50% 60%', label: 'Camel — Outerwear Pairing', colorName: 'Camel' },
      { url: HERO_EDITORIAL_IMAGE, objectPosition: '50% 55%', label: 'Black — Suiting Cut', colorName: 'Black' },
      { url: SUEDE_LOAFERS_IMAGE, objectPosition: '50% 50%', label: 'Footwear Pairing' },
    ],
  },
  {
    id: 'classic-sunglasses',
    title: 'Classic Sunglasses',
    category: 'Accessories',
    subCategory: 'Accessories',
    price: 95,
    rating: 4.9,
    reviewsCount: 142,
    badge: 'Bestseller',
    isTrending: true,
    description:
      'Hand-polished bio-acetate frames with sculpted keyhole bridge, gold temple rivets, and 100% UV400 polarized mineral glass lenses.',
    details: [
      'Italian Mazzucchelli plant-based cellulose acetate',
      'UV400 category-3 sun protection lenses',
      'Five-barrel brushed gold hinges',
      'Includes pebbled leather case and microfiber cloth',
    ],
    deliveryInfo: 'Ships in protective gift box within 24 hours.',
    colors: [
      { name: 'Obsidian', hex: '#1C1917', image: ACCESSORIES_IMAGE, galleryIndex: 0 },
      { name: 'Tortoise', hex: '#6B4C35', image: LEGACY_ACCESSORIES_IMAGE, galleryIndex: 1 },
    ],
    sizes: ['One Size'],
    image: ACCESSORIES_IMAGE,
    gallery: [
      { url: ACCESSORIES_IMAGE, objectPosition: '50% 50%', label: 'Obsidian — Flatlay Front', colorName: 'Obsidian' },
      { url: LEGACY_ACCESSORIES_IMAGE, objectPosition: '50% 50%', label: 'Tortoise — Heritage Suite', colorName: 'Tortoise' },
      { url: MENSWEAR_IMAGE, objectPosition: '50% 25%', label: 'On Model Fit' },
    ],
  },
  {
    id: 'menswear-linen-blazer',
    title: 'Riviera Linen Blazer',
    category: 'Men',
    subCategory: 'Blazers',
    price: 165,
    originalPrice: 210,
    offerBadge: '21% OFF',
    rating: 4.9,
    reviewsCount: 57,
    badge: 'Offer',
    isNewIn: true,
    isTrending: true,
    description:
      'Unstructured menswear tailoring cut from breathable charcoal-black Belgian linen for warm architectural evenings and effortless travel.',
    details: [
      '100% heavyweight Belgian linen with soft shoulder',
      'Half-lined breathable cupro back yoke',
      'Corozo nut buttons and dual interior passport pockets',
      'Dry clean only',
    ],
    deliveryInfo:
      'Complimentary express garment-bag shipping on menswear tailoring.',
    colors: [
      { name: 'Charcoal', hex: '#1C1917', image: MENSWEAR_IMAGE, galleryIndex: 0 },
      { name: 'Sandstone', hex: '#B99A7B', image: LEGACY_MENSWEAR_IMAGE, galleryIndex: 1 },
      { name: 'Warm Camel', hex: '#BE9B74', image: CASHMERE_TRENCH_IMAGE, galleryIndex: 2 },
    ],
    sizes: ['S', 'M', 'L', 'XL'],
    image: MENSWEAR_IMAGE,
    gallery: [
      { url: MENSWEAR_IMAGE, objectPosition: '50% 28%', label: 'Charcoal — Editorial Portrait', colorName: 'Charcoal' },
      { url: LEGACY_MENSWEAR_IMAGE, objectPosition: '50% 35%', label: 'Sandstone — Studio Tailoring', colorName: 'Sandstone' },
      { url: CASHMERE_TRENCH_IMAGE, objectPosition: '50% 35%', label: 'Warm Camel — Seasonal Overcoat', colorName: 'Warm Camel' },
      { url: SUEDE_LOAFERS_IMAGE, objectPosition: '50% 50%', label: 'Footwear Pairing' },
    ],
  },
  {
    id: 'atelier-gold-timepiece',
    title: 'Atelier Mesh Watch',
    category: 'Accessories',
    subCategory: 'Accessories',
    price: 185,
    originalPrice: 225,
    offerBadge: 'Limited Offer',
    rating: 5.0,
    reviewsCount: 41,
    badge: 'Save $40',
    isNewIn: true,
    description:
      'Ultra-slim 34mm brushed gold case with sunray ivory dial, sapphire crystal glass, and supple Milanese mesh bracelet.',
    details: [
      '316L surgical-grade stainless steel with 18k gold PVD',
      'Scratch-resistant sapphire crystal & Swiss quartz movement',
      'Water resistant to 5 ATM (50 meters)',
      'Tool-free quick-adjust Milanese mesh clasp',
    ],
    deliveryInfo:
      'Includes 2-year international atelier warranty and insured complimentary shipping.',
    colors: [
      { name: 'Brushed Gold', hex: '#B88E4A', image: ACCESSORIES_IMAGE, galleryIndex: 0 },
      { name: 'Champagne', hex: '#DFC9A4', image: LEGACY_ACCESSORIES_IMAGE, galleryIndex: 1 },
    ],
    sizes: ['One Size'],
    image: ACCESSORIES_IMAGE,
    gallery: [
      { url: ACCESSORIES_IMAGE, objectPosition: '60% 50%', label: 'Brushed Gold — Dial & Mesh', colorName: 'Brushed Gold' },
      { url: LEGACY_ACCESSORIES_IMAGE, objectPosition: '50% 50%', label: 'Champagne — Flatlay Suite', colorName: 'Champagne' },
      { url: EVENING_CLUTCH_IMAGE, objectPosition: '50% 50%', label: 'Evening Pairing' },
    ],
  },
  {
    id: 'embroidered-linen-abaya',
    title: 'Embroidered Linen Kimono Abaya',
    category: 'Abayas & Modest',
    subCategory: 'Abayas & Modest',
    price: 168,
    originalPrice: 210,
    offerBadge: '20% OFF',
    rating: 4.9,
    reviewsCount: 84,
    badge: 'Modest Edit',
    isFeatured: true,
    isNewIn: true,
    isTrending: true,
    description:
      'Breathable woven flax kimono abaya finished with artisanal metallic-gold sleeve cuff embroidery, relaxed fluid drape, and matching chiffon sheila wrap.',
    details: [
      '100% breathable European flax linen with soft stonewash',
      'Hand-guided metallic champagne threadwork at flared cuffs',
      'Includes matching lightweight chiffon scarf wrap',
      'Delicate cold steam or dry clean recommended',
    ],
    deliveryInfo:
      'Complimentary gift-wrapped linen sleeve and worldwide express courier eligibility.',
    colors: [
      { name: 'Ivory Linen', hex: '#EDE5D7', image: ABAYA_KAFTAN_IMAGE, galleryIndex: 0 },
      { name: 'Champagne Silk', hex: '#E4D3B7', image: SILK_DRESS_IMAGE, galleryIndex: 1 },
      { name: 'Warm Camel', hex: '#B99875', image: CASHMERE_TRENCH_IMAGE, galleryIndex: 2 },
    ],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    image: ABAYA_KAFTAN_IMAGE,
    gallery: [
      { url: ABAYA_KAFTAN_IMAGE, objectPosition: '50% 25%', label: 'Ivory Linen — Embroidered Cuff', colorName: 'Ivory Linen' },
      { url: SILK_DRESS_IMAGE, objectPosition: '50% 25%', label: 'Champagne Silk — Satin Underlayer', colorName: 'Champagne Silk' },
      { url: CASHMERE_TRENCH_IMAGE, objectPosition: '50% 35%', label: 'Warm Camel — Seasonal Overpiece', colorName: 'Warm Camel' },
      { url: EVENING_CLUTCH_IMAGE, objectPosition: '50% 50%', label: 'Evening Clutch Pairing' },
    ],
  },
  {
    id: 'pearl-festive-gown',
    title: 'Pearl Embroidered Festive Gown',
    category: 'Bridal & Festive',
    subCategory: 'Bridal & Festive',
    price: 345,
    originalPrice: 420,
    offerBadge: 'FESTIVE · 18% OFF',
    rating: 5.0,
    reviewsCount: 49,
    badge: 'Couture',
    isFeatured: true,
    isNewIn: true,
    description:
      'Floor-length couture ivory silk-crepe gown adorned with hand-stitched freshwater-tone pearls, crystal vine motifs, and an A-line pleated drape.',
    details: [
      '100% pure matte silk crepe with full habotai lining',
      'Hand-embellished pearl and metallic bullion vine embroidery',
      'Concealed back zip with satin covered cuff buttons',
      'Arrives in archival cotton bridal garment bag',
    ],
    deliveryInfo:
      'Complimentary priority insured shipping and atelier sizing consultation.',
    colors: [
      { name: 'Champagne Pearl', hex: '#EFE8DA', image: BRIDAL_FESTIVE_IMAGE, galleryIndex: 0 },
      { name: 'Ivory Satin', hex: '#F3EEE4', image: SILK_DRESS_IMAGE, galleryIndex: 1 },
      { name: 'Gold Thread', hex: '#C7A977', image: ABAYA_KAFTAN_IMAGE, galleryIndex: 2 },
    ],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    image: BRIDAL_FESTIVE_IMAGE,
    gallery: [
      { url: BRIDAL_FESTIVE_IMAGE, objectPosition: '50% 22%', label: 'Champagne Pearl — Full Gown', colorName: 'Champagne Pearl' },
      { url: SILK_DRESS_IMAGE, objectPosition: '50% 25%', label: 'Ivory Satin — Reception Silhouette', colorName: 'Ivory Satin' },
      { url: ABAYA_KAFTAN_IMAGE, objectPosition: '50% 25%', label: 'Gold Thread — Layered Kaftan', colorName: 'Gold Thread' },
      { url: JEWELRY_STUDIO_IMAGE, objectPosition: '50% 50%', label: 'Bridal Jewelry Pairing' },
    ],
  },
  {
    id: 'sculpted-gold-jewelry-suite',
    title: '18k Sculpted Hoop & Pearl Suite',
    category: 'Jewelry & Watches',
    subCategory: 'Jewelry & Watches',
    price: 118,
    originalPrice: 148,
    offerBadge: '20% OFF',
    rating: 4.9,
    reviewsCount: 91,
    badge: 'Gift Favorite',
    isNewIn: true,
    isTrending: true,
    description:
      'Three-piece architectural jewelry set pairing satin-brushed 18k gold vermeil dome hoops, a minimalist medallion pendant, and a baroque pearl signet ring.',
    details: [
      'Recycled 925 sterling silver plated in 2.5-micron 18k gold vermeil',
      'Hypoallergenic titanium earring posts and tarnish-resistant finish',
      'Natural freshwater baroque pearl centerpiece',
      'Packaged in suede-lined Sundas Collection gift coffret',
    ],
    deliveryInfo: 'Dispatches within 24 hours with complimentary ribbon gift box.',
    colors: [
      { name: 'Brushed Gold', hex: '#C49A52', image: JEWELRY_STUDIO_IMAGE, galleryIndex: 0 },
      { name: 'Champagne Gold', hex: '#DFC592', image: ACCESSORIES_IMAGE, galleryIndex: 1 },
    ],
    sizes: ['One Size'],
    image: JEWELRY_STUDIO_IMAGE,
    gallery: [
      { url: JEWELRY_STUDIO_IMAGE, objectPosition: '50% 50%', label: 'Brushed Gold — Complete Suite', colorName: 'Brushed Gold' },
      { url: ACCESSORIES_IMAGE, objectPosition: '50% 50%', label: 'Champagne Gold — Watch & Eyewear Match', colorName: 'Champagne Gold' },
    ],
  },
  {
    id: 'amber-oud-parfum-set',
    title: 'Amber Oud Parfum & Glow Serum',
    category: 'Fragrance & Beauty',
    subCategory: 'Fragrance & Beauty',
    price: 142,
    originalPrice: 175,
    offerBadge: 'GIFT SET · 19% OFF',
    rating: 4.9,
    reviewsCount: 112,
    badge: 'Bestseller',
    isFeatured: true,
    isNewIn: true,
    description:
      'Signature smoky amberwood, Taif rose, and warm saffron Eau de Parfum (100ml) paired with a cold-pressed botanical radiance facial elixir (30ml).',
    details: [
      '22% extrait concentration — long-wearing 12-hour sillage',
      'Notes: Saffron Blossom, Taif Rose, Golden Amber & White Oud',
      'Dermatologist-tested botanical squalane glow elixir included',
      'Refillable apothecary glass flacons with brushed brass caps',
    ],
    deliveryInfo: 'Secure cushioned courier delivery with complimentary gift card.',
    colors: [
      { name: 'Amber Oud Duo', hex: '#B6772A', image: FRAGRANCE_BEAUTY_IMAGE, galleryIndex: 0 },
      { name: 'Velvet Gift Box', hex: '#E6D6C1', image: EVENING_CLUTCH_IMAGE, galleryIndex: 1 },
    ],
    sizes: ['100ml + 30ml'],
    image: FRAGRANCE_BEAUTY_IMAGE,
    gallery: [
      { url: FRAGRANCE_BEAUTY_IMAGE, objectPosition: '50% 50%', label: 'Amber Oud Duo — Parfum & Elixir', colorName: 'Amber Oud Duo' },
      { url: EVENING_CLUTCH_IMAGE, objectPosition: '50% 50%', label: 'Velvet Gift Box — Evening Presentation', colorName: 'Velvet Gift Box' },
    ],
  },
  {
    id: 'atelier-anc-headphones',
    title: 'Atelier ANC Wireless Headphones',
    category: 'Electronics',
    subCategory: 'Audio & Acoustics',
    price: 249,
    originalPrice: 299,
    offerBadge: '17% OFF',
    rating: 4.9,
    reviewsCount: 86,
    badge: 'New',
    isFeatured: true,
    isTrending: true,
    isNewIn: true,
    description:
      'Spatial active noise-canceling wireless headphones machined from brushed champagne aluminum with memory-foam lambskin cushions and 48-hour battery endurance.',
    details: [
      '40mm custom beryllium-coated acoustic drivers with Hi-Res LDAC & AAC',
      'Adaptive hybrid Active Noise Cancellation + Transparency mode',
      '48 hours playback (10-minute USB-C fast charge = 5 hours listening)',
      'Includes structured linen travel case & braided USB-C audio cable',
    ],
    deliveryInfo: 'Insured priority courier delivery with 2-year international hardware warranty.',
    colors: [
      { name: 'Champagne Gold', hex: '#C7AF8B', image: ELECTRONICS_HEADPHONES_IMAGE, galleryIndex: 0 },
      { name: 'Obsidian Matte', hex: '#23201E', image: ELECTRONICS_SMARTWATCH_IMAGE, galleryIndex: 1 },
      { name: 'Warm Sand', hex: '#D8CCBB', image: ACCESSORIES_IMAGE, galleryIndex: 2 },
    ],
    sizes: ['One Size'],
    image: ELECTRONICS_HEADPHONES_IMAGE,
    gallery: [
      { url: ELECTRONICS_HEADPHONES_IMAGE, objectPosition: '50% 50%', label: 'Champagne Gold — Brushed Aluminum', colorName: 'Champagne Gold' },
      { url: ELECTRONICS_SMARTWATCH_IMAGE, objectPosition: '50% 50%', label: 'Obsidian & Gold Pairing', colorName: 'Obsidian Matte' },
      { url: ACCESSORIES_IMAGE, objectPosition: '50% 50%', label: 'Travel Capsule Finish', colorName: 'Warm Sand' },
    ],
  },
  {
    id: 'amoled-atelier-smartwatch',
    title: 'AMOLED Atelier Smartwatch',
    category: 'Electronics',
    subCategory: 'Wearable Tech',
    price: 289,
    originalPrice: 340,
    offerBadge: '15% OFF',
    rating: 4.8,
    reviewsCount: 64,
    badge: 'Limited',
    isNewIn: true,
    description:
      'Ultra-crisp sapphire AMOLED smartwatch with brushed gold stainless steel bezel, precision wellness telemetry, Bluetooth calls, and interchangeable Italian calfskin strap.',
    details: [
      '1.43-inch Always-On Sapphire AMOLED display (1000 nits brightness)',
      '10-day battery life with magnetic fast wireless puck charger',
      'Heart rate, SpO2, sleep staging & 5ATM water resistance',
      'Quick-release 20mm Sand Calfskin strap included in gift box',
    ],
    deliveryInfo: 'Complimentary insured courier delivery with 2-year hardware coverage.',
    colors: [
      { name: 'Sand Calfskin', hex: '#CFC1AA', image: ELECTRONICS_SMARTWATCH_IMAGE, galleryIndex: 0 },
      { name: 'Champagne Case', hex: '#C7A97E', image: ACCESSORIES_IMAGE, galleryIndex: 1 },
      { name: 'Acoustic Bundle', hex: '#2B2724', image: ELECTRONICS_HEADPHONES_IMAGE, galleryIndex: 2 },
    ],
    sizes: ['40mm', '44mm'],
    image: ELECTRONICS_SMARTWATCH_IMAGE,
    gallery: [
      { url: ELECTRONICS_SMARTWATCH_IMAGE, objectPosition: '50% 50%', label: 'Sand Calfskin — 44mm Gold Bezel', colorName: 'Sand Calfskin' },
      { url: ACCESSORIES_IMAGE, objectPosition: '50% 50%', label: 'Champagne Case — Classic Profile', colorName: 'Champagne Case' },
      { url: ELECTRONICS_HEADPHONES_IMAGE, objectPosition: '50% 50%', label: 'Matched Studio Acoustics', colorName: 'Acoustic Bundle' },
    ],
  },
];

export const DEFAULT_STORE_CATEGORIES: StoreCategory[] = [
  {
    id: 'cat_women',
    name: 'Women',
    slug: 'women',
    filterKey: 'Women',
    description: 'Tailored wool-linen blazers, mulberry silk dresses & modern capsule essentials.',
    ctaLabel: 'Shop Women',
    image: SILK_DRESS_IMAGE,
    showOnHome: true,
    sortOrder: 1,
  },
  {
    id: 'cat_men',
    name: 'Men',
    slug: 'men',
    filterKey: 'Men',
    description: 'Unstructured Belgian linen tailoring, clean shirting & refined menswear cuts.',
    ctaLabel: 'Shop Men',
    image: MENSWEAR_IMAGE,
    showOnHome: true,
    sortOrder: 2,
  },
  {
    id: 'cat_new_in',
    name: 'New In',
    slug: 'new-in',
    filterKey: 'New In',
    description: 'Fresh seasonal capsule drops, runway silhouettes & atelier exclusives.',
    ctaLabel: 'Explore Drops',
    image: HERO_EDITORIAL_IMAGE,
    showOnHome: true,
    sortOrder: 3,
  },
  {
    id: 'cat_abayas',
    name: 'Abayas & Modest',
    slug: 'abayas-modest',
    filterKey: 'Abayas & Modest',
    description: 'Breathable linen kimonos, embroidered kaftans & graceful modest ensembles.',
    ctaLabel: 'Shop Modest',
    image: ABAYA_KAFTAN_IMAGE,
    showOnHome: true,
    sortOrder: 4,
  },
  {
    id: 'cat_bridal',
    name: 'Bridal & Festive',
    slug: 'bridal-festive',
    filterKey: 'Bridal & Festive',
    description: 'Hand-embellished pearl silk gowns & luminous occasion couture.',
    ctaLabel: 'Shop Festive',
    image: BRIDAL_FESTIVE_IMAGE,
    showOnHome: true,
    sortOrder: 5,
  },
  {
    id: 'cat_dresses',
    name: 'Dresses',
    slug: 'dresses',
    filterKey: 'Dresses',
    description: 'Fluid bias-cut silk wrap midis & effortless day-to-evening tailoring.',
    ctaLabel: 'Shop Dresses',
    image: KNIT_LOOK_IMAGE,
    showOnHome: true,
    sortOrder: 6,
  },
  {
    id: 'cat_outerwear',
    name: 'Outerwear',
    slug: 'outerwear',
    filterKey: 'Outerwear',
    description: 'Brushed cashmere belted trenches & structured double-breasted wool coats.',
    ctaLabel: 'Shop Coats',
    image: CASHMERE_TRENCH_IMAGE,
    showOnHome: true,
    sortOrder: 7,
  },
  {
    id: 'cat_shoes',
    name: 'Shoes',
    slug: 'shoes',
    filterKey: 'Shoes',
    description: 'Hand-stitched Italian suede loafers & minimalist Portuguese leather sneakers.',
    ctaLabel: 'Shop Footwear',
    image: SUEDE_LOAFERS_IMAGE,
    showOnHome: true,
    sortOrder: 8,
  },
  {
    id: 'cat_bags',
    name: 'Bags',
    slug: 'bags',
    filterKey: 'Bags',
    description: 'Full-grain Italian calfskin totes & diamond-quilted evening clutches.',
    ctaLabel: 'Shop Bags',
    image: EVENING_CLUTCH_IMAGE,
    showOnHome: true,
    sortOrder: 9,
  },
  {
    id: 'cat_jewelry',
    name: 'Jewelry & Watches',
    slug: 'jewelry-watches',
    filterKey: 'Jewelry & Watches',
    description: '18k gold vermeil hoops, freshwater pearls & Milanese mesh timepieces.',
    ctaLabel: 'Shop Jewelry',
    image: JEWELRY_STUDIO_IMAGE,
    showOnHome: true,
    sortOrder: 10,
  },
  {
    id: 'cat_fragrance',
    name: 'Fragrance & Beauty',
    slug: 'fragrance-beauty',
    filterKey: 'Fragrance & Beauty',
    description: 'Warm amber oud eau de parfum & luminous botanical skincare rituals.',
    ctaLabel: 'Shop Beauty',
    image: FRAGRANCE_BEAUTY_IMAGE,
    showOnHome: true,
    sortOrder: 11,
  },
  {
    id: 'cat_accessories',
    name: 'Accessories',
    slug: 'accessories',
    filterKey: 'Accessories',
    description: 'Hand-polished acetate sunglasses, brass hardware & gift finishes.',
    ctaLabel: 'Explore Edit',
    image: ACCESSORIES_IMAGE,
    showOnHome: true,
    sortOrder: 12,
  },
  {
    id: 'cat_electronics',
    name: 'Electronics',
    slug: 'electronics',
    filterKey: 'Electronics',
    description: 'Luxury wireless ANC headphones, sapphire AMOLED smartwatches & modern acoustic tech.',
    ctaLabel: 'Shop Tech',
    image: ELECTRONICS_HEADPHONES_IMAGE,
    showOnHome: true,
    sortOrder: 13,
  },
];

export const DEFAULT_CUSTOM_PAGES: CustomPage[] = [
  {
    id: 'page_atelier_story',
    title: 'Our Atelier Story',
    slug: 'our-atelier-story',
    subtitle: 'Craftsmanship, natural textiles & quiet luxury from Sundas Collection .com',
    heroImage: ABAYA_KAFTAN_IMAGE,
    body:
      'Founded with a singular vision for effortless elegance, Sundas Collection .com brings together tailored outerwear, fluid mulberry silks, modest kaftans, and artisanal leatherwork under one modern house.\n\nEvery garment is cut in small batches using breathable Belgian flax, Inner Mongolian cashmere, and hand-guided metallic threadwork—finished in our signature linen gift packaging for worldwide delivery.',
    ctaLabel: 'Explore Abayas & Modest Edit',
    ctaCategory: 'Abayas & Modest',
    showInNav: true,
    published: true,
    updatedAt: '2026-12-01T00:00:00.000Z',
  },
  {
    id: 'page_care_sizing',
    title: 'Care & Delivery Guide',
    slug: 'care-and-delivery',
    subtitle: 'Worldwide insured courier timelines, fabric care & complimentary 30-day exchanges',
    heroImage: BRIDAL_FESTIVE_IMAGE,
    body:
      'All orders placed on Sundas Collection .com are steamed, tissue-wrapped, and dispatched within 24 business hours.\n\nComplimentary standard shipping unlocks automatically above our regional threshold in your local currency (USD, SAR, AED, GBP, EUR & more). Need custom tailoring notes or gift messaging? Add them right inside Checkout.',
    ctaLabel: 'Shop New Arrivals',
    ctaCategory: 'New In',
    showInNav: false,
    published: true,
    updatedAt: '2026-12-01T00:00:00.000Z',
  },
];

export interface DiscoverCategoryTile {
  id: string;
  label: string;
  filterKey: string;
  ctaLabel: string;
  image: string;
  objectPosition?: string;
}

export const DISCOVER_CATEGORIES: DiscoverCategoryTile[] = [
  {
    id: 'women',
    label: 'Women',
    filterKey: 'Women',
    ctaLabel: 'Shop Now',
    image: SILK_DRESS_IMAGE,
    objectPosition: '50% 20%',
  },
  {
    id: 'men',
    label: 'Men',
    filterKey: 'Men',
    ctaLabel: 'Shop Now',
    image: MENSWEAR_IMAGE,
    objectPosition: '50% 15%',
  },
  {
    id: 'outerwear',
    label: 'Outerwear',
    filterKey: 'Outerwear',
    ctaLabel: 'Explore',
    image: CASHMERE_TRENCH_IMAGE,
    objectPosition: '50% 24%',
  },
  {
    id: 'blazers',
    label: 'Blazers',
    filterKey: 'Blazers',
    ctaLabel: 'Explore',
    image: HERO_EDITORIAL_IMAGE,
    objectPosition: '50% 25%',
  },
  {
    id: 'shoes',
    label: 'Shoes',
    filterKey: 'Shoes',
    ctaLabel: 'Shop Now',
    image: SUEDE_LOAFERS_IMAGE,
    objectPosition: '50% 50%',
  },
  {
    id: 'bags',
    label: 'Bags',
    filterKey: 'Bags',
    ctaLabel: 'Shop Now',
    image: EVENING_CLUTCH_IMAGE,
    objectPosition: '50% 50%',
  },
  {
    id: 'accessories',
    label: 'Accessories',
    filterKey: 'Accessories',
    ctaLabel: 'Explore',
    image: ACCESSORIES_IMAGE,
    objectPosition: '50% 50%',
  },
  {
    id: 'new-in',
    label: 'New In',
    filterKey: 'New In',
    ctaLabel: 'Shop Now',
    image: KNIT_LOOK_IMAGE,
    objectPosition: '50% 15%',
  },
];

export function getProductById(id: string): Product | undefined {
  return PRODUCTS.find((p) => p.id === id);
}

export function getColorVariantFrameIndex(product: Product, colorName: string): number {
  const byColorTag = product.gallery.findIndex(
    (g) => g.colorName && g.colorName.toLowerCase() === colorName.toLowerCase()
  );
  if (byColorTag >= 0) return byColorTag;
  const colorEntry = product.colors.find(
    (c) => c.name.toLowerCase() === colorName.toLowerCase()
  );
  if (colorEntry && typeof colorEntry.galleryIndex === 'number') {
    return Math.max(0, Math.min(product.gallery.length - 1, colorEntry.galleryIndex));
  }
  if (colorEntry?.image) {
    const byUrl = product.gallery.findIndex((g) => g.url === colorEntry.image);
    if (byUrl >= 0) return byUrl;
  }
  const colorIdx = product.colors.findIndex(
    (c) => c.name.toLowerCase() === colorName.toLowerCase()
  );
  return colorIdx >= 0 && colorIdx < product.gallery.length ? colorIdx : 0;
}
