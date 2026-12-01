import { getCountryByCode, type ShippingZone } from './countries.ts';
import type { CartItem, Product, StorefrontSettings } from '../types.ts';

export const PROMO_CODES: Record<string, { rate: number; label: string; minSubtotal: number }> = {
  STYLE15: { rate: 0.15, label: '15% Atelier Welcome', minSubtotal: 0 },
  WELCOME10: { rate: 0.1, label: '10% New Member', minSubtotal: 0 },
  GOLD20: { rate: 0.2, label: '20% Gold Member ($200+)', minSubtotal: 200 },
};

export const DEFAULT_STOREFRONT_SETTINGS: StorefrontSettings = {
  announcementBanner: 'Complimentary gift wrapping & seasonal atelier offers active worldwide',
  globalDiscountPct: 0,
  freeShippingThresholdUsd: 100,
  enableCod: true,
  enableExpressShipping: true,
  orderGreetingTitle: 'Warmest Thanks from Sundas Collection .com',
  orderGreetingMessage:
    'Your pieces are being hand-inspected, steamed, and wrapped in our signature linen archival packaging. We are honored to dress your finest moments.',
  maintenanceMode: false,
  updatedAt: '',
  updatedBy: 'system',
};

export function normalizeStorefrontSettings(
  raw?: Partial<StorefrontSettings> | null
): StorefrontSettings {
  const globalDiscountRaw = Number(raw?.globalDiscountPct ?? DEFAULT_STOREFRONT_SETTINGS.globalDiscountPct);
  const thresholdRaw = Number(
    raw?.freeShippingThresholdUsd ?? DEFAULT_STOREFRONT_SETTINGS.freeShippingThresholdUsd
  );
  return {
    announcementBanner:
      typeof raw?.announcementBanner === 'string'
        ? raw.announcementBanner.trim().slice(0, 180)
        : DEFAULT_STOREFRONT_SETTINGS.announcementBanner,
    globalDiscountPct: Number.isFinite(globalDiscountRaw)
      ? Math.max(0, Math.min(75, Math.round(globalDiscountRaw)))
      : 0,
    freeShippingThresholdUsd:
      Number.isFinite(thresholdRaw) && thresholdRaw >= 0
        ? Math.min(2000, Math.round(thresholdRaw))
        : 100,
    enableCod: raw?.enableCod !== undefined ? Boolean(raw.enableCod) : true,
    enableExpressShipping:
      raw?.enableExpressShipping !== undefined ? Boolean(raw.enableExpressShipping) : true,
    orderGreetingTitle:
      typeof raw?.orderGreetingTitle === 'string' && raw.orderGreetingTitle.trim()
        ? raw.orderGreetingTitle.trim().slice(0, 120)
        : DEFAULT_STOREFRONT_SETTINGS.orderGreetingTitle,
    orderGreetingMessage:
      typeof raw?.orderGreetingMessage === 'string' && raw.orderGreetingMessage.trim()
        ? raw.orderGreetingMessage.trim().slice(0, 400)
        : DEFAULT_STOREFRONT_SETTINGS.orderGreetingMessage,
    maintenanceMode: Boolean(raw?.maintenanceMode),
    updatedAt: typeof raw?.updatedAt === 'string' ? raw.updatedAt : '',
    updatedBy: typeof raw?.updatedBy === 'string' ? raw.updatedBy : 'system',
  };
}

export interface ProductSaleInfo {
  effectivePrice: number;
  originalPrice: number | null;
  discountPct: number;
  savingsUsd: number;
  isOnSale: boolean;
  offerLabel: string | null;
}

export function getProductSaleInfo(
  product: Pick<Product, 'price' | 'originalPrice' | 'offerBadge' | 'badge'>,
  globalDiscountPct = 0
): ProductSaleInfo {
  const clampedGlobal = Math.max(0, Math.min(75, globalDiscountPct));
  const basePrice = Math.max(0, product.price);
  const effectivePrice =
    clampedGlobal > 0 ? roundCurrency(basePrice * (1 - clampedGlobal / 100)) : basePrice;

  const catalogOriginal =
    product.originalPrice && product.originalPrice > basePrice ? product.originalPrice : null;
  const referenceOriginal =
    catalogOriginal ?? (clampedGlobal > 0 ? basePrice : null);

  if (referenceOriginal && referenceOriginal > effectivePrice) {
    const discountPct = Math.round(((referenceOriginal - effectivePrice) / referenceOriginal) * 100);
    const savingsUsd = roundCurrency(referenceOriginal - effectivePrice);
    const offerLabel =
      product.offerBadge?.trim() ||
      (clampedGlobal > 0 ? `${discountPct}% SITEWIDE SALE` : `${discountPct}% OFF`);
    return {
      effectivePrice,
      originalPrice: referenceOriginal,
      discountPct,
      savingsUsd,
      isOnSale: true,
      offerLabel,
    };
  }

  return {
    effectivePrice,
    originalPrice: null,
    discountPct: 0,
    savingsUsd: 0,
    isOnSale: false,
    offerLabel: product.offerBadge?.trim() || null,
  };
}

