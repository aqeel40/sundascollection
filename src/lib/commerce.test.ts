import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateOrderTotals,
  filterProducts,
  getCategoryImagePosition,
  getOrderStatusLabel,
  getProductSaleInfo,
  getShippingPolicyForCountry,
  MAX_ORDER_NOTE_LENGTH,
  normalizeOrderNote,
  normalizeStorefrontSettings,
  slugifyText,
  validatePromoCode,
} from './commerce';
import {
  COUNTRY_LIST,
  convertUsdToCurrency,
  detectCountryFromHints,
  formatMoney,
  formatMoneyParts,
  getCountryByCode,
} from './countries';
import { getColorVariantFrameIndex, PRODUCTS } from '../data/catalog';

test('calculateOrderTotals matches reference My Bag subtotal ($367.00, FREE shipping)', () => {
  const totals = calculateOrderTotals({
    items: [
      { price: 129, quantity: 1 },
      { price: 149, quantity: 1 },
      { price: 89, quantity: 1 },
    ],
    shippingMethod: 'standard',
    includeTax: false,
  });

  assert.equal(totals.itemCount, 3);
  assert.equal(totals.subtotal, 367);
  assert.equal(totals.shippingCost, 0);
  assert.equal(totals.discount, 0);
  assert.equal(totals.total, 367);
  assert.equal(totals.freeShippingUnlocked, true);
  assert.equal(totals.amountToFreeShippingUsd, 0);
});

test('formatMoney and formatMoneyParts render SAR 1,376.25 cleanly with ASCII space', () => {
  const formatted = formatMoney(367, 'SAR');
  assert.equal(formatted, 'SAR 1,376.25');

  const parts = formatMoneyParts(367, 'SAR');
  assert.equal(parts.prefix, 'SAR');
  assert.equal(parts.amount, '1,376.25');
  assert.equal(parts.code, 'SAR');
});

test('calculateOrderTotals applies promo code, VIP discount, express shipping, and tax cleanly', () => {
  const totals = calculateOrderTotals({
    items: [
      { price: 129, quantity: 1 },
      { price: 149, quantity: 1 },
    ],
    shippingMethod: 'express',
    promoCode: 'style15',
    vipDiscountPct: 10,
    includeTax: true,
  });

  // 278 * 0.15 = 41.70 promo -> 236.30 * 0.10 = 23.63 VIP -> total discount 65.33 -> 212.67
  // tax = round(212.67 * 0.0897) = 19.08
  // total = 212.67 + 12 + 19.08 = 243.75
  assert.equal(totals.subtotal, 278);
  assert.equal(totals.vipDiscount, 23.63);
  assert.equal(totals.discount, 65.33);
  assert.equal(totals.shippingCost, 12);
  assert.equal(totals.tax, 19.08);
  assert.equal(totals.total, 243.75);
});

test('getProductSaleInfo calculates catalog offers and global sale discounts accurately', () => {
  const blazer = PRODUCTS.find((p) => p.id === 'tailored-blazer')!;
  const baseSale = getProductSaleInfo(blazer, 0);
  assert.equal(baseSale.isOnSale, true);
  assert.equal(baseSale.effectivePrice, 129);
  assert.equal(baseSale.originalPrice, 165);
  assert.equal(baseSale.discountPct, 22);
  assert.equal(baseSale.offerLabel, '22% OFF');

  const globalSale = getProductSaleInfo({ price: 100 }, 20);
  assert.equal(globalSale.isOnSale, true);
  assert.equal(globalSale.effectivePrice, 80);
  assert.equal(globalSale.originalPrice, 100);
  assert.equal(globalSale.discountPct, 20);
});

test('normalizeStorefrontSettings clamps percentages and preserves greeting defaults', () => {
  const normalized = normalizeStorefrontSettings({
    globalDiscountPct: 120,
    freeShippingThresholdUsd: -25,
    orderGreetingTitle: '  Eid & Season Greetings!  ',
  });
  assert.equal(normalized.globalDiscountPct, 75);
  assert.equal(normalized.freeShippingThresholdUsd, 100);
  assert.equal(normalized.orderGreetingTitle, 'Eid & Season Greetings!');
});

test('getColorVariantFrameIndex maps product color names to matching slider frame index', () => {
  const blazer = PRODUCTS.find((p) => p.id === 'tailored-blazer')!;
  assert.equal(getColorVariantFrameIndex(blazer, 'Ivory'), 0);
  assert.equal(getColorVariantFrameIndex(blazer, 'Warm Sand'), 1);
  assert.equal(getColorVariantFrameIndex(blazer, 'Obsidian'), 2);
  assert.equal(getColorVariantFrameIndex(blazer, 'Blush Stone'), 3);
});

test('country-based shipping policy calculates free delivery eligibility and fees accurately', () => {
  const ukPolicy = getShippingPolicyForCountry('GB');
  assert.equal(ukPolicy.freeThresholdUsd, 140);
  assert.equal(ukPolicy.standardFeeUsd, 16);

  const underThreshold = calculateOrderTotals({
    items: [{ price: 95, quantity: 1 }],
    shippingMethod: 'standard',
    countryCode: 'GB',
    includeTax: false,
  });
  assert.equal(underThreshold.freeShippingUnlocked, false);
  assert.equal(underThreshold.amountToFreeShippingUsd, 45);
  assert.equal(underThreshold.shippingCost, 16);

  const unlocked = calculateOrderTotals({
    items: [{ price: 149, quantity: 1 }],
    shippingMethod: 'standard',
    countryCode: 'GB',
    includeTax: false,
  });
  assert.equal(unlocked.freeShippingUnlocked, true);
  assert.equal(unlocked.shippingCost, 0);
});

