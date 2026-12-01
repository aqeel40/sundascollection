import { useState } from 'react';
import { Eye, Heart } from 'lucide-react';
import { getColorVariantFrameIndex } from '../data/catalog';
import { getProductSaleInfo } from '../lib/commerce';
import { formatMoney } from '../lib/countries';
import type { Product } from '../types';
import { SafeImage } from './SafeImage';

interface ProductCardProps {
  product: Product;
  isWishlisted: boolean;
  currencyCode: string;
  globalDiscountPct?: number;
  compact?: boolean;
  onSelectProduct: (product: Product) => void;
  onToggleWishlist: (product: Product) => void;
}

export function ProductCard({
  product,
  isWishlisted,
  currencyCode,
  globalDiscountPct = 0,
  compact = false,
  onSelectProduct,
  onToggleWishlist,
}: ProductCardProps) {
  const [selectedColor, setSelectedColor] = useState(product.colors[0]?.name || '');
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);

  const sale = getProductSaleInfo(product, globalDiscountPct);
  const slides =
    product.gallery && product.gallery.length > 0
      ? product.gallery
      : [{ url: product.image, label: product.title, objectPosition: '50% 50%' }];

  const secondaryFrame =
    slides.length > 1 ? slides[(activeSlideIdx + 1) % slides.length] : slides[0];

  const handleColorClick = (colorName: string) => {
    setSelectedColor(colorName);
    const frameIdx = getColorVariantFrameIndex(product, colorName);
    setActiveSlideIdx(Math.min(frameIdx, slides.length - 1));
  };

  // Single editorial corner tag (prioritize Offer/Discount, fallback to badge)
  const cornerTag = sale.offerLabel || product.badge || null;

  return (
    <article className="group bg-white rounded-2xl border border-[#ECE7DF] overflow-hidden flex flex-col h-full transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_14px_34px_-12px_rgba(28,25,23,0.14)] hover:border-[#D9CEBC]">
      {/* Studio Image Box: fitted cleanly with inner padding so full piece stays inside frame */}
      <div className="relative aspect-[4/4] bg-[#FAF9F7] border-b border-[#F0ECE4] overflow-hidden shrink-0 product-sheen">
        <button
          type="button"
          onClick={() => onSelectProduct(product)}
          className="w-full h-full block cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-[#9A7445]"
          aria-label={`View ${product.title}`}
        >
          {/* Horizontal CSS transform slider track driven by selected color */}
          <div
            style={{ transform: `translateX(-${activeSlideIdx * 100}%)` }}
            className="flex w-full h-full transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform"
          >
            {slides.map((frame, idx) => (
              <div
                key={`${product.id}-slide-${idx}`}
                className="w-full h-full shrink-0 p-2.5 sm:p-3.5 flex items-center justify-center bg-[#FAF9F7]"
              >
                <SafeImage
                  src={frame.url}
                  alt={`${product.title} — ${frame.label}`}
                  objectPosition={frame.objectPosition || '50% 50%'}
                  className="w-full h-full object-contain rounded-xl transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.06]"
                />
              </div>
            ))}
          </div>

          {/* Hover secondary angle crossfade reveal (subtle luxury editorial motion) */}
          {slides.length > 1 && secondaryFrame && (
            <div
              aria-hidden="true"
              className="hidden sm:flex absolute inset-0 p-3.5 items-center justify-center bg-[#FAF9F7]/95 opacity-0 group-hover:opacity-100 transition-opacity duration-500 ease-out pointer-events-none"
            >
              <SafeImage
                src={secondaryFrame.url}
                alt=""
                objectPosition={secondaryFrame.objectPosition || '50% 50%'}
                className="w-full h-full object-contain rounded-xl scale-95 group-hover:scale-105 transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]"
              />
            </div>
          )}

          {/* Subtle Quick Explore hover bar (desktop) */}
          <span
            aria-hidden="true"
            className="hidden sm:inline-flex items-center gap-1.5 absolute bottom-3 left-1/2 -translate-x-1/2 translate-y-2 opacity-0 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300 px-3.5 py-1.5 rounded-full bg-[#1C1917]/90 backdrop-blur-xs text-white text-[11px] font-medium shadow-sm pointer-events-none whitespace-nowrap"
          >
            <Eye className="w-3 h-3 text-[#D4B07A]" />
            <span>Explore Piece</span>
          </span>
        </button>

        {cornerTag && (
          <span
            className={`absolute top-2.5 left-2.5 sm:top-3 sm:left-3 px-2.5 py-0.5 sm:py-1 rounded-md text-[10px] sm:text-[11px] font-semibold tracking-wide uppercase pointer-events-none ${
              sale.isOnSale
                ? 'bg-[#9A7445] text-white shadow-xs'
                : 'bg-white/95 border border-[#E5DDD1] text-[#5C4324]'
            }`}
          >
            {cornerTag}
          </span>
        )}

        <button
          type="button"
          onClick={() => onToggleWishlist(product)}
          aria-label={isWishlisted ? `Remove ${product.title} from wishlist` : `Save ${product.title} to wishlist`}
          className="absolute top-2.5 right-2.5 sm:top-3 sm:right-3 w-9 h-9 rounded-full bg-white/95 backdrop-blur-xs border border-[#ECE7DF] flex items-center justify-center text-[#1C1917] hover:border-[#9A7445] transition-colors cursor-pointer z-10"
        >
          <Heart
            className={`w-4 h-4 ${isWishlisted ? 'text-[#9A7445] fill-[#9A7445]' : 'text-[#5C564F]'}`}
          />
        </button>
      </div>

      {/* Product Metadata & Interactive Color Variation Swatches */}
      <div className={`${compact ? 'p-3.5' : 'p-3.5 sm:p-4'} flex-1 flex flex-col justify-between gap-2.5 bg-white`}>
        <div className="space-y-1">
          <div className="flex items-start justify-between gap-2">
            <button
              type="button"
              onClick={() => onSelectProduct(product)}
              className="text-left font-medium text-[14px] sm:text-[15px] text-[#1C1917] hover:text-[#9A7445] transition-colors line-clamp-1 cursor-pointer"
            >
              {product.title}
            </button>
            <span className="text-[11px] text-[#78716C] tabular-nums shrink-0 pt-0.5">
              ★ {product.rating.toFixed(1)}
            </span>
          </div>

          <p className="text-xs text-[#78716C] truncate">
            {product.subCategory} · {selectedColor || product.colors[0]?.name}
          </p>

          <div className="flex items-baseline gap-2 pt-0.5">
            <span className="font-sans font-bold text-[14px] sm:text-[15px] text-[#1C1917] tabular-nums">
              {formatMoney(sale.effectivePrice, currencyCode)}
            </span>
            {sale.originalPrice && (
              <span className="text-xs text-[#8C847B] line-through tabular-nums">
                {formatMoney(sale.originalPrice, currencyCode)}
              </span>
            )}
          </div>
        </div>

        {/* Clickable Color Variations -> triggers horizontal slider */}
        <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#F4EFE7]">
          <div className="flex items-center gap-1.5" role="group" aria-label={`Colors for ${product.title}`}>
            {product.colors.slice(0, 4).map((c) => {
              const isSelected = (selectedColor || product.colors[0]?.name) === c.name;
              return (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => handleColorClick(c.name)}
                  title={`Show ${c.name} variation`}
                  aria-label={`Select color ${c.name}`}
                  aria-pressed={isSelected}
                  className={`w-5 h-5 rounded-full flex items-center justify-center transition-transform cursor-pointer ${
                    isSelected
                      ? 'ring-2 ring-[#9A7445] ring-offset-1 scale-110'
                      : 'ring-1 ring-[#D8CFC2] hover:scale-105'
                  }`}
                >
                  <span
                    style={{ backgroundColor: c.hex }}
                    className="w-3.5 h-3.5 rounded-full border border-black/10"
                  />
                </button>
              );
            })}
          </div>
          {product.colors.length > 1 && (
            <span className="text-[10px] font-medium text-[#78716C] tabular-nums">
              {product.colors.length} shades
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