export interface ShippingPolicy {
  zone: ShippingZone;
  zoneLabel: string;
  freeThresholdUsd: number;
  standardFeeUsd: number;
  expressFeeUsd: number;
  standardDays: [number, number];
  expressDays: [number, number];
  taxRate: number;
}

export interface CartTotals {
  itemCount: number;
  subtotal: number;
  discount: number;
  vipDiscount: number;
  shippingCost: number;
  tax: number;
  total: number;
  pointsEarned: number;
  appliedPromoLabel: string | null;
  freeShippingThresholdUsd: number;
  amountToFreeShippingUsd: number;
  freeShippingUnlocked: boolean;
  freeShippingProgressPct: number;
  estimatedDeliveryRange: string;
  shippingZoneLabel: string;
}

export function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function getShippingPolicyForCountry(
  countryCode?: string | null,
  freeThresholdOverrideUsd?: number | null
): ShippingPolicy {
  const customThreshold =
    typeof freeThresholdOverrideUsd === 'number' &&
    Number.isFinite(freeThresholdOverrideUsd) &&
    freeThresholdOverrideUsd >= 0
      ? freeThresholdOverrideUsd
      : null;

  if (!countryCode) {
    return {
      zone: 'domestic',
      zoneLabel: 'United States Standard',
      freeThresholdUsd: customThreshold ?? 100,
      standardFeeUsd: 9,
      expressFeeUsd: 12,
      standardDays: [3, 5],
      expressDays: [1, 2],
      taxRate: 0.0897,
    };
  }

  const country = getCountryByCode(countryCode);
  switch (country.zone) {
    case 'domestic':
      return {
        zone: 'domestic',
        zoneLabel: `${country.name} Regional`,
        freeThresholdUsd: customThreshold ?? 100,
        standardFeeUsd: 9,
        expressFeeUsd: 12,
        standardDays: [3, 5],
        expressDays: [1, 2],
        taxRate: country.taxRate,
      };
    case 'europe':
      return {
        zone: 'europe',
        zoneLabel: `${country.name} European Courier`,
        freeThresholdUsd: customThreshold ?? 140,
        standardFeeUsd: 16,
        expressFeeUsd: 24,
        standardDays: [4, 7],
        expressDays: [2, 4],
        taxRate: country.taxRate,
      };
    case 'apac_mena':
      return {
        zone: 'apac_mena',
        zoneLabel: `${country.name} International Priority`,
        freeThresholdUsd: customThreshold ?? 160,
        standardFeeUsd: 19,
        expressFeeUsd: 29,
        standardDays: [5, 8],
        expressDays: [3, 5],
        taxRate: country.taxRate,
      };
    default:
      return {
        zone: 'intl',
        zoneLabel: `${country.name} Global Air`,
        freeThresholdUsd: customThreshold ?? 180,
        standardFeeUsd: 24,
        expressFeeUsd: 35,
        standardDays: [6, 10],
        expressDays: [4, 6],
        taxRate: country.taxRate,
      };
  }
}

export function formatEstimatedDeliveryWindow(
  shippingMethod: 'standard' | 'express',
  countryCode?: string | null,
  fromDate: Date = new Date()
): string {
  const policy = getShippingPolicyForCountry(countryCode);
  const [minDays, maxDays] = shippingMethod === 'express' ? policy.expressDays : policy.standardDays;
  const start = new Date(fromDate.getTime() + minDays * 86400000);
  const end = new Date(fromDate.getTime() + maxDays * 86400000);
  const fmt = (d: Date) =>
    d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const fmtShort = (d: Date) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  return `${fmtShort(start)} – ${fmt(end)}`;
}

export function validatePromoCode(
  code: string | null | undefined,
  subtotal: number
): { valid: boolean; normalizedCode: string | null; rate: number; label: string | null; error?: string } {
  if (!code || !code.trim()) {
    return { valid: false, normalizedCode: null, rate: 0, label: null };
  }
  const normalized = code.trim().toUpperCase();
  const promo = PROMO_CODES[normalized];
  if (!promo) {
    return {
      valid: false,
      normalizedCode: null,
      rate: 0,
      label: null,
      error: 'Promo code not recognized. Try STYLE15 or WELCOME10.',
    };
  }
  if (subtotal < promo.minSubtotal) {
    return {
      valid: false,
      normalizedCode: null,
      rate: 0,
      label: null,
      error: `${normalized} requires a minimum subtotal of $${promo.minSubtotal}.`,
    };
  }
  return {
    valid: true,
    normalizedCode: normalized,
    rate: promo.rate,
    label: promo.label,
  };
}

