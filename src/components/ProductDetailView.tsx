import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Heart,
  Minus,
  Pencil,
  Plus,
  RotateCcw,
  Ruler,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
  X,
} from 'lucide-react';
import { getColorVariantFrameIndex } from '../data/catalog';
import {
  formatEstimatedDeliveryWindow,
  getProductSaleInfo,
  getShippingPolicyForCountry,
} from '../lib/commerce';
import { formatMoney, formatMoneyParts, getCountryByCode } from '../lib/countries';
import type { Product } from '../types';
import { SafeImage } from './SafeImage';

interface ProductDetailViewProps {
  product: Product;
  isWishlisted: boolean;
  currencyCode: string;
  countryCode: string;
  globalDiscountPct?: number;
  freeThresholdOverrideUsd?: number;
  onBack: () => void;
  onToggleWishlist: (product: Product) => void;
  onAddToBag: (params: { product: Product; size: string; color: string; quantity: number }) => Promise<void>;
  onEditProduct?: (product: Product) => void;
}

export function ProductDetailView({
  product,
  isWishlisted,
  currencyCode,
  countryCode,
  globalDiscountPct = 0,
  freeThresholdOverrideUsd,
  onBack,
  onToggleWishlist,
  onAddToBag,
  onEditProduct,
}: ProductDetailViewProps) {
  const [activeFrameIdx, setActiveFrameIdx] = useState(0);
  const [selectedColor, setSelectedColor] = useState(product.colors[0]?.name || 'Ivory');
  const [selectedSize, setSelectedSize] = useState(
    product.sizes.includes('S') ? 'S' : product.sizes[0] || 'One Size'
  );
  const [quantity, setQuantity] = useState(1);
  const [openAccordion, setOpenAccordion] = useState<'details' | 'delivery' | null>('details');
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [adding, setAdding] = useState(false);

  const slides =
    product.gallery && product.gallery.length > 0
      ? product.gallery
      : [{ url: product.image, label: product.title, objectPosition: '50% 50%' }];

  const safeIdx = Math.max(0, Math.min(slides.length - 1, activeFrameIdx));
  const activeFrame = slides[safeIdx];
  const sale = getProductSaleInfo(product, globalDiscountPct);
  const unitPriceParts = formatMoneyParts(sale.effectivePrice, currencyCode);
  const lineTotalUsd = sale.effectivePrice * quantity;
  const shippingPolicy = getShippingPolicyForCountry(countryCode, freeThresholdOverrideUsd);
  const activeCountry = getCountryByCode(countryCode);
  const estWindow = formatEstimatedDeliveryWindow('standard', countryCode);

  const handleSelectColor = (colorName: string) => {
    setSelectedColor(colorName);
    const nextIdx = getColorVariantFrameIndex(product, colorName);
    setActiveFrameIdx(Math.max(0, Math.min(slides.length - 1, nextIdx)));
  };

  const handleSelectFrame = (idx: number) => {
    const clamped = Math.max(0, Math.min(slides.length - 1, idx));
    setActiveFrameIdx(clamped);
    const frameColor = slides[clamped]?.colorName;
    if (frameColor && product.colors.some((c) => c.name === frameColor)) {
      setSelectedColor(frameColor);
    }
  };

  const handleAdd = async () => {
    setAdding(true);
    try {
      await onAddToBag({ product, size: selectedSize, color: selectedColor, quantity });
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="space-y-6 pb-10">
      {/* Back navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#1C1917] hover:text-[#9A7445] transition-colors cursor-pointer min-h-[44px]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Collection</span>
        </button>
        <div className="flex items-center gap-3">
          {onEditProduct && (
            <button
              type="button"
              onClick={() => onEditProduct(product)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-[#E5DDD1] text-xs font-medium text-[#1C1917] hover:border-[#9A7445] cursor-pointer"
            >
              <Pencil className="w-3 h-3 text-[#9A7445]" />
              <span>Edit Product</span>
            </button>
          )}
          <span className="text-xs text-[#78716C]">{product.category} / {product.subCategory}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
        {/* Left Color-Synced Slider Gallery (Box-Fit Image + Hover Motion) */}
        <div className="lg:col-span-6 lg:sticky lg:top-24 flex flex-col sm:flex-row gap-3 sm:gap-4">
          <div className="group relative flex-1 aspect-[4/5] rounded-3xl overflow-hidden bg-[#FAF9F7] border border-[#ECE7DF] product-sheen">
            {/* Horizontal sliding viewport */}
            <div
              data-testid="pdp-slider-track"
              data-active-slide={safeIdx}
              style={{ transform: `translateX(-${safeIdx * 100}%)` }}
              className="flex w-full h-full transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform"
            >
              {slides.map((frame, idx) => (
                <div
                  key={`${frame.label}-${idx}`}
                  className="w-full h-full shrink-0 p-4 sm:p-6 flex items-center justify-center bg-[#FAF9F7]"
                >
                  <SafeImage
                    src={frame.url}
                    alt={`${product.title} — ${frame.label}`}
                    objectPosition={frame.objectPosition || '50% 50%'}
                    className="w-full h-full object-contain rounded-2xl transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04]"
                  />
                </div>
              ))}
            </div>

            {/* Sale / Offer Corner Badge */}
            {(sale.offerLabel || product.badge) && (
              <div className="absolute top-4 left-4 flex items-center gap-2 z-10 pointer-events-none">
                {sale.offerLabel ? (
                  <span className="px-3 py-1 rounded-md bg-[#9A7445] text-white text-xs font-semibold tracking-wide uppercase shadow-sm">
                    {sale.offerLabel}
                  </span>
                ) : (
                  <span className="px-3 py-1 rounded-md bg-white/95 border border-[#E8E1D6] text-[#5C4324] text-xs font-semibold uppercase">
                    {product.badge}
                  </span>
                )}
              </div>
            )}

            {/* Wishlist Toggle */}
            <button
              type="button"
              onClick={() => onToggleWishlist(product)}
              aria-label={isWishlisted ? `Remove ${product.title} from wishlist` : `Save ${product.title} to wishlist`}
              className="absolute top-4 right-4 w-11 h-11 sm:w-10 sm:h-10 rounded-full bg-white/95 border border-[#ECE7DF] flex items-center justify-center shadow-xs hover:border-[#9A7445] cursor-pointer z-10"
            >
              <Heart
                className={`w-4 h-4 ${isWishlisted ? 'text-[#9A7445] fill-[#9A7445]' : 'text-[#5C564F]'}`}
              />
            </button>

            {/* Slider Prev / Next Controls */}
            {slides.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => handleSelectFrame((safeIdx - 1 + slides.length) % slides.length)}
                  aria-label="Previous product view"
                  className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 border border-[#ECE7DF] text-[#1C1917] flex items-center justify-center shadow-xs hover:bg-white hover:border-[#9A7445] transition-all cursor-pointer z-10"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectFrame((safeIdx + 1) % slides.length)}
                  aria-label="Next product view"
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 border border-[#ECE7DF] text-[#1C1917] flex items-center justify-center shadow-xs hover:bg-white hover:border-[#9A7445] transition-all cursor-pointer z-10"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </>
            )}

            {/* Active Slide Label & Counter */}
            <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between gap-2 pointer-events-none z-10">
              <span className="px-3 py-1 rounded-full bg-white/92 backdrop-blur-xs text-[11px] font-medium text-[#1C1917] border border-[#ECE7DF] truncate">
                {activeFrame.label}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-white/92 text-xs font-medium text-[#1C1917] tabular-nums border border-[#ECE7DF] shrink-0">
                {safeIdx + 1}/{slides.length}
              </span>
            </div>
          </div>

          {/* Thumbnail Strip */}
          <div className="flex flex-row sm:flex-col gap-2.5 sm:w-[76px] shrink-0 overflow-x-auto no-scrollbar pb-1 sm:pb-0">
            {slides.map((thumb, idx) => (
              <button
                key={`${thumb.label}-${idx}`}
                type="button"
                onClick={() => handleSelectFrame(idx)}
                aria-label={`View angle ${idx + 1}: ${thumb.label}`}
                className={`w-16 h-16 sm:w-full sm:h-auto aspect-square rounded-2xl overflow-hidden border-2 transition-all bg-[#FAF9F7] p-1 shrink-0 cursor-pointer ${
                  idx === safeIdx
                    ? 'border-[#9A7445] shadow-xs'
                    : 'border-[#ECE7DF] opacity-80 hover:opacity-100'
                }`}
              >
                <SafeImage
                  src={thumb.url}
                  alt={thumb.label}
                  objectPosition={thumb.objectPosition || '50% 50%'}
                  className="w-full h-full object-contain rounded-lg"
                />
              </button>
            ))}
          </div>
        </div>

        {/* Right Contiguous Purchase Module */}
        <div className="lg:col-span-6 bg-white rounded-3xl border border-[#ECE7DF] p-6 sm:p-8 space-y-6">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#1C1917]">
                {product.title}
              </h1>
              <div className="flex items-center gap-1.5 pt-1">
                <div className="flex items-center text-[#B88A44]" aria-hidden="true">
                  {[0, 1, 2, 3, 4].map((i) => (
                    <Star key={i} className="w-3.5 h-3.5 fill-current" />
                  ))}
                </div>
                <span className="text-xs font-medium text-[#1C1917] tabular-nums">
                  {product.rating.toFixed(1)} ({product.reviewsCount})
                </span>
              </div>
            </div>

            {/* Pricing & Active Offer Display */}
            <div className="flex flex-wrap items-baseline gap-3">
              <p className="font-sans text-2xl sm:text-3xl font-bold text-[#1C1917] tabular-nums tracking-tight">
                <span
                  className={`text-sm font-semibold text-[#78716C] uppercase ${
                    unitPriceParts.prefix.length > 1 ? 'mr-1.5' : 'mr-0.5'
                  }`}
                >
                  {unitPriceParts.prefix}
                </span>
                {unitPriceParts.amount}
              </p>

              {sale.originalPrice && (
                <span className="font-sans text-base text-[#8C847B] line-through tabular-nums">
                  {formatMoney(sale.originalPrice, currencyCode)}
                </span>
              )}

              {sale.isOnSale && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#2E6225] bg-[#F3F8F1] border border-[#CBE0C3] px-2.5 py-0.5 rounded-md tabular-nums">
                  <Sparkles className="w-3 h-3" />
                  <span>
                    Save {formatMoney(sale.savingsUsd, currencyCode)} ({sale.discountPct}% OFF)
                  </span>
                </span>
              )}
            </div>

            <p className="text-sm text-[#5C564F] leading-relaxed pt-1">{product.description}</p>
          </div>

          {/* Color variation selector — clicking smoothly slides gallery */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium text-[#1C1917]">
                Color Variation <span className="text-xs font-normal text-[#78716C]">(click to preview)</span>
              </span>
              <span className="font-medium text-[#9A7445]">{selectedColor}</span>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {product.colors.map((c) => {
                const active = selectedColor === c.name;
                return (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => handleSelectColor(c.name)}
                    aria-label={`Select color ${c.name}`}
                    aria-pressed={active}
                    className={`inline-flex items-center gap-2 pl-1.5 pr-3 py-1.5 rounded-full border transition-all cursor-pointer ${
                      active
                        ? 'bg-[#FAF5EE] border-[#9A7445] text-[#1C1917] shadow-xs'
                        : 'bg-white border-[#ECE7DF] text-[#5C564F] hover:border-[#9A7445]'
                    }`}
                  >
                    <span
                      style={{ backgroundColor: c.hex }}
                      className="w-6 h-6 rounded-full border border-black/15 shrink-0"
                    />
                    <span className="text-xs font-medium">{c.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Size selector */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium text-[#1C1917]">Size</span>
              <button
                type="button"
                onClick={() => setSizeGuideOpen(true)}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#9A7445] hover:underline cursor-pointer"
              >
                <Ruler className="w-3.5 h-3.5" />
                <span>Size Guide</span>
              </button>
            </div>
            <div className="flex flex-wrap gap-2.5">
              {product.sizes.map((size) => {
                const active = selectedSize === size;
                return (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setSelectedSize(size)}
                    aria-pressed={active}
                    className={`min-w-[54px] h-11 px-4 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#FAF7F2] border-2 border-[#9A7445] text-[#1C1917]'
                        : 'bg-white border border-[#E5DDD1] text-[#5C564F] hover:border-[#9A7445]'
                    }`}
                  >
                    {size}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quantity */}
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-[#1C1917]">Quantity</span>
            <div className="inline-flex items-center gap-3 bg-[#FAF7F2] border border-[#EFEAE2] rounded-full px-2 py-1">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="w-9 h-9 rounded-full flex items-center justify-center text-[#1C1917] hover:bg-white cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="w-6 text-center text-sm font-semibold tabular-nums">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                aria-label="Increase quantity"
                className="w-9 h-9 rounded-full flex items-center justify-center text-[#1C1917] hover:bg-white cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Primary Add to Bag CTA */}
          <button
            type="button"
            onClick={handleAdd}
            disabled={adding}
            className="w-full h-13 rounded-full bg-[#1C1917] text-white text-sm font-medium flex items-center justify-center gap-2.5 hover:bg-[#332E2A] active:scale-[0.99] transition-all disabled:opacity-60 cursor-pointer tabular-nums"
          >
            <span>{adding ? 'Adding to Bag…' : `Add to Bag — ${formatMoney(lineTotalUsd, currencyCode)}`}</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          {/* Trust bar */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-[#EFEAE2]">
            <div className="flex items-center gap-2.5 text-xs">
              <Truck className="w-4 h-4 text-[#9A7445] shrink-0" />
              <div>
                <p className="font-medium text-[#1C1917]">Free Delivery</p>
                <p className="text-[11px] text-[#78716C] tabular-nums">
                  {activeCountry.flag} Over {formatMoney(shippingPolicy.freeThresholdUsd, currencyCode)}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 text-xs">
              <RotateCcw className="w-4 h-4 text-[#9A7445] shrink-0" />
              <div>
                <p className="font-medium text-[#1C1917]">Easy Returns</p>
                <p className="text-[11px] text-[#78716C]">30-day policy</p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 text-xs">
              <ShieldCheck className="w-4 h-4 text-[#9A7445] shrink-0" />
              <div>
                <p className="font-medium text-[#1C1917]">Est. Arrival</p>
                <p className="text-[11px] text-[#78716C] truncate">{estWindow}</p>
              </div>
            </div>
          </div>

          {/* Accordions */}
          <div className="divide-y divide-[#EFEAE2] border-t border-[#EFEAE2]">
            <div>
              <button
                type="button"
                onClick={() => setOpenAccordion(openAccordion === 'details' ? null : 'details')}
                aria-expanded={openAccordion === 'details'}
                className="w-full py-3.5 flex items-center justify-between text-sm font-medium text-[#1C1917] cursor-pointer"
              >
                <span>Product Details</span>
                <span className="text-lg text-[#6B655E]">{openAccordion === 'details' ? '−' : '+'}</span>
              </button>
              {openAccordion === 'details' && (
                <ul className="pb-4 space-y-1.5 text-xs sm:text-sm text-[#5C564F] list-disc pl-5">
                  {product.details.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <button
                type="button"
                onClick={() => setOpenAccordion(openAccordion === 'delivery' ? null : 'delivery')}
                aria-expanded={openAccordion === 'delivery'}
                className="w-full py-3.5 flex items-center justify-between text-sm font-medium text-[#1C1917] cursor-pointer"
              >
                <span>Delivery &amp; Returns</span>
                <span className="text-lg text-[#6B655E]">{openAccordion === 'delivery' ? '−' : '+'}</span>
              </button>
              {openAccordion === 'delivery' && (
                <p className="pb-4 text-xs sm:text-sm text-[#5C564F] leading-relaxed">
                  {product.deliveryInfo}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Size Guide Modal */}
      {sizeGuideOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Atelier Size Guide"
        >
          <div className="bg-white rounded-3xl border border-[#EFEAE2] max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-xl font-medium text-[#1C1917]">Atelier Size Guide</h2>
              <button
                type="button"
                onClick={() => setSizeGuideOpen(false)}
                aria-label="Close size guide"
                className="w-9 h-9 rounded-full bg-[#FAF7F2] flex items-center justify-center text-[#1C1917] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#6B655E]">
              Measurements in inches. Tailored pieces follow a relaxed European silhouette.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left tabular-nums">
                <thead>
                  <tr className="border-b border-[#EFEAE2] text-[#78716C]">
                    <th className="py-2 font-medium">Size</th>
                    <th className="py-2 font-medium">Chest</th>
                    <th className="py-2 font-medium">Waist</th>
                    <th className="py-2 font-medium">Hip</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F5F0E8] text-[#1C1917]">
                  <tr><td className="py-2 font-medium">XS (0-2)</td><td>32.5&quot;</td><td>25&quot;</td><td>35&quot;</td></tr>
                  <tr><td className="py-2 font-medium">S (4-6)</td><td>34.5&quot;</td><td>27&quot;</td><td>37&quot;</td></tr>
                  <tr><td className="py-2 font-medium">M (8-10)</td><td>36.5&quot;</td><td>29&quot;</td><td>39&quot;</td></tr>
                  <tr><td className="py-2 font-medium">L (12-14)</td><td>39&quot;</td><td>31.5&quot;</td><td>41.5&quot;</td></tr>
                  <tr><td className="py-2 font-medium">XL (16)</td><td>41.5&quot;</td><td>34&quot;</td><td>44&quot;</td></tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