test('all-countries catalog and currency conversion work deterministically', () => {
  assert.ok(COUNTRY_LIST.length >= 190);
  const pk = getCountryByCode('PK');
  assert.equal(pk.currency, 'PKR');
  assert.equal(pk.zone, 'apac_mena');

  const gbpAmount = convertUsdToCurrency(100, 'GBP');
  assert.equal(gbpAmount, 79);
  assert.match(formatMoney(100, 'EUR'), /€|92/);

  const detectedTz = detectCountryFromHints({ timeZone: 'Asia/Karachi' });
  assert.equal(detectedTz.code, 'PK');
  const detectedLang = detectCountryFromHints({ acceptLanguage: 'en-GB,en;q=0.9' });
  assert.equal(detectedLang.code, 'GB');
});

test('validatePromoCode enforces minimum threshold for GOLD20', () => {
  const tooLow = validatePromoCode('GOLD20', 129);
  assert.equal(tooLow.valid, false);
  assert.match(tooLow.error || '', /\$200/);

  const valid = validatePromoCode('GOLD20', 250);
  assert.equal(valid.valid, true);
  assert.equal(valid.rate, 0.2);
});

test('filterProducts filters by category and search query across extended store departments', () => {
  const bags = filterProducts(PRODUCTS, { category: 'Bags' });
  assert.equal(bags.length, 2);
  assert.equal(bags[0].id, 'signature-handbag');

  const blazers = filterProducts(PRODUCTS, { query: 'blazer' });
  assert.equal(blazers.length, 2);

  const abayas = filterProducts(PRODUCTS, { category: 'Abayas & Modest' });
  assert.equal(abayas.length, 1);
  assert.equal(abayas[0].id, 'embroidered-linen-abaya');

  const bridal = filterProducts(PRODUCTS, { category: 'Bridal & Festive' });
  assert.equal(bridal.length, 1);
  assert.equal(bridal[0].id, 'pearl-festive-gown');

  const jewelry = filterProducts(PRODUCTS, { category: 'Jewelry & Watches' });
  assert.equal(jewelry.length, 1);
  assert.equal(jewelry[0].id, 'sculpted-gold-jewelry-suite');

  const fragrance = filterProducts(PRODUCTS, { category: 'Fragrance & Beauty' });
  assert.equal(fragrance.length, 1);
  assert.equal(fragrance[0].id, 'amber-oud-parfum-set');

  const electronics = filterProducts(PRODUCTS, { category: 'Electronics' });
  assert.equal(electronics.length, 2);
  assert.ok(electronics.some((p) => p.id === 'atelier-anc-headphones'));
  assert.ok(electronics.some((p) => p.id === 'amoled-atelier-smartwatch'));

  assert.equal(slugifyText('  Eid Festive Edit 2026! '), 'eid-festive-edit-2026');
  assert.equal(getCategoryImagePosition('/src/assets/images/hd_menswear_studio_1796034330391.jpg'), '50% 4%');
  assert.equal(getCategoryImagePosition('/src/assets/images/abaya_kaftan_studio_1796120691828.jpg'), '50% 25%');
  assert.equal(getCategoryImagePosition('/src/assets/images/jewelry_studio_1796120691428.jpg'), '50% 50%');
});

test('normalizeStorefrontSettings normalizes heroSlides, homeSections, and aiConfig cleanly', () => {
  const settings = normalizeStorefrontSettings({
    homeSections: [
      { id: 'categories', label: 'Circular Categories', visible: true },
      { id: 'hero', label: 'Hero', visible: false },
    ],
    aiConfig: {
      activeTextModel: 'gemini-3.1-flash-lite',
      activeImageModel: 'gemini-nano-banana-2.1',
      activeSpeechModel: 'gemini-3.8-flash-lite-tts',
      activeEmbeddingModel: 'gemini-embedding-2',
      systemPrompt: 'Luxury concierge voice.',
      enableProductCopywriter: true,
      enablePageStoryGenerator: false,
      enableCategoryCopyGenerator: true,
    },
  });

  assert.equal(settings.heroSlides.length, 5);
  assert.equal(settings.homeSections[0].id, 'categories');
  assert.equal(settings.homeSections[1].id, 'hero');
  assert.equal(settings.homeSections[1].visible, false);
  assert.equal(settings.homeSections.length, 5);
  assert.equal(settings.aiConfig.activeTextModel, 'gemini-3.1-flash-lite');
  assert.equal(settings.aiConfig.activeImageModel, 'gemini-nano-banana-2.1');
  assert.equal(settings.aiConfig.enablePageStoryGenerator, false);
});

test('getOrderStatusLabel clamps step bounds safely', () => {
  assert.equal(getOrderStatusLabel(0), 'Order Confirmed');
  assert.equal(getOrderStatusLabel(2), 'Shipped');
  assert.equal(getOrderStatusLabel(99), 'Delivered');
});

test('normalizeOrderNote trims, preserves newlines, strips control chars, and enforces max length', () => {
  assert.equal(normalizeOrderNote('   '), null);
  assert.equal(normalizeOrderNote(undefined), null);
  assert.equal(
    normalizeOrderNote('  Leave at concierge.\nHappy Birthday!\u0007  '),
    'Leave at concierge.\nHappy Birthday!'
  );
  const oversized = 'a'.repeat(MAX_ORDER_NOTE_LENGTH + 50);
  assert.equal(normalizeOrderNote(oversized)?.length, MAX_ORDER_NOTE_LENGTH);
});