export function calculateOrderTotals(params: {
  items: Pick<CartItem, 'price' | 'quantity'>[];
  shippingMethod?: 'standard' | 'express';
  promoCode?: string | null;
  includeTax?: boolean;
  countryCode?: string | null;
  vipDiscountPct?: number;
  freeThresholdOverrideUsd?: number | null;
}): CartTotals {
  const {
    items,
    shippingMethod = 'standard',
    promoCode,
    includeTax = false,
    countryCode,
    vipDiscountPct = 0,
    freeThresholdOverrideUsd = null,
  } = params;
  const policy = getShippingPolicyForCountry(countryCode, freeThresholdOverrideUsd);

  const itemCount = items.reduce((sum, item) => sum + Math.max(0, Math.floor(item.quantity)), 0);
  const subtotal = roundCurrency(
    items.reduce((sum, item) => sum + item.price * Math.max(0, Math.floor(item.quantity)), 0)
  );

  const promoCheck = validatePromoCode(promoCode, subtotal);
  const promoDiscount = promoCheck.valid ? roundCurrency(subtotal * promoCheck.rate) : 0;
  const clampedVipPct = Math.max(0, Math.min(50, vipDiscountPct || 0));
  const afterPromo = Math.max(0, roundCurrency(subtotal - promoDiscount));
  const vipDiscount = clampedVipPct > 0 ? roundCurrency(afterPromo * (clampedVipPct / 100)) : 0;
  const discount = roundCurrency(promoDiscount + vipDiscount);
  const discountedSubtotal = Math.max(0, roundCurrency(subtotal - discount));

  const freeShippingUnlocked = discountedSubtotal >= policy.freeThresholdUsd && itemCount > 0;
  const amountToFreeShippingUsd =
    itemCount === 0
      ? policy.freeThresholdUsd
      : Math.max(0, roundCurrency(policy.freeThresholdUsd - discountedSubtotal));
  const freeShippingProgressPct = Math.min(
    100,
    Math.round((discountedSubtotal / Math.max(1, policy.freeThresholdUsd)) * 100)
  );

  let shippingCost = 0;
  if (itemCount > 0) {
    if (shippingMethod === 'express') {
      shippingCost = policy.expressFeeUsd;
    } else {
      shippingCost = discountedSubtotal >= policy.freeThresholdUsd ? 0 : policy.standardFeeUsd;
    }
  }

  const tax = includeTax ? roundCurrency(discountedSubtotal * policy.taxRate) : 0;
  const total = roundCurrency(discountedSubtotal + shippingCost + tax);
  const pointsEarned = Math.floor(total * 5);

  return {
    itemCount,
    subtotal,
    discount,
    vipDiscount,
    shippingCost,
    tax,
    total,
    pointsEarned,
    appliedPromoLabel: promoCheck.label,
    freeShippingThresholdUsd: policy.freeThresholdUsd,
    amountToFreeShippingUsd,
    freeShippingUnlocked,
    freeShippingProgressPct,
    estimatedDeliveryRange: formatEstimatedDeliveryWindow(shippingMethod, countryCode),
    shippingZoneLabel: policy.zoneLabel,
  };
}

export function slugifyText(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 64);
}

export function getCategoryImagePosition(imageUrl?: string | null): string {
  const lower = (imageUrl || '').toLowerCase();
  if (
    lower.includes('menswear') ||
    lower.includes('blazer') ||
    lower.includes('knitwear') ||
    lower.includes('knit_dress')
  ) {
    return '50% 4%';
  }
  if (
    lower.includes('silk_dress') ||
    lower.includes('cashmere_trench') ||
    lower.includes('abaya_kaftan') ||
    lower.includes('bridal_festive')
  ) {
    return '50% 25%';
  }
  return '50% 50%';
}

export function filterProducts(
  products: Product[],
  options: { category?: string; query?: string }
): Product[] {
  const category = (options.category || 'All').trim();
  const catLower = category.toLowerCase();
  const query = (options.query || '').trim().toLowerCase();

  return products.filter((product) => {
    const prodCat = product.category.toLowerCase();
    const prodSub = product.subCategory.toLowerCase();
    const matchesCategory =
      catLower === 'all' ||
      prodCat === catLower ||
      prodSub === catLower ||
      (catLower === 'new in' && Boolean(product.isNewIn)) ||
      (catLower === 'clothing' &&
        (prodCat === 'women' || prodCat === 'men' || prodCat === 'abayas & modest' || prodCat === 'bridal & festive'));

    if (!matchesCategory) {
      return false;
    }

    if (!query) {
      return true;
    }

    return (
      product.title.toLowerCase().includes(query) ||
      prodCat.includes(query) ||
      prodSub.includes(query) ||
      product.description.toLowerCase().includes(query) ||
      product.colors.some((c) => c.name.toLowerCase().includes(query))
    );
  });
}

export const ORDER_STEPS = [
  'Order Confirmed',
  'Processing',
  'Shipped',
  'Out for Delivery',
  'Delivered',
] as const;

export function getOrderStatusLabel(step: number): string {
  const clamped = Math.max(0, Math.min(ORDER_STEPS.length - 1, step));
  return ORDER_STEPS[clamped];
}

export const MAX_ORDER_NOTE_LENGTH = 500;

export function normalizeOrderNote(raw: unknown): string | null {
  if (typeof raw !== 'string') {
    return null;
  }
  const sanitized = raw
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, MAX_ORDER_NOTE_LENGTH);
  return sanitized.length > 0 ? sanitized : null;
}
